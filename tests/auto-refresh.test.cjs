const { test } = require("node:test");
const assert = require("node:assert/strict");
const { controller, INTERVAL_MS } = require("../ui/auto-refresh.js");

const minute = 60_000;

function harness(provider = "codex") {
  let at = 1_000, calls = 0, finish;
  const health = { provider, state: "ready" };
  const report = { source: "local", provider_health: [health], configured_connections: [] };
  const fetch = { state: "idle", finishedAt: 0 };
  const scheduler = controller({
    provider,
    now: () => at,
    refresh: () => {
      calls++;
      fetch.state = "loading";
      return new Promise((resolve) => {
        finish = (error) => {
          fetch.state = error ? "error" : "done";
          fetch.error = error;
          fetch.finishedAt = at;
          resolve();
        };
      });
    },
  });
  return {
    report, health, fetch, tick: () => scheduler.tick(report, fetch),
    advance: (ms) => { at += ms; }, now: () => at, calls: () => calls,
    finish: (error) => finish(error),
  };
}

test("only a native report with usable Codex credentials can start polling", async () => {
  const h = harness();
  h.report.source = "demo";
  assert.equal(h.tick(), undefined);
  h.report.source = "local";
  h.health.state = "login_required";
  h.report.configured_connections = [
    { provider: "claude", state: "ready" }, { provider: "codex", state: "wrong_account" },
  ];
  assert.equal(h.tick(), undefined);
  h.report.configured_connections.push({ provider: "codex", state: "ready" });
  const refresh = h.tick();
  assert.equal(h.calls(), 1);
  h.finish();
  await refresh;
});

test("requests immediately, coalesces in flight and measures five minutes from completion", async () => {
  const h = harness();
  const first = h.tick();
  h.advance(2 * INTERVAL_MS);
  assert.equal(h.tick(), undefined);
  h.finish();
  await first;
  h.advance(INTERVAL_MS - 1);
  assert.equal(h.tick(), undefined);
  h.advance(1);
  const second = h.tick();
  assert.equal(h.calls(), 2);
  h.finish();
  await second;
  // On resume, one request suffices even after many missed periods.
  h.advance(50 * INTERVAL_MS);
  const third = h.tick();
  assert.equal(h.tick(), undefined);
  assert.equal(h.calls(), 3);
  h.finish();
  await third;
});

test("a manual refresh already in progress or just completed takes precedence", async () => {
  const h = harness();
  h.fetch.state = "loading";
  assert.equal(h.tick(), undefined);
  h.fetch.state = "done";
  h.fetch.finishedAt = h.now();
  h.fetch.pending = Promise.resolve();
  assert.equal(h.tick(), undefined);
  h.fetch.pending = null;
  h.advance(INTERVAL_MS - 1);
  assert.equal(h.tick(), undefined);
  h.advance(1);
  const scheduled = h.tick();
  assert.equal(h.calls(), 1);
  h.finish();
  await scheduled;
});

test("a restart respects a recent saved snapshot and a newer failed attempt", async () => {
  for (const [kind, wait] of [[null, 5], ["network", 10], ["rate_limited", 15]]) {
    const h = harness();
    h.report.codex_fetched_at_ms = h.now();
    if (kind) {
      h.advance(minute);
      h.health.error_kind = kind;
      h.health.last_attempt_at_ms = h.now();
    }
    h.advance(wait * minute - 1);
    assert.equal(h.tick(), undefined);
    h.advance(1);
    const request = h.tick();
    assert.ok(request, kind);
    h.finish();
    await request;
  }
});

