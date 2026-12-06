// The native report stream drives this scheduler, including after system sleep.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root && root.document) root.QhudAutoRefresh = api;
})(typeof window === "undefined" ? null : window, function () {
  "use strict";

  const MINUTE = 60_000;
  const INTERVAL_MS = 5 * MINUTE;

  function retryDelay(kind, previous) {
    if (kind === "success") return INTERVAL_MS;
    const minimum = ["rate_limited", "runtime_auth"].includes(kind) ? 15 * MINUTE : 10 * MINUTE;
    return Math.min(60 * MINUTE, Math.max(minimum, previous * 2));
  }

  function savedReadingAt(report, health, provider) {
    if (provider === "codex") return Math.max(report.codex_fetched_at_ms || 0, health.last_success_at_ms || 0);
    // Claude may only have a successful isolated login. A native Google
    // account can have a snapshot even without a matching Gemini CLI row.
    return (report.quotas || []).reduce((last, row) => row.provider === provider
      ? Math.max(last, row.cache_fetched_at_ms || 0) : last, health.last_success_at_ms || 0);
  }

  function usableLogin(health, profiles, quotas, now) {
    const usableDefault = ["ready", "connected", "error"].includes(health.state);
    if (health.provider === "agy") {
      // A running daemon owns the login. A previously rejected RPC can
      // succeed after sign-in even when local process evidence is unchanged.
      return usableDefault || (health.last_attempt_at_ms &&
        ["login_rejected", "credential_expired"].includes(health.code));
    }
    const readyProfile = profiles.some((p) => p.state === "ready");
    if (usableDefault || readyProfile) return true;
    if (health.provider === "claude") {
      // An identified, scoped Claude Code login can try the CLI's own
      // read-only usage command when its short-lived access token expires.
      if (!health.cli_available) return false;
      const scopedDefault = health.code === "claude_credential_expired" &&
        (quotas || []).some((q) => q.provider === "claude" && !q.account?.config_dir &&
          q.account?.account_id && q.account.org_id && q.account.org_type !== "claude_free");
      return scopedDefault || profiles.some((p) => p.state === "credential_expired" &&
        p.account_id && p.org_id && ["personal", "team"].includes(p.scope) &&
        p.observed_plan?.plan !== "free");
    }
    return (health.state === "cli_missing" && health.expires_at_ms > now)
      || (health.cli_available && profiles.some((p) => p.state === "credential_expired"));
  }

  function controller({ refresh, provider = "codex", now = Date.now }) {
    let running = false;
    let finished = 0, previousFinish = 0;
    let delay = 0, previousDelay = 0;
    let lastBackoffAttempt = 0;
    let rejectedLogin;
    let runtimeStopped = false;

    function record(at, kind) {
      previousFinish = finished;
      previousDelay = delay;
      finished = at;
      delay = retryDelay(kind, previousDelay);
    }

    function observeFetch(fetch) {
      if (!(fetch.finishedAt > finished)) return;
      let kind = "success";
      if (fetch.state === "error") {
        kind = "error";
        if (/429|rate[ _-]?limit/i.test(fetch.error)) kind = "rate_limited";
        else if (provider === "agy" && /401|403|sign[ -]?in|authentication|login|expired/i.test(fetch.error)) kind = "runtime_auth";
      }
      record(fetch.finishedAt, kind);
    }

    function tick(report, fetch) {
      if (!["live", "local"].includes(report?.source)) return;
      if (running || fetch.pending || fetch.state === "loading") return;
      const health = report.provider_health?.find((h) => h.provider === provider);
      if (!health) return;
      if (provider === "agy" && (health.manual_refresh_only || health.state === "not_running")) {
        runtimeStopped = true;
        return;
      }
      const attempt = health.last_attempt_at_ms;
      const authError = ["login_required", "credential_expired"].includes(health.error_kind);
      if (!finished) {
        const saved = savedReadingAt(report, health, provider);
        // A future-dated snapshot after a clock correction must not postpone
        // every request until that timestamp.
        if (saved) record(Math.min(now(), saved), "success");
        if (health.error_kind && health.error_kind !== "rate_limited" && attempt > saved) {
          record(Math.min(now(), attempt), "error");
        }
      }
      observeFetch(fetch); // A manual request also restarts the interval.

      // A multi-account response can have fresh rows and a rate-limited seat.
      // The native report for that attempt may arrive after the rows.
      const nativeBackoff = health.error_kind === "rate_limited" ? "rate_limited" :
        provider === "agy" && authError ? "runtime_auth" : null;
      if (nativeBackoff && attempt > lastBackoffAttempt) {
        lastBackoffAttempt = attempt;
        if (attempt > finished) record(Math.min(now(), attempt), nativeBackoff);
        else if (attempt >= previousFinish) delay = retryDelay(nativeBackoff, previousDelay);
      }

      const profiles = (report.configured_connections || []).filter((p) => p.provider === provider);
      // An expired file is worth trying once through the CLI. If the provider
      // rejects all accounts, wait for visible credential changes or a manual
      // refresh. A successful sibling can continue to provide fresh readings.
      // Health describes the default login, whereas fetch.state describes
      // all results. A cold webview can still have an untried, ready sibling.
      const untriedSibling = fetch.state === "idle" && profiles.some((p) => p.state === "ready");
      if (provider !== "agy" && authError && fetch.state !== "done" && !untriedSibling && attempt) {
        const signature = JSON.stringify([health.state, health.expires_at_ms,
          profiles.map((p) => [p.key, p.state, p.expires_at_ms, p.account_id, p.org_id])]);
        if (attempt !== rejectedLogin?.attempt) rejectedLogin = { attempt, signature };
        if (signature === rejectedLogin.signature) return;
      }
      if (!usableLogin(health, profiles, report.quotas, now())) return;
      const restartedAfterRejection = runtimeStopped && authError;
      runtimeStopped = false;
      const loginChanged = rejectedLogin && fetch.state !== "done" &&
        health.error_kind !== "rate_limited";
      rejectedLogin = null;
      if (!loginChanged && !restartedAfterRejection && finished && now() < finished + delay) return;

      running = true;
      return (async () => {
        try {
          await refresh();
          observeFetch(fetch);
        } catch {
          record(now(), "error");
        } finally {
          running = false;
        }
      })();
    }
    return { tick };
  }

  return { controller, INTERVAL_MS };
});
