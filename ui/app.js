// qhud widget frontend — renders the poll payload emitted by the Rust
// backend ("qhud://report"). No framework, no bundler: the DOM is
// patched in place so 2s refreshes never re-trigger CSS animations.
(() => {
  "use strict";

  const tilesEl = document.getElementById("tiles");
  const summaryEl = document.getElementById("summary");
  const quotasEl = document.getElementById("quotas");
  const metaEl = document.getElementById("meta");
  const srcBadge = document.getElementById("srcBadge");
  const grip = document.getElementById("grip");
  const { codexPlanDisplay, antigravityPlanDisplay, claudePlanDisplay, claudeOrganizationPlanLabel } = window.QhudPlanLabels;
  const providerHealth = window.QhudProviderHealth;
  const identities = window.QhudAccountIdentities;

  // localStorage can be denied outright in WebKitGTK for the tauri
  // custom-protocol origin (writes throw SecurityError) — never let
  // persistence break interaction.
  const store = {
    get(k) {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        if (v == null) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
      } catch {}
    },
  };

  const state = {
    payload: null,
    receivedAt: 0, // Date.now() when the payload arrived
    selected: store.get("qhud.selected"),
    nodes: new Map(), // pane_id -> tile element
  };
  const healthLocale = store.get("qhud.language") || "ko";

  // ---- formatting -------------------------------------------------

  const sev = (pct) =>
    pct < 60 ? "good" : pct < 75 ? "concern" : pct < 85 ? "warn" : "crit";

  function fmtTokens(n) {
    if (n == null) return null;
    if (n >= 1e6)
      return (
        (n / 1e6)
          .toFixed(2)
          .replace(/\.?0+$/, (m) => (m === ".00" ? ".00" : "")) + "M"
      );
    if (n >= 1e3) return Math.round(n / 1e3) + "K";
    return String(n);
  }

  // Coarse age for stored snapshots — the answer to "how stale is this?"
  function fmtAgeMs(ms) {
    const min = Math.round((Date.now() - ms) / 60000);
    if (min < 90) return `${Math.max(min, 0)}m`;
    const hours = Math.round(min / 60);
    if (hours < 48) return `${hours}h`;
    return `${Math.round(hours / 24)}d`;
  }

  function readingTime(ms) {
    const date = new Date(ms);
    const today = date.toDateString() === new Date().toDateString();
    const time = date.toLocaleString(healthLocale, {
      ...(today ? {} : { month: "numeric", day: "numeric" }),
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
    return `${providerHealth.strings(healthLocale).checked} ${time}`;
  }

  // Minor-unit money (cents when exponent 2) → display string. Money
  // stays integer all the way from the wire; division happens only here.
  function fmtMinor(minor, exponent, currency) {
    const exp = exponent ?? 2;
    const amount = (minor / 10 ** exp).toFixed(exp);
    return currency === "USD" || currency == null
      ? `$${amount}`
      : `${amount} ${currency}`;
  }

  function fmtReset(unix) {
    const diff = unix * 1000 - Date.now();
    if (diff <= 0) return "now";
    const mins = Math.ceil(diff / 60000);
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) {
      const mm = mins % 60;
      return mm ? `${hours}h${String(mm).padStart(2, "0")}m` : `${hours}h`;
    }
    const days = Math.floor(hours / 24);
    const hh = hours % 24;
    return hh ? `${days}d ${hh}h` : `${days}d`;
  }

  function fmtElapsed(baseSecs) {
    const drift = Math.max(
      0,
      Math.floor((Date.now() - state.receivedAt) / 1000),
    );
    const s = baseSecs + drift;
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function clock(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  // ---- tile construction / patching -------------------------------

  function buildTile(pane) {
    const tile = el("section", "tile compact");
    tile.dataset.paneId = pane.pane_id;

    const head = el("div", "head");
    head.append(
      el("span", "pane"),
      el("span", "sess"),
      el("span", "conflict-mark", "⚠"),
      el("span", "ver"),
      el("span", "pill"),
    );
    tile.append(
      head,
      el("div", "cfg"),
      el("div", "gauges"),
      el("div", "conflict"),
    );

    // pointerdown, not click: click synthesis needs a clean
    // down+up pair, while pointerdown delivery is beacon-proven on
    // this webview. Render first — persistence must never gate UI.
    tile.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      state.selected = state.selected === pane.pane_id ? null : pane.pane_id;
      render();
      store.set("qhud.selected", state.selected);
      if (window.__qhudBeacon)
        window.__qhudBeacon({
          kind: "tile_selection",
          state: tile.classList.contains("selected") ? "selected" : "cleared",
        });
    });
    return tile;
  }

  function gaugeRow(key) {
    const row = el("div", "gauge");
    row.dataset.key = key;
    const track = el("span", "g-track");
    track.append(el("span", "g-fill"));
    const val = el("span", "g-val");
    val.append(document.createTextNode(""), el("i", null, "%"));
    row.append(
      el("span", "g-label", key.toUpperCase()),
      track,
      val,
      el("span", "g-reset"),
    );
    return row;
  }

  function patchGauges(tile, pane) {
    const wrap = tile.querySelector(".gauges");
    // Tiles show pane-scoped facts only; 5h/7d are account facts and
    // live in the provider quota strip (D-011).
    const defs = [["ctx", pane.gauges.ctx]];
    for (const [key, g] of defs) {
      let row = wrap.querySelector(`[data-key="${key}"]`);
      if (!g) {
        if (row) row.remove();
        continue;
      }
      if (!row) {
        row = gaugeRow(key);
        wrap.append(row);
      }
      row.dataset.sev = sev(g.pct);
      row.title = g.source ? `source: ${g.source}` : "";
      row.querySelector(".g-fill").style.width = g.pct + "%";
      row.querySelector(".g-val").firstChild.nodeValue = g.pct;
      const reset = row.querySelector(".g-reset");
      if (g.reset_unix) {
        reset.dataset.resetUnix = g.reset_unix;
        reset.classList.toggle(
          "soon",
          g.reset_unix * 1000 - Date.now() < 60 * 60000,
        );
        reset.innerHTML = "";
        reset.append("resets ", el("b", null, fmtReset(g.reset_unix)));
      } else {
        delete reset.dataset.resetUnix;
        reset.classList.remove("soon");
        const of = fmtTokens(g.of_tokens);
        reset.textContent = of ? `of ${of}` : "";
      }
    }
  }

  function patchCfg(tile, pane) {
    const cfg = tile.querySelector(".cfg");
    cfg.innerHTML = "";
    const items = [];
    const push = (k, v, cls) => v && items.push([k, v, cls]);
    push("model", pane.model);
    push("effort", pane.effort);
    for (const f of pane.flags || []) items.push([null, f, "flag"]);
    push("branch", pane.branch);
    push("cwd", pane.cwd);
    push("mem", pane.mem);
    if (pane.cost_usd != null) push("cost", `$${pane.cost_usd.toFixed(2)}`);
    for (const [k, v, cls] of items) {
      const item = el("span", "item" + (cls ? " " + cls : ""));
      if (k) item.append(el("span", "k", k));
      item.append(el("span", "v", v));
      cfg.append(item);
    }
    cfg.hidden = items.length === 0;
  }

  function patchConflict(tile, pane) {
    const box = tile.querySelector(".conflict");
    box.innerHTML = "";
    const c = (pane.conflicts || [])[0];
    if (!c) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.append(el("span", "mark", "⚠ CONFLICT"));
    if (c.paths && c.paths.length)
      box.append(el("span", "file", c.paths.join(", ")));
    else box.append(el("span", null, c.reason));
    if (c.peers && c.peers.length) {
      box.append("· with ");
      box.append(el("span", "peer", c.peers.join(", ")));
    }
  }

  function patchTile(tile, pane) {
    const expanded = state.selected === pane.pane_id;
    tile.classList.toggle("selected", expanded);
    tile.classList.toggle("compact", !expanded);

    tile.querySelector(".pane").textContent = pane.label;
    tile.querySelector(".sess").textContent = pane.session
      ? "@" + pane.session
      : "";

    const mark = tile.querySelector(".conflict-mark");
    mark.hidden = !(pane.conflicts && pane.conflicts.length);

    const ver = tile.querySelector(".ver");
    ver.innerHTML = "";
    if (pane.cli_version) {
      ver.append(`v${pane.cli_version}`);
      if (pane.update_hint) ver.append(el("i", "upd", `↑ ${pane.update_hint}`));
    }

    const pill = tile.querySelector(".pill");
    pill.className = `pill ${pane.status}`;
    pill.innerHTML = "";
    pill.append(el("i", "led"), pane.status_label);
    if (pane.elapsed_secs != null) {
      const sp = el("b", "elapsed", fmtElapsed(pane.elapsed_secs));
      sp.dataset.baseSecs = pane.elapsed_secs;
      pill.append(" ", sp);
    }

    // Detail sections only render on the expanded tile (mockup: the
    // selected pane shows config + conflict, others stay compact).
    if (expanded) {
      patchCfg(tile, pane);
      patchConflict(tile, pane);
    } else {
      const cfg = tile.querySelector(".cfg");
      cfg.hidden = true;
      const conflict = tile.querySelector(".conflict");
      conflict.hidden = true;
    }
    patchGauges(tile, pane);
  }

  // ---- provider quota strip (account-scoped facts, D-011) ---------

  function patchPlanInfo(chip, facts, account) {
    const note = identities.billingForAccount(state.payload?.billing_cycles, facts, account);
    const price = facts ? window.QhudPlanPrices.priceFor({
      ...facts, billingCycle: note?.cycle, billingVerifiedAt: note?.verified_at_ms,
    }, healthLocale) : null;
    window.QhudPriceChip.patch(chip, price);
    patchModelGuide(chip, { ...facts, seatType: facts?.seatType ?? facts?.seatAnnotation?.seat_type });
    return price?.detail;
  }

  function patchModelGuide(anchor, facts) {
    const guide = window.QhudModelGuide.lookup(facts, healthLocale);
    let panel = anchor.nextElementSibling;
    if (!panel?.classList.contains("q-model-guide")) panel = null;
    if (!guide) {
      panel?.remove();
      return;
    }
    if (!panel) {
      panel = el("details", "q-model-guide");
      panel.append(el("summary"), el("div", "q-model-names"), el("small"));
      anchor.after(panel);
    }
    // Reusing the disclosure preserves focus and the reader's open state
    // while the HUD polls for quota changes.
    const content = [guide.title, guide.lines.join("\n"), guide.source];
    for (const [index, node] of Array.from(panel.children).entries()) {
      if (node.textContent !== content[index]) node.textContent = content[index];
    }
  }

  function patchResetCredits(row, credits) {
    const badge = row.querySelector("span.q-reset-credits");
    let panel = row.querySelector("details.q-reset-offers");
    badge.hidden = !credits.label || !!credits.observed;
    badge.textContent = credits.label || "";
    badge.title = credits.hint;
    if (!credits.observed) {
      panel?.remove();
      return;
    }
    if (!panel) {
      panel = el("details", "q-reset-offers");
      panel.append(el("summary", "q-reset-credits"), el("div", "q-model-names"));
      badge.after(panel);
    }
    if (panel.firstChild.textContent !== credits.label) panel.firstChild.textContent = credits.label;
    if (panel.lastChild.textContent !== credits.hint) panel.lastChild.textContent = credits.hint;
  }

  function buildQuotaRow(provider) {
    const row = el("div", "q-row");
    row.dataset.provider = provider;
    row.append(
      el("span", "q-prov", provider),
      el("span", "q-acct"),
      el("span", "q-scope"),
      el("span", "q-plan"),
      el("span", "q-seat-annotation"),
      el("span", "q-price"),
      el("span", "q-extra"),
      el("span", "q-reset-credits"),
      el("span", "q-age"),
    );
    if (provider === "claude") {
      const btn = el("button", "q-refresh", "⟳");
      btn.title = "fetch live usage, including per-model windows";
      row.append(btn);
    }
    if (provider === "agy") {
      const btn = el("button", "q-refresh", "⟳");
      btn.title = "read quota from Antigravity on this computer";
      row.append(btn);
    }
    if (provider === "codex") {
      // Fetching used to be the row CLICK, which collided with rows
      // becoming selectable — network stays behind an explicit ⟳.
      const btn = el("button", "q-refresh", "⟳");
      btn.title = "fetch workspace usage (network)";
      row.append(btn);
    }
    for (const win of ["5h", "7d"])
      row.append(buildChip(win, win.toUpperCase()));
    // Selecting the row expands this inline (filled by renderQuotas with
    // the same facts the hover tooltip carries).
    row.append(el("div", "q-detail"));
    return row;
  }

  function buildChip(win, label) {
    const chip = el("span", "q-chip");
    chip.dataset.win = win;
    const track = el("span", "q-track");
    track.append(el("span", "q-fill"));
    const val = el("span", "q-val");
    val.append(document.createTextNode(""), el("i", null, "%"));
    chip.append(
      el("span", "q-label", label),
      track,
      val,
      el("span", "q-reset"),
    );
    return chip;
  }

  function patchQuotaChip(chip, g) {
    if (!g || !providerHealth.validPercent(g.pct)) {
      chip.hidden = true;
      return;
    }
    chip.hidden = false;
    chip.dataset.sev = sev(g.pct);
    chip.querySelector(".q-fill").style.width = g.pct + "%";
    chip.querySelector(".q-val").firstChild.nodeValue = g.pct;
    const reset = chip.querySelector(".q-reset");
    const label = chip.querySelector(".q-label").textContent;
    chip.title = `${label}: ${g.pct}% used`;
    if (g.reset_unix) {
      chip.title += ` · resets ${new Date(g.reset_unix * 1000).toLocaleString()}`;
      reset.dataset.resetUnix = g.reset_unix;
      reset.classList.toggle(
        "soon",
        g.reset_unix * 1000 - Date.now() < 60 * 60000,
      );
      reset.textContent = fmtReset(g.reset_unix);
    } else {
      delete reset.dataset.resetUnix;
      reset.classList.remove("soon");
      reset.textContent = "";
    }
  }

  // Codex workspaces (personal / business) live behind ONE login and share
  // its token. Both the button and the opt-in schedule use this same request.
  const codexFetch = { state: "idle", rows: [], error: null, at: 0, finishedAt: 0 };
  // Each provider owns its in-flight request and last successful response.
  const claudeFetch = { state: "idle", data: null, error: null, at: 0, finishedAt: 0 };
  // Antigravity uses the running app's local service.
  const agyFetch = { state: "idle", data: null, error: null, at: 0, finishedAt: 0 };
  const loginRows = new WeakMap();
  const loginControls = new Map();
  let signingInProvider = null;
  const usageChecks = {
    codex: { fetch: codexFetch, refresh: fetchCodexWorkspaces },
    claude: { fetch: claudeFetch, refresh: refreshClaudeUsage },
    agy: { fetch: agyFetch, refresh: refreshAgyUsage },
  };
  for (const [provider, check] of Object.entries(usageChecks)) {
    check.setting = `qhud.${provider}AutoRefresh`;
    check.enabled = store.get(check.setting) === "1";
    const refresh = provider === "agy" ? () => refreshAgyUsage(true) : check.refresh;
    check.scheduler = window.QhudAutoRefresh.controller({ provider, refresh });
  }

  function registeredProfile(key) {
    const matches = (state.payload?.configured_connections || []).filter((p) => p.key === key);
    return matches.length === 1 ? matches[0] : null;
  }
  const profileLogin = window.QhudProfileLogin.controller({
    lookup: registeredProfile,
    async authenticate(key) {
      signingInProvider = registeredProfile(key)?.provider;
      try {
        await usageChecks[signingInProvider]?.fetch.pending;
        return await window.__TAURI__.core.invoke("reauthenticate_profile", { key });
      } finally {
        signingInProvider = null;
      }
    },
    async refresh(provider) {
      // If a request started before sign-in, let it settle and then read
      // the newly authenticated account. Only this provider is refreshed.
      const prior = provider === "claude" ? claudeFetch.pending : codexFetch.pending;
      if (prior) await prior;
      return provider === "claude" ? refreshClaudeUsage() : fetchCodexWorkspaces();
    },
    changed: () => render(),
  });
  function tickAutoRefresh() {
    if (!window.__TAURI__?.core?.invoke) return;
    for (const [provider, check] of Object.entries(usageChecks)) {
      if (check.enabled && signingInProvider !== provider) {
        void check.scheduler.tick(state.payload, check.fetch);
      }
    }
  }

  function renderLoginActions() {
    const alive = new Set();
    const t = providerHealth.strings(healthLocale);
    for (const row of quotasEl.querySelectorAll(".q-row")) {
      for (const bound of loginRows.get(row) || []) {
        const p = registeredProfile(bound.key);
        if (!window.QhudProfileLogin.sameProfile(p, bound) || alive.has(p.key)) continue;
        const message = profileLogin.messageFor(p);
        const canLogin = window.QhudProfileLogin.eligible(p) && !!window.__TAURI__?.core?.invoke;
        if (!canLogin && !message) continue;
        alive.add(p.key);
        let control = loginControls.get(p.key);
        if (!control) {
          control = el("span", "q-login-control");
          const button = el("button", "q-login-button");
          button.type = "button";
          const activate = (e) => {
            e.stopPropagation();
            e.preventDefault();
            if (!button.disabled) void profileLogin.start(control.loginTarget);
          };
          button.addEventListener("pointerdown", (e) => { if (e.button === 0) activate(e); });
          button.addEventListener("click", (e) => { if (e.detail === 0) activate(e); });
          const status = el("span", "q-login-status");
          status.setAttribute("role", "status");
          control.append(button, status);
          loginControls.set(p.key, control);
        }
        if (control.parentNode !== row) row.insertBefore(control, row.querySelector(".q-detail"));
        control.loginTarget = p;
        const [button, status] = control.children;
        const label = ["wrong_scope", "wrong_account"].includes(p.state) ? t.signInTarget :
          p.state === "login_required" ? t.signIn : t.signInAgain;
        button.textContent = label;
        button.setAttribute("aria-label", [providerHealth.NAMES[p.provider], p.email, t[p.scope], label].join(" · "));
        button.title = t.loginTarget(p.email, t[p.scope]);
        button.hidden = !canLogin || ["auth_waiting", "auth_refreshing", "auth_updated", "auth_usage_unavailable"].includes(message);
        button.disabled = profileLogin.pending();
        const feedback = t[message] || "";
        if (feedback !== status.textContent) status.textContent = feedback;
      }
    }
    for (const [key, control] of loginControls) {
      if (!alive.has(key)) {
        control.remove();
        loginControls.delete(key);
      }
    }
  }

  function refreshAgyUsage(automatic = false) {
    return agyFetch.pending ??= readAgyUsage(automatic).finally(() => { agyFetch.pending = null; });
  }
  async function readAgyUsage(automatic) {
    agyFetch.state = "loading";
    agyFetch.error = null;
    render();
    try {
      const inv = window.__TAURI__?.core?.invoke;
      if (!inv) throw new Error("not running under Tauri");
      agyFetch.data = await inv("fetch_agy_usage", { automatic });
      agyFetch.at = agyFetch.data.fetched_at_ms;
      agyFetch.state = "done";
    } catch (e) {
      agyFetch.state = "error";
      agyFetch.error = String(e);
    }
    agyFetch.finishedAt = Date.now();
    render();
  }

  function refreshClaudeUsage() {
    if (signingInProvider === "claude") return Promise.resolve(null);
    return claudeFetch.pending ??= fetchClaudeUsage().finally(() => { claudeFetch.pending = null; });
  }
  async function fetchClaudeUsage() {
    claudeFetch.state = "loading";
    claudeFetch.error = null;
    render();
    try {
      const inv = window.__TAURI__?.core?.invoke;
      if (!inv) throw new Error("not running under Tauri");
      claudeFetch.data = await inv("fetch_claude_usage");
      claudeFetch.at = Date.now();
      claudeFetch.state = "done";
    } catch (e) {
      claudeFetch.state = "error";
      claudeFetch.error = String(e);
    }
    claudeFetch.finishedAt = Date.now();
    render();
    // The command succeeding does not prove the per-model gauges rendered —
    // that distinction is exactly what let a wrong Fable value ship before.
    if (claudeFetch.state === "done") {
      const rows = Array.isArray(claudeFetch.data) ? claudeFetch.data : [];
      const scopedTotal = rows.reduce(
        (n, r) => n + (r.usage?.scoped?.length || 0),
        0,
      );
      window.__TAURI__?.core?.invoke("ui_event", {
        event: {
          kind: "claude_refresh",
          sources: rows.length,
          scoped: scopedTotal,
          rendered: quotasEl.querySelectorAll('[data-win^="m:"]').length,
        },
      });
      logLabels("after-claude-refresh");
    }
    return claudeFetch.state === "done" ? claudeFetch.data : null;
  }
  // Provider words are long and the strip is ~520px; shorten without
  // inventing meaning.
  const shortPlan = (s) =>
    ({ claude_team: "team", claude_max: "max", claude_pro: "pro" })[s] || s;
  const shortTier = (s) =>
    String(s)
      .replace(/^default_/, "")
      .replace(/^claude_/, "");

  function fetchCodexWorkspaces() {
    if (signingInProvider === "codex") return Promise.resolve(null);
    return codexFetch.pending ??= readCodexWorkspaces().finally(() => { codexFetch.pending = null; });
  }
  async function readCodexWorkspaces() {
    codexFetch.state = "loading";
    codexFetch.error = null;
    render();
    try {
      const inv = window.__TAURI__?.core?.invoke;
      if (!inv) throw new Error("not running under Tauri");
      codexFetch.rows = await inv("fetch_codex_workspaces");
      codexFetch.at = Math.max(0, ...codexFetch.rows.map((w) => w.fetched_at_ms || 0)) || Date.now();
      codexFetch.state = "done";
    } catch (e) {
      codexFetch.state = "error";
      codexFetch.error = String(e);
    }
    codexFetch.finishedAt = Date.now();
    render();
    return codexFetch.state === "done" ? codexFetch.rows : null;
  }

  // A workspace's windows in the snapshot shape the row-override path
  // expects (the JS twin of the backend's workspace_snapshot).
  function wsToUsage(w) {
    const u = { five_hour: null, seven_day: null, scoped: [], reset_credits: w.reset_credits };
    for (const x of w.windows || []) {
      if (!x.scope && x.label === "5h")
        u.five_hour = { pct: x.used_percent, reset_unix: x.reset_unix };
      else if (!x.scope && x.label === "weekly")
        u.seven_day = { pct: x.used_percent, reset_unix: x.reset_unix };
      else
        u.scoped.push({
          kind: `pool_${x.label}`,
          scope: x.scope || "codex",
          pct: x.used_percent,
          reset_unix: x.reset_unix,
        });
    }
    return u;
  }

  // The workspace rows to show: a fetch made this session always wins;
  // before any fetch, the stored rows from qhud's LAST explicit fetch
  // (riding the payload) render instead — dated, never passing for live.
  function codexSource() {
    return identities.codexSource(codexFetch, state.payload);
  }

  // Rebuilds are gated on a source signature: renderCodexExtra now runs on
  // every 2 s payload (for the stored rows), and unconditionally recreating
  // the rows would retrigger the gauge CSS transitions each tick. Between
  // rebuilds only the age caption moves.
  let codexRowsSig = null;

  // Render each Codex workspace as its OWN row. One login owns several
  // workspaces (personal + business) with separate quota, so collapsing
  // them into a tooltip hid the very thing the fetch is for.
  function renderCodexExtra() {
    const clearRows = () => {
      for (const r of [...quotasEl.querySelectorAll("[data-wsid]")]) r.remove();
    };

    // A failed or pending request must not remove the previous workspace
    // readings or their age. The provider header owns connection feedback.

    const { rows, at, stored, freshKeys } = codexSource();
    // The ACTIVE login's workspace lives merged on the provider row
    // (same pool as the pane statusline — two rows would be the same 7D
    // twice, clock-skewed); ↳ rows are for the others only.
    const codexAccounts = (state.payload?.quotas || []).filter((q) => q.provider === "codex").map((q) => q.account);
    const merged = new Set(codexAccounts.map((account) => identities.activeWorkspace(rows, account, codexAccounts))
      .filter(Boolean).map(identities.workspaceKey));
    const visible = rows.filter((w) => !merged.has(identities.workspaceKey(w)));
    if (visible.length === 0) {
      // Nothing to hang below the row; provenance lives on the row/tooltip.
      const sig = `${stored}:${at}:0`;
      if (sig !== codexRowsSig) {
        codexRowsSig = sig;
        clearRows();
      }
      return;
    }
    const connectionSig = (state.payload?.configured_connections || [])
      .filter((profile) => profile.provider === "codex")
      .map((profile) => [profile.key, profile.email, profile.account_id, profile.scope, profile.state, profile.has_row, profile.expires_at_ms, profile.seat_annotation]);
    const billing = state.payload?.billing_cycles?.filter((note) => note.provider === "codex");
    const sig = JSON.stringify([stored, at, visible.map((w) =>
      [identities.workspaceKey(w), w.plan_type, w.fetched_at_ms, freshKeys.has(identities.workspaceKey(w))]), connectionSig, billing]);
    if (sig === codexRowsSig) return; // same rows; only the caption moved
    codexRowsSig = sig;
    clearRows();
    // The plan belongs to a WORKSPACE, not the login. A reviewed presentation
    // mapping turns known wire values into product names; unknown values stay
    // in the tooltip instead of leaking into the badge.

    for (const w of visible) {
      const rowStored = !freshKeys.has(identities.workspaceKey(w));
      const rowAt = w.fetched_at_ms || at;
      const row = el("div", `q-row q-ws${rowStored ? " q-stored" : ""}`);
      row.dataset.wsid = identities.workspaceKey(w);
      const wins = (w.windows || []).filter((x) => x.used_percent != null);
      row.append(
        el(
          "span",
          "q-acct",
          // A hex id prefix is not a label a human can act on. Registry name
          // wins, then whatever accounts/check supplied, and the id is only a
          // last resort.
          w.email || (state.payload?.workspace_names || {})[w.account_id] ||
            w.name ||
            w.account_id.slice(0, 8),
        ),
        el("span", "q-scope"),
        el(
          "span",
          "q-plan",
          codexPlanDisplay(
            (state.payload?.workspace_plans || {})[w.account_id],
            w.plan_type,
          ) || "",
        ),
      );
      const annotation = identities.seatAnnotationForAccount(state.payload?.configured_connections, "codex", w);
      const seat = providerHealth.seatAnnotationView(annotation, healthLocale);
      const workspaceName = (state.payload?.workspace_names || {})[w.account_id] || w.name;
      const kind = identities.accountScope("codex", w.plan_type) || (seat ? "team" : "");
      const scope = identities.organizationLabel("codex", null, workspaceName || seat?.workspaceName, healthLocale, kind);
      row.querySelector(".q-scope").textContent = scope;
      identifyRow(row, "codex", w.email, kind);
      if (seat) {
        const badge = el("span", "q-seat-annotation", seat.label);
        badge.title = seat.detail;
        row.append(badge);
      }
      const priceChip = el("span", "q-price");
      row.append(priceChip);
      const priceDetail = patchPlanInfo(priceChip, { provider: "codex", planType: w.plan_type, seatAnnotation: annotation }, w);
      const resetCredits = providerHealth.resetCreditsView(w, null, healthLocale);
      if (resetCredits.label) {
        const badge = el("span", "q-reset-credits", resetCredits.label);
        badge.title = resetCredits.hint;
        row.append(badge);
      }
      for (const x of wins) {
        const chip = el("span", "q-chip");
        chip.dataset.sev = sev(x.used_percent);
        const track = el("span", "q-track");
        track.append(el("span", "q-fill"));
        track.querySelector(".q-fill").style.width = x.used_percent + "%";
        const val = el("span", "q-val");
        val.append(document.createTextNode(x.used_percent), el("i", null, "%"));
        const reset = el("span", "q-reset");
        if (x.reset_unix) {
          reset.dataset.resetUnix = x.reset_unix;
          reset.textContent = fmtReset(x.reset_unix);
        }
        // A per-model pool has the same duration as the main one — the
        // NAME is the only thing telling two 7D chips apart. The version
        // prefix is dropped for width ("GPT-5.3-Codex-Spark" →
        // "Codex-Spark"); the full name stays in the chip tooltip.
        let labelText = winLabel(x.label);
        if (x.scope) {
          const short = x.scope.replace(/^GPT-[\d.]+-/, "");
          labelText = `${short} ${labelText}`;
          chip.title = x.scope;
        }
        chip.append(el("span", "q-label", labelText), track, val, reset);
        row.append(chip);
      }
      if (wins.length === 0) row.append(el("span", "q-age", "no window"));
      const meta = [];
      if (w.email) meta.push(`account: ${w.email}`);
      if (scope) meta.push(`workspace: ${scope}`);
      if (rowAt) {
        row.dataset.confirmedAt = String(rowAt);
        const checked = el("time", "q-age", readingTime(rowAt));
        checked.dateTime = new Date(rowAt).toISOString();
        checked.title = `${providerHealth.strings(healthLocale).lastSuccess} · ${new Date(rowAt).toLocaleString(healthLocale)}`;
        row.append(checked);
        meta.push(checked.title);
      }
      if (w.plan_type) meta.push(`plan_type (wire): ${w.plan_type}`);
      if (w.credits_balance) meta.push(`credits ${w.credits_balance}`);
      if (seat) meta.push(seat.detail);
      meta.push(priceDetail);
      meta.push(resetCredits.detail);
      const profiles = identities.connectionsForAccount(state.payload?.configured_connections, "codex", w);
      loginRows.set(row, profiles);
      for (const profile of profiles) {
        meta.push(providerHealth.configuredConnectionDetail(profile, healthLocale));
      }
      if (meta.length) row.title = meta.join("\n");
      const detail = el("div", "q-detail");
      detail.textContent = meta.length
        ? meta.join("\n")
        : `workspace ${w.account_id}`;
      row.append(detail);
      quotasEl.append(row);
    }
    // Report what was actually appended: the fetch succeeding in Rust does
    // not prove the workspace rows rendered (the pixels are unverifiable from
    // outside the webview, D-010).
    window.__TAURI__?.core?.invoke("ui_event", {
      event: {
        kind: "codex_workspace_rows",
        rows: rows.length,
        source: stored ? "stored" : "fetched",
        merged: rows.length - visible.length,
        rendered: quotasEl.querySelectorAll("[data-wsid]").length,
      },
    });
    logLabels(stored ? "stored-codex-rows" : "after-codex-fetch");
  }

  // ONE pointerdown handler for the whole strip (pointerdown, not click:
  // a keep-below widget never receives synthesized clicks reliably,
  // D-009). Selecting a row expands its detail inline — hover tooltips
  // barely exist for a window you are rarely pointing at — and network
  // is independent of row selection.
  //
  // History (2026-08-12, operator report "selection doesn't work"): the
  // ptr: breadcrumbs showed every click arriving and landing on strip
  // rows — which had no selection behavior at all, and ghost rows had
  // TWO identical listeners, so their toggle ran twice and visibly did
  // nothing. Selecting was never broken on the tiles; it did not exist
  // where the operator was clicking.
  quotasEl.addEventListener("pointerdown", async (e) => {
    if (e.target.closest?.(".q-model-guide, .q-reset-offers, .q-login-control")) return;
    if (e.target.classList?.contains("q-refresh")) {
      const provider = e.target.closest(".q-row")?.dataset.provider;
      if (provider === "agy") refreshAgyUsage();
      else if (provider === "codex") fetchCodexWorkspaces();
      else refreshClaudeUsage();
      return;
    }
    if (e.target.classList?.contains("q-forget")) {
      // Explicit dismissal — persisted, so it stays gone across restarts.
      const ghost = e.target.closest(".q-row[data-pkey]");
      if (!ghost) return;
      const [provider, ...rest] = ghost.dataset.pkey.split(":");
      try {
        await window.__TAURI__?.core?.invoke("forget_account", {
          provider,
          key: rest.join(":"),
        });
        ghost.remove();
        organizeAccountRows();
      } catch (err) {
        ghost.querySelector(".q-age").textContent = "dismiss failed";
        ghost.title = String(err);
      }
      return;
    }
    const row = e.target.closest?.(".q-row");
    if (!row) return;
    const guide = row.querySelector(".q-model-guide");
    if (guide && e.target.closest?.(".q-plan, .q-seat-annotation")) {
      guide.open = !guide.open;
      return;
    }
    row.classList.toggle("q-open");
    const rowKind = row.dataset.provider
      ? "provider_row"
      : row.dataset.wsid
        ? "codex_workspace"
        : "saved_account";
    window.__qhudBeacon?.({
      kind: "usage_selection",
      target: rowKind,
      state: row.classList.contains("q-open") ? "open" : "closed",
    });
  });

  // One gesture, every provider. Each fetch keeps its own state and
  // failure surface, so one provider's 401 never hides another's numbers.
  function refreshAll() {
    refreshClaudeUsage();
    fetchCodexWorkspaces();
    refreshAgyUsage();
  }

  const refreshAllBtn = document.getElementById("refreshAll");
  refreshAllBtn?.addEventListener("pointerdown", (e) => {
    // pointerdown, not click (D-009); stop the topbar drag from starting.
    e.stopPropagation();
    e.preventDefault();
    refreshAll();
  });

  // The topbar button mirrors the union of the per-provider fetch states,
  // so "something is fetching / something failed" is visible even when
  // the strip is scrolled or the failing row is collapsed.
  function patchRefreshAll() {
    if (!refreshAllBtn) return;
    const busy =
      claudeFetch.state === "loading" ||
      codexFetch.state === "loading" ||
      agyFetch.state === "loading";
    refreshAllBtn.textContent = busy ? "…" : "⟳";
    const errs = [claudeFetch.error, codexFetch.error, agyFetch.error].filter(
      Boolean,
    );
    refreshAllBtn.classList.toggle("err", !busy && errs.length > 0);
    refreshAllBtn.title = errs.length
      ? errs.join("\n")
      : "refresh usage for every provider (network)";
  }

  // Non-pointer trigger for the Codex fetch, relayed from `qhud --fetch-codex`
  // (a keep-below widget cannot receive synthesized clicks, D-010).
  window.__TAURI__?.event
    ?.listen("qhud://fetch-codex", () => fetchCodexWorkspaces())
    .catch(() => {});
  window.__TAURI__?.event
    ?.listen("qhud://refresh-claude", () => refreshClaudeUsage())
    .catch(() => {});
  window.__TAURI__?.event
    ?.listen("qhud://refresh-all", () => refreshAll())
    .catch(() => {});

  // Accounts that have connected before but have no live credential now.
  // Shown dimmed and numberless: their quota is still ticking, so hiding
  // them would be a lie of omission, but reading it needs a re-auth the
  // operator has to approve. Click for the guidance; ✕ to stop showing it.
  let ghostsOpen = store.get("qhud.ghostsOpen") === "1";

  function renderPlaceholders(list) {
    for (const row of [...quotasEl.querySelectorAll(".q-row[data-pkey]")]) {
      row.remove();
    }
    quotasEl.querySelector(".q-more")?.remove();
    if (list.length === 0) {
      quotasEl.hidden = quotasEl.children.length === 0;
      return;
    }
    // One summary line instead of N rows: these accounts have no live
    // credential, so they carry no numbers and should not cost N lines of a
    // desktop widget. Click to expand.
    const more = el("div", "q-more");
    more.textContent = `${ghostsOpen ? "⌃" : "⌵"} ${list.length} account${
      list.length === 1 ? "" : "s"
    } need auth`;
    more.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      ghostsOpen = !ghostsOpen;
      store.set("qhud.ghostsOpen", ghostsOpen ? "1" : null);
      renderPlaceholders(list);
      organizeAccountRows();
    });
    quotasEl.append(more);
    if (!ghostsOpen) {
      quotasEl.hidden = quotasEl.children.length === 0;
      return;
    }
    for (const p of list) {
      const row = el("div", "q-row q-ghost");
      row.dataset.pkey = `${p.provider}:${p.key}`;
      row.append(
        el("span", "q-prov", p.provider),
        el("span", "q-acct", p.label || p.key),
        el("span", "q-plan", p.plan || ""),
        el("span", "q-age", "needs re-auth"),
      );
      // Older registry keys may be opaque IDs; a display alias alone
      // cannot link a remembered row to a verified email.
      const login = /^[^\s@]+@[^\s@]+$/.test(p.key) ? p.key : "";
      identifyRow(row, p.provider, login, "");
      if (!p.plan) row.querySelector(".q-plan").hidden = true;
      const dismiss = el("button", "q-forget", "✕");
      dismiss.title = "stop showing this account";
      row.append(dismiss);
      row.title = `${p.label || p.key} — no stored credential.\n\n${
        p.hint || "sign in again to make it live"
      }`;
      const detail = el("div", "q-detail");
      detail.textContent = `no stored credential.\n${
        p.hint || "sign in again to make it live"
      }`;
      row.append(detail);
      quotasEl.append(row);
    }
    quotasEl.hidden = quotasEl.children.length === 0;
  }

  // Provider is the OUTER axis: it is what the operator picks when deciding
  // where to run the next task, it matches the pane vocabulary
  // (claude:1:main), and there are exactly three of them — so the widget's
  // scan path and height stay stable as accounts multiply.
  function providerHeader(provider) {
    let h = quotasEl.querySelector(`.q-sect[data-sect="${provider}"]`);
    if (!h) {
      h = el("div", "q-sect");
      h.dataset.sect = provider;
      const toggle = el("button", "q-health-toggle");
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.append(el("span", "q-health-name", providerHealth.NAMES[provider] || provider), el("span", "q-health-state"), el("span", "q-health-caret", "⌄"));
      const summary = el("span", "q-health-summary");
      const refresh = el("button", "q-health-refresh", "⟳");
      refresh.type = "button";
      const detail = el("div", "q-health-detail");
      detail.id = `health-detail-${provider}`;
      detail.hidden = true;
      toggle.setAttribute("aria-controls", detail.id);
      const activateToggle = (e) => {
        e.stopPropagation();
        e.preventDefault();
        detail.hidden = !detail.hidden;
        toggle.setAttribute("aria-expanded", String(!detail.hidden));
        toggle.querySelector(".q-health-caret").textContent = detail.hidden ? "⌄" : "⌃";
      };
      const activateRefresh = (e) => {
        e.stopPropagation();
        e.preventDefault();
        usageChecks[provider].refresh();
      };
      toggle.addEventListener("pointerdown", activateToggle);
      refresh.addEventListener("pointerdown", activateRefresh);
      // Native keyboard activation generates a click with detail=0. Pointer
      // clicks already ran above; handling both would toggle twice.
      toggle.addEventListener("click", (e) => { if (e.detail === 0) activateToggle(e); });
      refresh.addEventListener("click", (e) => { if (e.detail === 0) activateRefresh(e); });
      h.append(toggle);
      const check = usageChecks[provider];
      if (check) {
        const auto = el("button", "q-auto-refresh");
        auto.type = "button";
        const activateAuto = (e) => {
          e.stopPropagation();
          e.preventDefault();
          check.enabled = !check.enabled;
          store.set(check.setting, check.enabled ? "1" : "0");
          render();
          tickAutoRefresh();
        };
        auto.addEventListener("pointerdown", (e) => { if (e.button === 0) activateAuto(e); });
        auto.addEventListener("click", (e) => { if (e.detail === 0) activateAuto(e); });
        h.append(auto);
      }
      h.append(refresh, summary, detail);
    }
    return h;
  }

  function renderProviderHealth() {
    const entries = state.payload?.provider_health || [];
    for (const provider of providerHealth.PROVIDERS) {
      const health = entries.find((item) => item.provider === provider) || {};
      const model = providerHealth.view(health, {
        provider, fetch: usageChecks[provider].fetch, quotas: state.payload?.quotas || [], locale: healthLocale,
      });
      const header = providerHeader(provider);
      if (!header.isConnected) quotasEl.append(header);
      header.dataset.health = model.state;
      header.dataset.tone = model.tone;
      header.querySelector(".q-health-state").textContent = model.label;
      header.querySelector(".q-health-summary").textContent = model.summary;
      header.querySelector(".q-health-detail").textContent = model.detail;
      const auto = header.querySelector(".q-auto-refresh");
      if (auto) {
        const t = providerHealth.strings(healthLocale);
        auto.hidden = !window.__TAURI__?.core?.invoke || state.payload?.source === "demo";
        const enabled = usageChecks[provider].enabled;
        const paused = enabled && health.manual_refresh_only;
        auto.textContent = paused ? t.autoPaused : enabled ? t.autoOn : t.autoOff;
        auto.title = paused ? t.agyManualHint : t.autoLabel(model.name);
        auto.setAttribute("aria-label", `${auto.title} · ${auto.textContent}`);
        auto.setAttribute("aria-pressed", String(enabled));
      }
      const toggle = header.querySelector(".q-health-toggle");
      toggle.title = `${model.name} · ${model.detailsLabel}`;
      const button = header.querySelector(".q-health-refresh");
      button.textContent = model.busy ? "…" : "⟳";
      button.disabled = model.busy;
      button.title = model.refreshLabel;
      button.setAttribute("aria-label", model.refreshLabel);
      for (const row of quotasEl.querySelectorAll(`.q-row[data-provider="${provider}"]`)) {
        const confirmedAt = Number(row.dataset.confirmedAt);
        row.classList.toggle("q-usage-stale", confirmedAt
          ? Date.now() - confirmedAt > window.QhudAutoRefresh.INTERVAL_MS
          : model.stale);
      }
    }
    quotasEl.hidden = false;
  }

  function renderConfiguredConnections(profiles) {
    const alive = new Set();
    for (const profile of profiles || []) {
      const model = providerHealth.configuredConnectionView(profile, healthLocale);
      if (!model) continue;
      const annotation = identities.seatAnnotationForProfile(profile);
      const seat = providerHealth.seatAnnotationView(annotation, healthLocale);
      const key = `${model.provider}:${model.key}`;
      alive.add(key);
      let row = quotasEl.querySelector(`[data-connection-key="${CSS.escape(key)}"]`);
      if (!row) {
        row = el("div", "q-row q-connection");
        row.dataset.connectionKey = key;
        row.append(el("span", "q-acct"), el("span", "q-scope"), el("span", "q-plan"), el("span", "q-seat-annotation"), el("span", "q-price"), el("span", "q-connection-state"), el("div", "q-detail"));
        quotasEl.append(row);
      }
      row.dataset.connectionState = model.state;
      loginRows.set(row, [profile]);
      row.querySelector(".q-acct").textContent = model.email;
      identifyRow(row, model.provider, profile.email, profile.scope);
      row.querySelector(".q-scope").textContent = [model.scope, seat?.workspaceName].filter(Boolean).join(" · ");
      const plan = row.querySelector(".q-plan");
      plan.textContent = model.plan || "";
      plan.hidden = !model.plan;
      const badge = row.querySelector(".q-seat-annotation");
      badge.textContent = seat?.label || "";
      badge.title = seat?.detail || "";
      badge.hidden = !seat;
      // A connection-only row can coexist with a dated usage row for this
      // workspace. Show a price here only when the profile supplies plan evidence.
      const observedPlan = model.state === "usage_unavailable" ? profile.observed_plan : null;
      const priceDetail = patchPlanInfo(row.querySelector(".q-price"), annotation || observedPlan
        ? { provider: model.provider, seatAnnotation: annotation, observedPlan } : null,
        annotation && { email: annotation.email, account_id: annotation.workspace_id });
      row.querySelector(".q-connection-state").textContent = model.label;
      const detail = [model.detail, seat?.detail, priceDetail].filter(Boolean).join("\n");
      row.querySelector(".q-detail").textContent = detail;
      row.title = detail;
    }
    for (const row of quotasEl.querySelectorAll("[data-connection-key]")) {
      if (!alive.has(row.dataset.connectionKey)) row.remove();
    }
  }

  function identifyRow(row, provider, email, scope) {
    row.dataset.groupProvider = provider;
    row.dataset.login = identities.email(email);
    row.dataset.scope = scope || "";
    const account = row.querySelector(".q-acct");
    account.classList.toggle("q-group-email", !!row.dataset.login &&
      identities.email(account.textContent) === row.dataset.login);
  }

  function placeAccountGroups(groups, previous, existing, provider, inHistory = false) {
    for (const group of groups) {
      if (!group.email) {
        const row = group.rows[0].row;
        if (previous.nextElementSibling !== row) previous.after(row);
        previous = row;
        continue;
      }
      const key = JSON.stringify([provider, group.email, inHistory]);
      let container = existing.get(key);
      if (!container) {
        container = el("section", "q-account-group");
        container.dataset.groupKey = key;
        container.setAttribute("aria-label", group.email);
        container.append(el("h3", "q-account-heading", group.email));
      }
      existing.delete(key);
      if (previous.nextElementSibling !== container) previous.after(container);
      previous = container;
      let child = container.firstElementChild;
      for (const { row } of group.rows) {
        if (child.nextElementSibling !== row) child.after(row);
        child = row;
      }
    }
    return previous;
  }

  // Keep the keyed rows and the history disclosure in place across polls.
  function organizeAccountRows() {
    const existing = new Map(Array.from(quotasEl.querySelectorAll(".q-account-group"),
      (group) => [group.dataset.groupKey, group]));
    for (const section of quotasEl.querySelectorAll(".q-sect")) {
      const provider = section.dataset.sect;
      const rows = Array.from(quotasEl.querySelectorAll(`.q-row[data-group-provider="${CSS.escape(provider)}"]`),
        (row) => ({ row, email: row.dataset.login, scope: row.dataset.scope }));
      const current = rows.filter(({ row }) => !row.hasAttribute("data-agy-history"));
      const last = placeAccountGroups(identities.groupAccountRows(current), section, existing, provider);
      if (provider !== "agy") continue;
      const history = identities.groupAccountRows(rows.filter(({ row }) => row.hasAttribute("data-agy-history")));
      let panel = quotasEl.querySelector(".q-agy-history");
      if (!history.length) {
        panel?.remove();
        continue;
      }
      if (!panel) {
        panel = el("details", "q-agy-history");
        panel.append(el("summary"));
      }
      if (last.nextElementSibling !== panel) last.after(panel);
      const summary = panel.firstElementChild;
      const label = [providerHealth.strings(healthLocale).verifiedHistory,
        history.length === 1 && history[0].email].filter(Boolean).join(" · ");
      if (summary.textContent !== label) summary.textContent = label;
      placeAccountGroups(history, summary, existing, provider, true);
    }
    for (const empty of existing.values()) empty.remove();
  }

  // One vocabulary for one fact: every window is named by its duration —
  // 5H, 1D, 7D, 30D — everywhere. The wire says "weekly"/"30d" on codex
  // windows and the operator rightly asked whether "weekly" and "7D"
  // were different things; they are the same 7-day rolling window, so
  // they must carry the same name.
  const WIN_DISPLAY = {
    "5h": "5H",
    daily: "1D",
    weekly: "7D",
    "30d": "30D",
    yearly: "1Y",
  };
  const winLabel = (label) => WIN_DISPLAY[label] || label;

  // A scoped window's chip label: Claude's per-model weekly caps
  // (weekly_scoped) and any provider's non-primary pools (pool_<label>:
  // agy's 3p pools, codex's per-model limits). Unknown kinds return null
  // and stay tooltip-only.
  function scopedChipLabel(x) {
    if (!x.scope) return null;
    if (x.kind === "weekly_scoped") return `${x.scope} 7D`;
    if (x.kind === "pool_unknown") return x.scope;
    if (x.kind?.startsWith("pool_"))
      return `${x.scope} ${winLabel(x.kind.slice(5))}`;
    return null;
  }

  // Scoped windows in the tooltip: on a PANE row this is the only place
  // they appear — a dated snapshot value rendered as a gauge next to live
  // ones reads as live (the v0.4.0 Fable bug: cache said 5%, truth 22%).
  function scopedTooltipLines(scoped, age) {
    return (scoped || [])
      .filter((x) => scopedChipLabel(x))
      .map(
        (x) =>
          `${scopedChipLabel(x)} ${x.pct}%${x.reset_unix ? ` · resets ${new Date(x.reset_unix * 1000).toLocaleString()}` : ""}${age ? ` (snapshot ~${age} old)` : ""}`,
      );
  }

  // Scoped gauges. Only for data whose provenance the row already wears:
  // an in-session refresh (live) or a whole-row snapshot with its age
  // caption. `stale` dims the chips (CLI-cache rows).
  function patchLiveScoped(row, scoped, stale) {
    const want = scoped.filter((x) => scopedChipLabel(x));
    const seen = new Set();
    for (const x of want) {
      const key = `m:${x.kind}:${x.scope}`;
      seen.add(key);
      let chip = row.querySelector(`[data-win="${CSS.escape(key)}"]`);
      if (!chip) {
        chip = buildChip(key, scopedChipLabel(x));
        row.append(chip);
      }
      chip.classList.toggle("stale", !!stale);
      patchQuotaChip(chip, { pct: x.pct, reset_unix: x.reset_unix });
    }
    for (const chip of [...row.querySelectorAll('[data-win^="m:"]')]) {
      if (!seen.has(chip.dataset.win)) chip.remove();
    }
  }

  let nextResetExpiry = Infinity;
  function renderQuotas(quotas) {
    nextResetExpiry = Infinity;
    quotasEl.hidden = false;
    const codexData = codexSource();
    const codexAccounts = quotas.filter((q) => q.provider === "codex").map((q) => q.account);
    const aliveProviders = new Set(providerHealth.PROVIDERS);
    for (const provider of providerHealth.PROVIDERS) {
      const header = providerHeader(provider);
      if (!header.isConnected) quotasEl.append(header);
    }
    const aliveRows = new Set();
    const history = identities.antigravityHistory(quotas);
    for (const q of quotas) {
      // One row per (provider, account) — a provider may carry several
      // accounts now (D-015), so the provider alone no longer keys a row.
      // (account, org) keys the row: one claude.ai account can hold a
      // team seat and a personal org — separate pools, separate rows.
      const cliUnattributed = q.provider === "agy" && q.origin === "cli-unattributed";
      const acctKey = cliUnattributed ? q.origin : identities.accountKey(q.account);
      aliveProviders.add(q.provider);
      aliveRows.add(`${q.provider} ${acctKey}`);
      let row = quotasEl.querySelector(
        `.q-row[data-provider="${q.provider}"][data-acct="${CSS.escape(acctKey)}"]`,
      );
      if (!row) {
        row = buildQuotaRow(q.provider);
        row.dataset.acct = acctKey;
        const section = providerHeader(q.provider);
        if (!section.isConnected) quotasEl.append(section);
        quotasEl.append(row);
      }
      // This account's slice of an in-session ⟳ (fetch_all returns one
      // entry per account); everything below prefers it over the payload.
      const liveFetch =
        q.provider === "claude" &&
        claudeFetch.state === "done" &&
        Array.isArray(claudeFetch.data)
          ? identities.claudeUsageForAccount(claudeFetch.data, q.account, q.cache_fetched_at_ms)
          : null;
      // The active codex workspace is merged into this row (its ↳ row
      // would be the same pool twice) — so the row must SAY which
      // workspace it is showing.
      const activeWs =
        q.provider === "codex"
          ? identities.activeWorkspace(codexData.rows, q.account, codexAccounts)
          : null;
      // The agy RPC read and the codex active-workspace fetch have the
      // same snapshot shape as Claude's ⟳, so one override path serves
      // all three. Codex only counts when fetched THIS session — the
      // stored copy already reached this row through the backend merge,
      // dated.
      const liveUsage =
        liveFetch?.usage ||
        (q.provider === "agy" && agyFetch.state === "done"
          ? identities.antigravityUsageForAccount(agyFetch.data, q)
          : null) ||
        (activeWs && codexData.freshKeys.has(identities.workspaceKey(activeWs)) ? wsToUsage(activeWs) : null);
      // The provider name lives in the section header now, so the row's own
      // slot carries the ACCOUNT — the thing that actually differs per row.
      row.toggleAttribute("data-agy-history", history.has(q));
      row.querySelector(".q-prov").textContent = cliUnattributed ? providerHealth.strings(healthLocale).manualCliCheck : "";
      // Whose quota this is. Without it two logins on one provider are
      // indistinguishable; the chip stays empty when no account is known.
      const acctEl = row.querySelector(".q-acct");
      acctEl.textContent = q.account?.display || "";
      // "whose quota" now includes WHICH workspace of that login. Name
      // precedence matches the ↳ rows: the operator's registry mapping
      // first, then whatever the server supplied.
      const activeWsName = activeWs
        ? (state.payload?.workspace_names || {})[activeWs.account_id] ||
          activeWs.name
        : null;
      acctEl.hidden = !acctEl.textContent;
      const annotation = identities.seatAnnotationForAccount(state.payload?.configured_connections, q.provider, q.account)
        || (activeWs && identities.seatAnnotationForAccount(state.payload?.configured_connections, q.provider, activeWs));
      const nativeSeatType = q.provider === "claude" ? q.account?.seat_type : null;
      const seat = providerHealth.claudeSeatView(nativeSeatType, healthLocale)
        || providerHealth.seatAnnotationView(annotation, healthLocale);
      const scopeEl = row.querySelector(".q-scope");
      const matchedProfiles = identities.connectionsForAccount(state.payload?.configured_connections, q.provider, q.account);
      loginRows.set(row, matchedProfiles);
      const type = q.provider === "codex" ? activeWs?.plan_type || q.account?.org_type : q.account?.org_type;
      const kind = identities.accountScope(q.provider, type) || matchedProfiles[0]?.scope || (seat ? "team" : "");
      scopeEl.textContent = identities.organizationLabel(q.provider, q.account, activeWsName || seat?.workspaceName, healthLocale, kind);
      identifyRow(row, q.provider, q.account?.email || activeWs?.email, kind);
      scopeEl.hidden = !scopeEl.textContent;
      const seatEl = row.querySelector(".q-seat-annotation");
      seatEl.textContent = seat?.label || "";
      seatEl.title = seat?.detail || "";
      seatEl.hidden = !seat;

      // Plan / seat, inline rather than tooltip-only: "whose quota and on
      // what plan" is the question the strip exists to answer, and hover
      // does not work on a keep-below widget you are not pointing at.
      const planEl = row.querySelector(".q-plan");
      const bits = [];
      const activeWsPlan = activeWs
        ? (state.payload?.workspace_plans || {})[activeWs.account_id]
        : null;
      const planOverride = [q.account?.plan, activeWsPlan].find(
        (value) => typeof value === "string" && value.trim(),
      );
      const codexPlan =
        q.provider === "codex"
          ? codexPlanDisplay(planOverride, activeWs?.plan_type)
          : null;
      const displayPlan = q.provider === "claude"
        ? claudePlanDisplay(q.account?.plan, q.account?.org_type, q.account?.tiers)
        : q.provider === "agy" ? antigravityPlanDisplay(q.account?.plan, q, liveUsage)
          : codexPlan || q.account?.plan;
      if (displayPlan) {
        // An explicit plan string is already complete. Appending the derived
        // tier here is what produced "team (max_5x) (max_5x)".
        bits.push(displayPlan);
      } else if (!["claude", "agy"].includes(q.provider)) {
        if (q.account?.org_type) bits.push(shortPlan(q.account.org_type));
        for (const t of q.account?.tiers || []) {
          if (t.kind === "user") bits.push(`(${shortTier(t.tier)})`);
        }
      }

      planEl.textContent = bits.join(" ");
      planEl.hidden = bits.length === 0;
      const priceDetail = patchPlanInfo(row.querySelector(".q-price"), {
        provider: q.provider,
        planType: q.provider === "codex" ? type : null,
        seatAnnotation: annotation,
        seatType: nativeSeatType,
        orgType: q.account?.org_type,
        tiers: q.account?.tiers,
        planName: q.provider === "agy" ? antigravityPlanDisplay(null, q, liveUsage)
          : claudePlanDisplay(null, q.account?.org_type, q.account?.tiers),
      }, activeWs || q.account);

      // Reset credits are a remaining count, separate from money and the
      // quota-window countdown. Display only; no consumption action exists.
      const resetCredits = providerHealth.resetCreditsView(q, liveUsage, healthLocale, state.payload?.claude_reset_observations);
      patchResetCredits(row, resetCredits);
      if (resetCredits.nextExpiry) nextResetExpiry = Math.min(nextResetExpiry, resetCredits.nextExpiry);

      // Usage credits beyond the plan ("extra usage") — the last thing the
      // provider's own usage page shows that the windows do not. A live ⟳
      // result outranks the payload's snapshot copy. Hidden entirely for
      // plans that never enabled it, so it does not tax every account line.
      let extra = q.extra;
      if (liveUsage?.extra) {
        extra = liveUsage.extra;
      }
      const extraEl = row.querySelector(".q-extra");
      const showExtra = !!extra && (extra.enabled || extra.used_minor > 0);
      extraEl.hidden = !showExtra;
      if (showExtra) {
        let txt = `extra ${fmtMinor(extra.used_minor, extra.exponent, extra.currency)}`;
        if (extra.limit_minor != null)
          txt += `/${fmtMinor(extra.limit_minor, extra.exponent, extra.currency)}`;
        extraEl.textContent = txt;
        extraEl.dataset.sev = extra.limit_reached
          ? "crit"
          : extra.percent != null
            ? sev(extra.percent)
            : "good";
      }

      // A cache-sourced row is NOT a live reading. Mark it on the row and
      // say how old it is, so a stale number can never pass for current.
      row.dataset.origin = q.origin || "pane";
      if (q.cache_fetched_at_ms) {
        const ageMin = Math.round((Date.now() - q.cache_fetched_at_ms) / 60000);
        row.dataset.cacheAge =
          ageMin < 90 ? `${ageMin}m` : `${Math.round(ageMin / 60)}h`;
      } else {
        delete row.dataset.cacheAge;
      }
      // Only a snapshot-ORIGIN row wears the age badge. On a live row the
      // snapshot merely contributes per-model windows, so badging it
      // would wrongly imply the visible gauges are stale. "cache" is the
      // CLI's own on-disk copy; "fetched" is qhud's last explicit ⟳.
      const ageEl = row.querySelector(".q-age");
      const fetchedRow = cliUnattributed || q.origin === "fetched" || q.origin === "saved-account";
      const snapshotRow = fetchedRow || q.origin === "cache";
      const showAge = snapshotRow && row.dataset.cacheAge;
      ageEl.textContent = !showAge
        ? ""
        : fetchedRow
          ? `⟳ ${row.dataset.cacheAge} ago`
          : `~${row.dataset.cacheAge} old`;
      ageEl.hidden = !showAge;
      // A provider-wide success might belong to another account. Use the
      // matched response or this row's own saved provider reading only.
      const activeAt = (activeWs && (activeWs.fetched_at_ms || codexData.at))
        || liveUsage?.fetched_at_ms
        || (fetchedRow && q.cache_fetched_at_ms);
      ageEl.removeAttribute("title");
      delete row.dataset.confirmedAt;
      if (activeAt && (liveUsage || snapshotRow)) {
        row.dataset.confirmedAt = String(activeAt);
        ageEl.hidden = false;
        ageEl.textContent = readingTime(activeAt);
        ageEl.title = `${providerHealth.strings(healthLocale).lastSuccess} · ${new Date(activeAt).toLocaleString(healthLocale)}`;
      }

      const lines = [];
      if (ageEl.title) lines.push(ageEl.title);
      if (seat) lines.push(seat.detail);
      lines.push(priceDetail);
      if (["codex", "claude"].includes(q.provider) || resetCredits.count != null) lines.push(resetCredits.detail);
      for (const profile of matchedProfiles) {
        lines.push(providerHealth.configuredConnectionDetail(profile, healthLocale));
      }
      if (q.origin === "cache") {
        lines.push(
          `from the provider's on-disk snapshot, ${row.dataset.cacheAge} old`,
        );
      } else if (cliUnattributed) {
        lines.push(providerHealth.strings(healthLocale).manualCliCheck);
      } else if (fetchedRow) {
        lines.push(
          `from qhud's last ⟳, ${row.dataset.cacheAge} ago`,
        );
        if (q.origin === "saved-account") lines.push(providerHealth.strings(healthLocale).savedAccount);
      } else if (q.cache_fetched_at_ms) {
        lines.push(
          `per-model windows from snapshot, ${row.dataset.cacheAge} old`,
        );
      }
      lines.push(...scopedTooltipLines(q.scoped, row.dataset.cacheAge));
      if (showExtra) {
        lines.push(
          `extra usage: ${fmtMinor(extra.used_minor, extra.exponent, extra.currency)} used` +
            (extra.limit_minor != null
              ? ` of ${fmtMinor(extra.limit_minor, extra.exponent, extra.currency)}`
              : "") +
            (extra.percent != null ? ` (${extra.percent}%)` : "") +
            (extra.limit_reached ? " — spend limit reached" : ""),
        );
      }
      if (q.account) {
        const a = q.account;
        lines.push(
          `account: ${a.display || "unknown"}` +
            (a.email && a.email !== a.display ? ` <${a.email}>` : ""),
        );
        if (a.org)
          lines.push(`org: ${a.org}${a.org_type ? ` (${a.org_type})` : ""}`);
        else if (a.org_type) lines.push(`org type (wire): ${a.org_type}`);
        const organizationPlan = q.provider === "claude" && claudeOrganizationPlanLabel(a.org_type);
        if (organizationPlan) lines.push(`${providerHealth.strings(healthLocale).organizationPlan}: ${organizationPlan}`);
        // A team seat carries an org pool AND the member's own seat, each
        // with its own tier — collapsing them would hide a pool.
        for (const t of a.tiers || []) lines.push(`${t.kind} tier: ${t.tier}`);
      }
      if (activeWs) {
        lines.push(
          `workspace: ${activeWsName || activeWs.account_id.slice(0, 8)} (active login)`,
        );
        if (activeWs.plan_type)
          lines.push(`plan_type (wire): ${activeWs.plan_type}`);
        if (activeWs.credits_balance)
          lines.push(`credits ${activeWs.credits_balance}`);
      }
      if (q.from_label) {
        lines.push(
          `freshest reading: ${q.from_label}` +
            (q.session ? ` @${q.session}` : ""),
        );
      }
      row.title = lines.join("\n");
      // The same facts, inline: rows expand on selection because hover
      // tooltips barely exist for a keep-below widget.
      const detailEl = row.querySelector(".q-detail");
      if (detailEl) detailEl.textContent = lines.join("\n");
      // A live refresh outranks both the statusline and the cache: it is the
      // newest reading and the only one carrying per-model windows.
      let h5 = q.h5;
      let d7 = q.d7;
      let scoped = [];
      if (liveUsage) {
        // This is a complete, identity-matched response. A removed window
        // (for example Ultra's absent 5H cap) must not revive a cached gauge.
        h5 = liveUsage.five_hour ? { ...liveUsage.five_hour, source: "live" } : null;
        d7 = liveUsage.seven_day ? { ...liveUsage.seven_day, source: "live" } : null;
        scoped = liveUsage.scoped || [];
      } else if (snapshotRow) {
        // The whole row is snapshot data wearing its age caption, so its
        // scoped windows may render as gauges too. On a PANE row they
        // stay tooltip-only: a day-old per-model value next to live
        // gauges reads as live (the v0.4.0 Fable bug).
        scoped = q.scoped || [];
      }
      patchQuotaChip(row.querySelector('[data-win="5h"]'), h5);
      patchQuotaChip(row.querySelector('[data-win="7d"]'), d7);
      patchLiveScoped(row, scoped, !liveUsage && q.origin === "cache");
      // A signed-in account with no numbers at all (an extra account never
      // ⟳'d, no cache): say what to do instead of rendering a bare name.
      const freeWithoutUsage = q.provider === "claude" && ["claude_free", "free"].includes(q.account?.org_type) &&
        !providerHealth.hasQuota({ h5, d7, scoped });
      if (freeWithoutUsage || (q.provider === "claude" && !h5 && !d7 && !scoped.length && !showAge)) {
        ageEl.hidden = false;
        ageEl.textContent = freeWithoutUsage ? providerHealth.strings(healthLocale).usageUnavailable : "no data — ⟳";
      }
      const rowFetch =
        q.provider === "claude"
          ? claudeFetch
          : q.provider === "agy"
            ? agyFetch
            : null;
      if (rowFetch) {
        const b = row.querySelector(".q-refresh");
        if (b) {
          b.textContent = rowFetch.state === "loading" ? "…" : "⟳";
          b.classList.toggle("err", rowFetch.state === "error");
          if (rowFetch.error) b.title = rowFetch.error;
        }
      }
    }
    for (const row of quotasEl.querySelectorAll(".q-row[data-acct]")) {
      if (!aliveRows.has(`${row.dataset.provider} ${row.dataset.acct}`)) row.remove();
    }
    for (const header of quotasEl.querySelectorAll(".q-sect")) {
      if (!aliveProviders.has(header.dataset.sect)) header.remove();
    }
  }

  // ---- top-level render -------------------------------------------

  function render() {
    const p = state.payload;
    if (!p) return;
    document.getElementById("root").classList.toggle("usage-only", p.panes.length === 0);

    window.QhudSystemMetrics?.update(p.system);

    // summary line
    summaryEl.innerHTML = "";
    summaryEl.append(`${p.summary.panes} panes · `);
    const conf = el(
      "span",
      p.summary.conflicts ? "s-conf" : null,
      `${p.summary.conflicts} conflict`,
    );
    summaryEl.append(conf);

    srcBadge.hidden = p.source !== "demo";

    patchRefreshAll();
    try {
      renderQuotas(identities.withAntigravityCliReading(p.quotas || [], agyFetch.state === "done" ? agyFetch.data : null));
      // After the provider rows: workspace rows anchor to the codex row,
      // and before any in-session fetch they come from the payload's
      // stored copy.
      renderCodexExtra();
      renderPlaceholders(p.account_placeholders || []);
      renderConfiguredConnections(p.configured_connections || []);
      renderLoginActions();
      renderProviderHealth();
      organizeAccountRows();
      // Positive confirmation that the strip painted. Absence of a JS error
      // is NOT proof the strip rendered — the pixels are unverifiable from
      // outside the webview (scrot cannot capture XWayland-composited
      // windows, D-010), so emit what was actually built.
      if (!window.__qhudStripLogged) {
        window.__qhudStripLogged = true;
        window.__TAURI__?.core?.invoke("ui_event", {
          event: {
            kind: "strip_rendered",
            sections: quotasEl.querySelectorAll(".q-sect").length,
            rows: quotasEl.querySelectorAll(".q-row").length,
            gauges: quotasEl.querySelectorAll(".q-chip").length,
            per_model: quotasEl.querySelectorAll('[data-win^="m:"]').length,
            more: Boolean(quotasEl.querySelector(".q-more")),
          },
        });
        logLabels("initial");
      }
    } catch (err) {
      reportJsError("renderQuotas", err);
    }

    // tiles (keyed patch, order = payload order)
    const alive = new Set();
    let prev = null;
    for (const pane of p.panes) {
      alive.add(pane.pane_id);
      let tile = state.nodes.get(pane.pane_id);
      if (!tile) {
        tile = buildTile(pane);
        state.nodes.set(pane.pane_id, tile);
      }
      patchTile(tile, pane);
      // keep DOM order in sync without re-appending settled nodes
      if (
        prev
          ? tile.previousElementSibling !== prev
          : tilesEl.firstElementChild !== tile
      ) {
        prev ? prev.after(tile) : tilesEl.prepend(tile);
      }
      prev = tile;
    }
    for (const [id, node] of state.nodes) {
      if (!alive.has(id)) {
        node.remove();
        state.nodes.delete(id);
      }
    }

    if (p.panes.length === 0) {
      tilesEl.classList.add("no-panes");
      if (!tilesEl.querySelector(".empty")) {
        const empty = el("div", "empty");
        empty.textContent =
          providerHealth.strings(healthLocale).terminalEmpty;
        tilesEl.append(empty);
      }
    } else {
      tilesEl.classList.remove("no-panes");
      const empty = tilesEl.querySelector(".empty");
      if (empty) empty.remove();
    }

    const src = p.backend ? `${p.source}·${p.backend}` : p.source;
    metaEl.textContent = `${src} · poll ${p.poll_secs}s · updated ${clock(p.generated_at_ms)}`;
  }

  // 1s ticker: countdowns and elapsed badges advance between polls.
  setInterval(() => {
    if (!state.payload) return;
    if (Date.now() >= nextResetExpiry) render();
    // Stale watchdog (cross-validation CV-2): if the backend stops
    // emitting, say so instead of freezing plausible-looking numbers.
    const stalled = state.receivedAt > 0 && Date.now() - state.receivedAt > 8000;
    metaEl.classList.toggle("stale", stalled);
    window.QhudSystemMetrics?.setStale(stalled);
    for (const reset of tilesEl.querySelectorAll(".g-reset[data-reset-unix]")) {
      const b = reset.querySelector("b");
      if (b) b.textContent = fmtReset(Number(reset.dataset.resetUnix));
    }
    for (const reset of quotasEl.querySelectorAll(
      ".q-reset[data-reset-unix]",
    )) {
      reset.textContent = fmtReset(Number(reset.dataset.resetUnix));
    }
    for (const sp of tilesEl.querySelectorAll(".elapsed[data-base-secs]")) {
      sp.textContent = fmtElapsed(Number(sp.dataset.baseSecs));
    }
  }, 1000);

  // ---- wiring ------------------------------------------------------

  // Frontend exceptions used to be invisible from outside the webview, so a
  // render-time throw looked identical to "the payload is fine" — that is how
  // a broken quota strip shipped once. Route them to stderr via ui_event.
  // Function declaration, not a const: it is referenced from render(),
  // which is defined earlier in the file.
  // Report the rendered shape without copying account names, emails, plans, or
  // workspace identifiers into stderr. Fired again after the Codex fetch,
  // because workspace rows are appended later than initial render.
  function logLabels(tag) {
    try {
      const rows = [...quotasEl.querySelectorAll(".q-row")];
      const phases = {
        initial: "initial",
        "after-claude-refresh": "claude_refresh",
        "stored-codex-rows": "codex_stored",
        "after-codex-fetch": "codex_fetch",
      };
      window.__TAURI__?.core?.invoke("ui_event", {
        event: {
          kind: "labels_rendered",
          phase: phases[tag] || "initial",
          rows: rows.length,
          secondary_labels: rows.filter((r) => r.querySelector(".q-acct"))
            .length,
          plans: rows.filter((r) => r.querySelector(".q-plan")).length,
          gauges: rows.reduce(
            (count, row) => count + row.querySelectorAll(".q-label").length,
            0,
          ),
        },
      });
    } catch {}
  }

  function reportJsError(what) {
    const contexts = {
      renderQuotas: "render_quotas",
      onerror: "window",
      rejection: "rejection",
      app_info: "app_info",
      open_about_link: "open_about_link",
      manual_drag: "manual_drag",
    };
    const context = contexts[what] || "window";
    try {
      window.__TAURI__?.core?.invoke("ui_event", {
        event: { kind: "frontend_error", context },
      });
    } catch {}
    try {
      console.error(`qhud frontend error (${context})`);
    } catch {}
  }
  window.addEventListener("error", (e) =>
    reportJsError("onerror", e.error || e.message),
  );
  window.addEventListener("unhandledrejection", (e) =>
    reportJsError("rejection", e.reason),
  );

  document.addEventListener("contextmenu", (e) => e.preventDefault());

  const tauri = window.__TAURI__;

  const aboutTrigger = document.getElementById("aboutTrigger");
  const aboutDialog = document.getElementById("aboutDialog");
  const aboutVersion = document.getElementById("aboutVersion");
  const aboutError = document.getElementById("aboutError");
  let appInfoLoaded = false;
  aboutTrigger.addEventListener("click", async () => {
    aboutError.hidden = true;
    if (!aboutDialog.open) aboutDialog.showModal();
    if (appInfoLoaded) return;
    if (!tauri) {
      aboutVersion.textContent = "Browser preview · version unavailable";
      appInfoLoaded = true;
      return;
    }
    aboutVersion.textContent = "Loading version…";
    try {
      const info = await tauri.core.invoke("app_info");
      aboutVersion.textContent = info.version ? `v${info.version}` : "Version unavailable";
      if (info.author) document.getElementById("aboutAuthor").textContent = info.author;
      appInfoLoaded = !!info.version;
    } catch (error) {
      aboutVersion.textContent = "Version unavailable";
      reportJsError("app_info", error);
    }
  });
  document.getElementById("aboutClose").addEventListener("click", () => aboutDialog.close());
  aboutDialog.addEventListener("close", () => aboutTrigger.focus({ preventScroll: true }));
  aboutDialog.addEventListener("click", (event) => {
    if (event.target !== aboutDialog) return;
    const bounds = aboutDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) aboutDialog.close();
  });
  for (const link of aboutDialog.querySelectorAll("[data-about-link]")) {
    link.addEventListener("click", async (event) => {
      if (!tauri) return;
      event.preventDefault();
      aboutError.hidden = true;
      try {
        await tauri.core.invoke("open_about_link", { target: link.dataset.aboutLink });
      } catch (error) {
        aboutError.textContent = "Could not open the browser. Please try again.";
        aboutError.hidden = false;
        reportJsError("open_about_link", error);
      }
    });
  }

  if (tauri) {
    const win = tauri.window.getCurrentWindow();
    const PhysicalPos =
      (tauri.dpi && tauri.dpi.PhysicalPosition) ||
      tauri.window.PhysicalPosition;
    const PhysicalSize =
      (tauri.dpi && tauri.dpi.PhysicalSize) || tauri.window.PhysicalSize;

    // Stderr breadcrumbs (permanent, invisible): interaction events go
    // to the Rust side so real-input behavior is verifiable from logs.
    const crumb = (event) => {
      try {
        tauri.core.invoke("ui_event", { event }).catch(() => {});
      } catch {}
    };
    window.__qhudBeacon = crumb;

    // Every real pointerdown, logged at the CAPTURE phase before any
    // handler can swallow it. This exists because "clicks do nothing"
    // has now been reported against a widget that passed every
    // compositor-path input test by the time it was investigated
    // (2026-08-12): the one measurement missing was where the operator's
    // actual click landed while it was broken. With this line, the next
    // report is diagnosable from stderr alone — a pointer line with a target
    // proves delivery and names what was hit; its absence proves the
    // event never reached the webview at all.
    document.addEventListener(
      "pointerdown",
      (e) => {
        const t = e.target;
        const tile = t.closest?.(".tile");
        const row = t.closest?.(".q-row");
        const btn = t.closest?.("button");
        const target = btn
          ? "button"
          : tile
            ? "tile"
            : row
              ? row.dataset.provider
                ? "provider_row"
                : row.dataset.wsid
                  ? "codex_workspace"
                  : "saved_account"
              : "other";
        crumb({
          kind: "pointer",
          x: Math.round(e.clientX),
          y: Math.round(e.clientY),
          button: e.button,
          target,
        });
      },
      true,
    );

    // NOTE on freeze detection: a JS rAF-based watchdog lived here for
    // half a day and was removed — during a real presentation freeze
    // rAF kept firing (software rendering decouples it from the
    // screen), so it never saw what the operator saw. The watchdog
    // that actually measures the symptom (pixels) lives in the Rust
    // poll loop: frame_guard.rs.

    // Font size: Ctrl+wheel over the widget zooms the whole page,
    // persisted across restarts. Range 70–160%.
    const webview =
      tauri.webview && tauri.webview.getCurrentWebview
        ? tauri.webview.getCurrentWebview()
        : null;
    let zoom = parseFloat(store.get("qhud.zoom")) || 1;
    const applyZoom = (z) => {
      zoom = Math.min(1.6, Math.max(0.7, Math.round(z * 10) / 10));
      if (webview) webview.setZoom(zoom).catch(() => {});
      store.set("qhud.zoom", String(zoom));
      crumb({ kind: "zoom", percent: Math.round(zoom * 100) });
    };
    if (webview && zoom !== 1) applyZoom(zoom);
    window.addEventListener(
      "wheel",
      (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        applyZoom(zoom + (e.deltaY < 0 ? 0.1 : -0.1));
      },
      { passive: false },
    );

    // Layer peek indicator (tray "Pin above windows" / SIGUSR1).
    tauri.event.listen("qhud://layer", ({ payload }) => {
      metaEl.classList.toggle("pinned", !!payload);
    });

    tauri.event.listen("qhud://report", ({ payload }) => {
      state.payload = payload;
      state.receivedAt = Date.now();
      window.QhudSystemMetrics?.setStale(false);
      render();
      tickAutoRefresh();
    });

    // Manual move/resize: compositor-side interactive move/resize
    // (startDragging / drag regions / tao edge grabs) is unreliable
    // for a keep-below XWayland window on GNOME, and WebKitGTK's
    // event.screenX/Y goes stale while the window itself moves. So
    // geometry is driven by an rAF loop over Tauri's *global*
    // cursorPosition(), which is immune to both problems: pointer
    // events only arm/disarm the loop.
    const cursorPosition = tauri.window.cursorPosition;
    const manual = { mode: null, grabX: 0, grabY: 0, baseW: 0, baseH: 0 };

    async function beginManual(mode, e) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      // Deliberately no outerPosition()/outerSize(): tao mis-reports
      // both by a phantom frame height (~top-bar sized) for this
      // undecorated X11 window. The DOM already knows the truth:
      // clientX/Y is the pointer's offset inside the window, and
      // innerWidth/Height is the real window size (frameless ⇒
      // client area == window).
      const scale = window.devicePixelRatio || 1;
      if (mode === "move") {
        manual.grabX = Math.round(e.clientX * scale);
        manual.grabY = Math.round(e.clientY * scale);
      } else {
        const cur = await cursorPosition();
        manual.grabX = cur.x;
        manual.grabY = cur.y;
        manual.baseW = Math.round(window.innerWidth * scale);
        manual.baseH = Math.round(window.innerHeight * scale);
      }
      manual.mode = mode;
      requestAnimationFrame(step);
    }

    async function step() {
      if (!manual.mode) return;
      try {
        const cur = await cursorPosition();
        if (manual.mode === "move") {
          await win.setPosition(
            new PhysicalPos(
              Math.round(cur.x - manual.grabX),
              Math.round(cur.y - manual.grabY),
            ),
          );
        } else if (manual.mode === "resize") {
          await win.setSize(
            new PhysicalSize(
              Math.max(320, Math.round(manual.baseW + cur.x - manual.grabX)),
              Math.max(200, Math.round(manual.baseH + cur.y - manual.grabY)),
            ),
          );
        }
      } catch (err) {
        manual.mode = null;
        reportJsError("manual_drag", err);
      }
      if (manual.mode) requestAnimationFrame(step);
    }

    const endManual = () => {
      manual.mode = null;
    };
    document.addEventListener("pointerup", endManual);
    document.addEventListener("pointercancel", endManual);
    window.addEventListener("blur", endManual);

    for (const bar of document.querySelectorAll(".topbar, .foot")) {
      bar.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".grip, button")) return;
        e.preventDefault();
        beginManual("move", e);
      });
    }
    grip.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      beginManual("resize", e);
    });
  } else {
    // Browser preview (no Tauri runtime): render a static sample so
    // ui/index.html can be opened directly during development.
    grip.style.display = "none";
    const now = Math.floor(Date.now() / 1000);
    state.payload = window.__QHUD_PREVIEW_REPORT__ || {
      schema: 1,
      source: "demo",
      generated_at_ms: Date.now(),
      poll_secs: 2,
      system: window.QhudSystemMetrics?.demoSnapshot(),
      quotas: [
        {
          provider: "agy",
          from_label: "agy:1:research",
          session: "demo",
          h5: {
            pct: 8,
            source: "providerofficial",
            reset_unix: now + 13200,
            of_tokens: null,
          },
          d7: {
            pct: 3,
            source: "providerofficial",
            reset_unix: now + 518400,
            of_tokens: null,
          },
        },
        {
          provider: "claude",
          from_label: "claude:1:main",
          session: "demo",
          h5: {
            pct: 88,
            source: "providerofficial",
            reset_unix: now + 2820,
            of_tokens: null,
          },
          d7: {
            pct: 31,
            source: "providerofficial",
            reset_unix: now + 363600,
            of_tokens: null,
          },
        },
        {
          provider: "codex",
          from_label: "codex:1:review",
          session: "demo",
          h5: {
            pct: 61,
            source: "providerofficial",
            reset_unix: now + 3900,
            of_tokens: null,
          },
          d7: {
            pct: 44,
            source: "providerofficial",
            reset_unix: now + 432000,
            of_tokens: null,
          },
        },
      ],
      summary: { panes: 3, conflicts: 1, max_5h_pct: 88 },
      panes: [
        {
          pane_id: "%25",
          session: "demo",
          label: "claude:1:main",
          provider: "claude",
          status: "active",
          status_label: "active",
          elapsed_secs: null,
          cli_version: "2.1.4",
          update_hint: null,
          model: "opus-4.8",
          effort: "max",
          branch: "main",
          cwd: "~/qhud",
          mem: "48 KB",
          cost_usd: null,
          flags: ["⏵⏵ bypass on"],
          gauges: {
            ctx: {
              pct: 64,
              source: "providerofficial",
              reset_unix: null,
              of_tokens: 1000000,
            },
            h5: {
              pct: 88,
              source: "providerofficial",
              reset_unix: now + 47 * 60,
              of_tokens: null,
            },
            d7: {
              pct: 31,
              source: "providerofficial",
              reset_unix: now + 363600,
              of_tokens: null,
            },
          },
          conflicts: [
            {
              reason: "same-file edits",
              severity: "warning",
              paths: ["src/ui/panels/mod.rs"],
              peers: ["codex:1:review"],
            },
          ],
        },
        {
          pane_id: "%27",
          session: "demo",
          label: "codex:1:review",
          provider: "codex",
          status: "stale",
          status_label: "idle stale",
          elapsed_secs: 42,
          cli_version: "0.142",
          update_hint: "0.143",
          model: null,
          effort: null,
          branch: null,
          cwd: "~/qhud",
          mem: null,
          cost_usd: null,
          flags: [],
          gauges: {
            ctx: {
              pct: 36,
              source: "providerofficial",
              reset_unix: null,
              of_tokens: 258000,
            },
            h5: {
              pct: 61,
              source: "providerofficial",
              reset_unix: now + 3900,
              of_tokens: null,
            },
            d7: {
              pct: 44,
              source: "providerofficial",
              reset_unix: now + 432000,
              of_tokens: null,
            },
          },
          conflicts: [],
        },
        {
          pane_id: "%28",
          session: "demo",
          label: "agy:1:research",
          provider: "agy",
          status: "stale",
          status_label: "idle stale",
          elapsed_secs: 35,
          cli_version: "1.0.14",
          update_hint: null,
          model: null,
          effort: null,
          branch: null,
          cwd: "~/research",
          mem: null,
          cost_usd: null,
          flags: [],
          gauges: {
            ctx: {
              pct: 41,
              source: "providerofficial",
              reset_unix: null,
              of_tokens: 1050000,
            },
            h5: {
              pct: 8,
              source: "providerofficial",
              reset_unix: now + 13200,
              of_tokens: null,
            },
            d7: {
              pct: 3,
              source: "providerofficial",
              reset_unix: now + 518400,
              of_tokens: null,
            },
          },
          conflicts: [],
        },
      ],
    };
    state.receivedAt = Date.now();
    render();
    // Browser-only fixture injection keeps visual/interaction tests isolated
    // from local accounts and credentials. Never exposed inside Tauri.
    window.QhudPreview = {
      setReport(payload) {
        state.payload = payload;
        state.receivedAt = Date.now();
        window.QhudSystemMetrics?.setStale(false);
        render();
      },
    };
    // Keep the preview "fresh" so the stale watchdog doesn't flag a
    // static page (screenshots and browser dev both use this path).
    setInterval(() => {
      state.payload.generated_at_ms = Date.now();
      state.receivedAt = Date.now();
      render();
    }, 2000);
  }
})();