test("CLI can try renewing an expired isolated profile; hard auth rejection pauses until credentials change", async () => {
  const h = harness();
  const profile = { key: "team", provider: "codex", state: "credential_expired", expires_at_ms: 100 };
  Object.assign(h.health, { state: "login_required", cli_available: false });
  h.report.configured_connections.push(profile);
  assert.equal(h.tick(), undefined);
  h.health.cli_available = true;
  const attempted = h.now();
  const first = h.tick();
  assert.ok(first);
  h.finish("401 unauthorized");
  await first;
  Object.assign(h.health, { error_kind: "login_required", last_attempt_at_ms: attempted });
  h.advance(2_000);
  assert.equal(h.tick(), undefined);
  h.advance(12 * minute);
  assert.equal(h.tick(), undefined);
  Object.assign(profile, { state: "ready", expires_at_ms: h.now() + 60 * minute });
  const repaired = h.tick();
  assert.ok(repaired);
  assert.equal(h.calls(), 2);
  h.finish();
  await repaired;
});

test("a default login with no CLI needs an unexpired token for the HTTP path", async () => {
  const h = harness();
  h.health.state = "cli_missing";
  assert.equal(h.tick(), undefined);
  h.health.expires_at_ms = h.now();
  assert.equal(h.tick(), undefined);
  h.health.expires_at_ms += minute;
  const request = h.tick();
  assert.ok(request);
  h.finish();
  await request;
});

test("request failures double the interval to one hour and a success restores five minutes", async () => {
  const h = harness();
  let request = h.tick();
  for (const wait of [10, 20, 40, 60, 60]) {
    h.finish("network unavailable");
    await request;
    h.advance(wait * minute - 1);
    assert.equal(h.tick(), undefined);
    h.advance(1);
    request = h.tick();
    assert.ok(request);
  }
  h.finish();
  await request;
  h.advance(INTERVAL_MS);
  request = h.tick();
  assert.ok(request);
  h.finish();
  await request;
});

test("delayed native 429 on a partial success backs off once per attempt", async () => {
  const h = harness();
  for (const wait of [15, 30, 60]) {
    const started = h.now();
    const request = h.tick();
    assert.ok(request);
    h.advance(150);
    h.finish();
    await request;
    h.health.error_kind = "rate_limited";
    h.health.last_attempt_at_ms = started;
    assert.equal(h.tick(), undefined);
    h.advance(wait * minute - 1);
    assert.equal(h.tick(), undefined);
    h.advance(1);
  }
});

test("429 in a manual error delays polling even before the native health report arrives", async () => {
  const h = harness();
  Object.assign(h.fetch, { state: "error", finishedAt: h.now(), error: "HTTP 429" });
  h.advance(15 * minute - 1);
  assert.equal(h.tick(), undefined);
  h.advance(1);
  const request = h.tick();
  assert.ok(request);
  h.finish();
  await request;
});

test("Claude checks an eligible isolated account while the default login is unavailable", async () => {
  const h = harness("claude");
  h.health.state = "login_required";
  const account = { provider: "claude", key: "team", state: "wrong_scope" };
  h.report.configured_connections.push(account, { provider: "codex", state: "ready" });
  assert.equal(h.tick(), undefined);
  account.state = "ready";
  Object.assign(h.health, { error_kind: "login_required", last_attempt_at_ms: h.now() });
  h.advance(10 * minute);
  const first = h.tick();
  assert.ok(first);
  h.finish();
  await first;
  // Default still needs auth. The working sibling keeps its own cadence.
  h.advance(INTERVAL_MS);
  const second = h.tick();
  assert.ok(second);
  h.finish();
  await second;
});

test("each controller uses its own snapshots and failure backoff", async () => {
  const claude = harness("claude");
  const agy = harness("agy");
  for (const h of [claude, agy]) {
    h.report.provider_health = [claude.health, agy.health];
    h.report.quotas = [{ provider: "claude", origin: "fetched", cache_fetched_at_ms: h.now() }];
    h.report.codex_fetched_at_ms = h.now() + INTERVAL_MS;
  }
  assert.equal(claude.tick(), undefined);
  const googleFirst = agy.tick();
  assert.ok(googleFirst);
  agy.finish("HTTP 429");
  await googleFirst;
  for (const h of [claude, agy]) h.advance(INTERVAL_MS);
  const claudeFirst = claude.tick();
  assert.ok(claudeFirst);
  claude.finish();
  await claudeFirst;
  assert.equal(agy.tick(), undefined);
});

test("an expired Claude login needs a scoped account and provider CLI; a hard rejection pauses retries", async () => {
  const h = harness("claude");
  h.health.state = "credential_expired";
  const profile = { key: "personal", provider: "claude", scope: "personal", state: "credential_expired" };
  h.report.configured_connections = [profile];
  assert.equal(h.tick(), undefined);
  h.health.cli_available = true;
  assert.equal(h.tick(), undefined);
  Object.assign(profile, { account_id: "member", org_id: "personal-org", observed_plan: { plan: "free" } });
  assert.equal(h.tick(), undefined);
  delete profile.observed_plan;
  const attemptedAt = h.now();
  const attempt = h.tick();
  assert.ok(attempt);
  h.finish("401 unauthorized");
  await attempt;
  Object.assign(h.health, { error_kind: "login_required", last_attempt_at_ms: attemptedAt });
  h.advance(60 * minute);
  assert.equal(h.tick(), undefined);
  Object.assign(profile, { state: "ready", expires_at_ms: h.now() + 60 * minute });
  const repaired = h.tick();
  assert.ok(repaired);
  h.finish();
  await repaired;
});

test("Antigravity waits while stopped, backs off rejected logins, and retries after a restart", async () => {
  const h = harness("agy");
  h.health.state = "not_running";
  h.report.configured_connections = [{ provider: "agy", state: "ready" }, { provider: "claude", state: "ready" }];
  assert.equal(h.tick(), undefined);
  h.health.state = "ready";
  const firstAt = h.now();
  const first = h.tick();
  assert.ok(first);
  h.finish("HTTP 401");
  await first;
  Object.assign(h.health, {
    state: "login_required", code: "login_rejected", error_kind: "login_required", last_attempt_at_ms: firstAt,
  });
  h.advance(15 * minute - 1);
  assert.equal(h.tick(), undefined);
  h.advance(1);
  const second = h.tick();
  assert.ok(second);
  h.health.last_attempt_at_ms = h.now();
  h.finish("HTTP 401");
  await second;
  h.advance(INTERVAL_MS);
  assert.equal(h.tick(), undefined);
  h.health.state = "not_running";
  assert.equal(h.tick(), undefined);
  h.health.state = "login_required"; // previous 401 still decorates the restarted runtime
  const reopened = h.tick();
  assert.ok(reopened);
  h.finish();
  await reopened;
});

test("an expired default Claude login can use its CLI without an extra registered profile", async () => {
  const h = harness("claude");
  Object.assign(h.health, { state: "credential_expired", code: "claude_credential_expired", cli_available: true });
  h.report.quotas = [{ provider: "claude", account: { account_id: "member", org_id: "org", org_type: "claude_free" } }];
  assert.equal(h.tick(), undefined);
  h.report.quotas[0].account.org_type = "claude_team";
  const refresh = h.tick();
  assert.ok(refresh);
  h.finish();
  await refresh;
});

test("Antigravity with desktop closed never schedules CLI usage, including after a manual success", () => {
  const h = harness("agy");
  Object.assign(h.health, { manual_refresh_only: true, cli_available: true });
  assert.equal(h.tick(), undefined);
  Object.assign(h.health, { state: "connected", code: "refresh_ok", last_success_at_ms: h.now() });
  h.fetch.finishedAt = h.now();
  h.fetch.state = "done";
  h.advance(20 * INTERVAL_MS);
  assert.equal(h.tick(), undefined);
  assert.equal(h.calls(), 0);
});

test("Antigravity restart does not bypass a provider rate limit or use active demos", async () => {
  const h = harness("agy");
  h.report.source = "demo";
  assert.equal(h.tick(), undefined);
  h.report.source = "local";
  const first = h.tick();
  h.finish("HTTP 429");
  await first;
  Object.assign(h.health, { state: "not_running", last_attempt_at_ms: h.now(), error_kind: "rate_limited" });
  assert.equal(h.tick(), undefined);
  h.health.state = "error";
  h.advance(INTERVAL_MS);
  assert.equal(h.tick(), undefined);
});
