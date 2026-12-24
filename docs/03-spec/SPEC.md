<!-- qhud:languages -->
<p align="center">
  <a href="../i18n/ko/docs/03-spec/SPEC.md">한국어</a> · <strong>English</strong> · <a href="../i18n/zh-CN/docs/03-spec/SPEC.md">简体中文</a>
</p>
<!-- /qhud:languages -->

# SPEC — qhud

> Status: living (updated through v0.8.7) · Date: 2026-12-25 · Owner:
> chquandogong
> What qhud must do. ARCHITECTURE says how it is built, DECISION_LOG says why.
> Existing requirement numbers remain stable; later releases append new rows.

## Product statement

One question, answered without switching to anything: **how much room is left
on each AI CLI account, and when does it reset?** Everything else the widget
shows is in service of that. Where a terminal multiplexer is available, the
per-pane view is a second, narrower answer: what each running session is doing
right now.

That ordering matters and it changed. v0.1 was a pane monitor that also showed
quota; from v0.5.0 the operator's stated purpose is every account and
workspace at a glance so they never open a provider's web page again, and
v0.6.0's flagship platform observes no panes at all.

## Provider vocabulary

Three names exist for some providers and the code is the authority. This table
is the mapping every other document should follow.

| Payload value | Section header | Prose name  | Notes                                                                                                                                               |
| ------------- | -------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claude`      | CLAUDE         | Claude Code |                                                                                                                                                     |
| `codex`       | CODEX          | Codex       | One login may own several workspaces                                                                                                                |
| `agy`         | AGY            | Antigravity |                                                                                                                                                     |
| `gemini`      | GEMINI         | Gemini      | A sibling provider string **and** a pool name inside an agy reading — `gemini-*` buckets take agy's primary gauges, other pools become scoped chips |

## Functional requirements

Codex Business now shows one row for a connected team workspace. Personal Free usage stays separate.

### The widget as an object on the desktop

| ID    | Requirement                                                                                                                             | Status                                                      |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| FR-1  | Frameless, transparent, rounded window on the desktop layer: below all windows, sticky on all workspaces, absent from taskbar and pager | done, Linux — verified via `_NET_WM_STATE` 2026-09-07       |
| FR-2  | Drag-move by the top and footer bars, anywhere across monitors                                                                          | done (self-driven, D-008)                                   |
| FR-3  | Resize via the ◢ grip; content reflows                                                                                                  | done (self-driven, D-008)                                   |
| FR-4  | Position and size persist across restarts                                                                                               | done (window-state plugin, checkpointed every ~30 s)        |
| FR-10 | Tray: Show/Hide, Pin above windows, Reset position, Quit; the widget survives without a tray                                            | done (best-effort)                                          |
| FR-11 | Ctrl+wheel zooms 70–160%, persisted                                                                                                     | done (D-012)                                                |
| FR-12 | Layer peek via tray check and `qhud --peek`; duplicate launches are absorbed                                                            | done (D-012)                                                |
| FR-26 | The widget detects its own frozen presentation and heals it without operator action: sample its own pixels, hide-and-show, then re-exec | done (v0.5.1, D-017) — Linux only                           |
| FR-29 | A native Windows x64 widget renders the same account usage through WebView2, with Windows paths and hidden helper processes             | done (v0.6.0, D-020) — pane observation explicitly excluded |

### What it renders

| ID    | Requirement                                                                                                                                                                      | Status                                          |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| FR-5  | Poll the qmonster pipeline every 2 s; render pane tiles with a status pill and context gauge, and an account-scoped quota strip per provider                                     | done (D-011)                                    |
| FR-6  | Click a tile to expand config chips and any conflict banner; click again to compact; selection persists                                                                          | done                                            |
| FR-7  | Severity bands on gauges: under 60 good, 60–74 concern, 75–84 warn, 85 and over critical                                                                                         | done                                            |
| FR-8  | Reset countdowns and idle-elapsed badges tick locally between polls                                                                                                              | done                                            |
| FR-14 | Provider-grouped strip: provider as the section header, account and plan on the identity line, one gauge line per window                                                         | done (v0.4.0)                                   |
| FR-25 | Strip rows are selectable and expand their detail inline; selecting a row is never a network action                                                                              | done (v0.5.1)                                   |
| FR-31 | The usage strip scrolls when rows exceed the window; long model labels wrap rather than truncate; the exact reset date and time are available on a gauge and in the expanded row | done (v0.6.0)                                   |
| FR-9  | With no multiplexer, render real local account rows and dated quota with zero panes; example data requires `--demo` and shows a DEMO badge; re-probe live every 10 s             | done (v0.6.0 replaced the demo fallback, D-005) |
| FR-30 | A mux-less start never invents usage: missing readings stay missing, and an account with no saved reading still renders so its refresh control is reachable                      | done (v0.6.0)                                   |
| FR-36 | A compact system strip shows CPU, memory, supported GPU, disk and network history; selecting a metric exposes current detail and keyboard activation works                      | done (v0.7.0)                                   |
| FR-37 | Sample local system counters every 2 s and retain at most 30 points (~60 s); pause while hidden/minimized and reset rate baselines after resume or a long gap                    | done (v0.7.0)                                   |
| FR-38 | Unsupported, warming-up or failed counters remain absent/gapped rather than becoming zero; a valid idle reading remains zero                                                     | done (v0.7.0; Intel Linux GPU added v0.7.1)     |
| FR-39 | Selecting the qhud name opens an accessible About dialog whose version comes from the build and whose external links are restricted to the declared homepage and repository      | done (v0.7.0)                                   |
| FR-40 | Codex plan badges map reviewed wire values `prolite`, `pro`, and `promax` to Pro 100, Pro 200, and Pro 500; account/workspace overrides win and unknown values remain detail-only | done                                            |

### Whose numbers these are

| ID    | Requirement                                                                                                                                                                                                           | Status                                                                          |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| FR-13 | Every quota row identifies its account using available email or ID, organization and plan. Claude checks the profile against the CLI login. Native Antigravity verifies the account reported by its daemon.                                                                         | done (D-013)                                                                    |
| FR-15 | Ever-connected accounts with no live credential render as dated placeholders collapsed behind one line, dismissable; a live credential is never hidden                                                                | done (D-013)                                                                    |
| FR-22 | Several Claude accounts render at once via registry config directories, one row per account with its own snapshot and refresh; partial fetch failure stays partial                                                    | done (D-015)                                                                    |
| FR-27 | A row's identity is (account, organization): one login holding a team seat and a personal organization is two rows with separate pools, and a refresh result is matched to its row by config directory and account id | done (v0.5.2, D-018) — a real second-organization row is still field-unverified |
| FR-34 | A saved snapshot belongs to its verified owner. A prior login can retain a separately dated row. Newer data for a different account does not replace the current login's readings.                                       | done (v0.6.0)                                                                   |
| FR-35 | Codex labels use the operator override, then the local ID-token email or account ID. Each login’s workspace readings retain both the workspace ID and available email. | done (v0.6.2, v0.8.0) |

Known limit, carried since D-015: a pane's account is not attributable, so
pane-fed gauges always belong to the default account's row.

### Getting the numbers

| ID    | Requirement                                                                                                                                                             | Status               |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| FR-16 | Claude per-model usage refreshes through the installed `claude` CLI's `get_usage` control via the manual button, `--refresh-claude`, or opt-in five-minute checks. The CLI owns session renewal.                               | done (D-014)         |
| FR-17 | Codex checks workspace quotas on request or with five-minute automatic refresh enabled. Each response must match the requested workspace.                                                  | done (v0.4.0)        |
| FR-19 | Claude usage-credit spend renders on the account line as minor-unit money with the provider's own severity, and is hidden for plans without it                          | done (v0.5.0)        |
| FR-20 | Fetched usage results persist across restarts and render with their true origin and age; live pane data always wins                                                  | done (v0.5.0)        |
| FR-21 | One control refreshes every provider concurrently and mirrors the union of their states; per-provider controls remain; `--refresh-all` relays from a shortcut           | done (v0.5.0)        |
| FR-23 | On Windows, scheduled Antigravity checks use the running desktop app. With the app closed, an explicit refresh can read quota through the standalone CLI. Display a newer CLI reading without an email once at provider level, with earlier verified readings in collapsed history. | implemented |
| FR-24 | Codex asks `codex app-server` for each configured login first, then checks saved credentials for additional workspaces or missing results. A cross-workspace response must identify the requested workspace. | done (v0.5.0, v0.8.0, D-016) |
| FR-33 | Provider refreshes running at the same time preserve each other's saved results                                                                                         | done (v0.6.0)        |
| FR-41 | Report local readiness, usage request outcomes and known authentication expiry. A configured personal or team connection stays visible without usage until its identity matches. | done (v0.8.0) |
| FR-42 | Keep each provider reset count, including zero, with its dated account snapshot and native plan name. If a count is missing, Claude can show a dated count of unexpired offers for the same member and organization. | v0.8.0, v0.8.4 |
| FR-43 | Distinguish the organization plan, member usage grade and dated seat verification. A model guide for recognized plans discloses its review date and access conditions. | done (v0.8.0) |
| FR-44 | Group Codex and Claude profiles by email within each provider, with personal rows before teams. Show a verified Claude Free personal plan with unavailable usage when no quota is reported. | done (v0.8.1) |
| FR-45 | Show one monthly list price with $200 per unit of blue fill. Mark known billing cycles with `m` or `y`. Use the published monthly reference for an unknown cycle and a starting price for an unspecified team seat. Leave unpublished special rates unknown. Show Google AI Pro in won in the Korean UI. | added in v0.8.2, refined in v0.8.3 |
| FR-46 | On Windows, start the official sign-in for a registered email and workspace. Apply the new login only after verifying its identity, then check for fresh usage on the selected row. | v0.8.4 (D-023) |
| FR-47 | Enable scheduled usage checks separately for Codex, Claude and Antigravity on this device. Preserve each account’s last confirmed usage and timestamp after a failed or incomplete response, and let each provider renew its own login. | v0.8.5 |

### Being trustworthy about it

| ID    | Requirement                                                                                                                                                                                                              | Status                         |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| FR-18 | Render and interaction failures are visible outside the webview through fixed, redacted event categories; account labels, IDs, paths, usage values, and exception text never enter ambient logs; library errors are reduced to a fixed category allowlist; every fetch path has a command-line twin | done (v0.4.0, privacy-hardened after v0.7.1) |
| FR-28 | Integer-meaning wire numbers are read for their meaning, no single optional field can fail a whole response, and a rejected body reports a redacted error category and position without echoing provider values              | done (v0.5.3, privacy-hardened after v0.7.1) |
| FR-32 | A model-only reading survives a restart with each window's own percentage and reset; a model absent from the provider's current response is never synthesized as 0%                                                      | done (v0.6.0)                  |

## Non-functional requirements

**Observe-only.** Zero writes anywhere under qmonster's own directory, zero
notifications. The TUI owns that state and the alerting (D-004).

**Passive by default** (D-013, D-014, D-016). The 2 s
loop reads local files and the multiplexer, makes no provider API requests,
and selects local identity fields, including the Codex ID-token email for
display, without sending credentials to a provider. Its only other work is a
window-geometry checkpoint every ~30 s
and, on Linux, a pixel sample every ~28 s. Provider requests are made on manual refresh or reconnect. Each enabled provider checks signed-in accounts about every five minutes while qhud runs. Windows Antigravity checks the account its running desktop service identifies. With the desktop closed, the standalone CLI runs on explicit refresh and saves an email-unavailable reading separately. The installed Claude Code CLI owns the usage request and authentication. Codex can use its saved access token for additional workspace queries. Native Antigravity uses the registered daemon’s local CSRF token on a verified loopback connection.

**Selecting is not fetching.** Since v0.5.1 no selection, expansion or row
click performs network work. The refresh controls, relay flags and enabled per-provider schedulers share the provider request commands.

**Size.** The Linux release binary is 15.07 MiB at v0.6.0, against a 25 MB
budget (D-014). Two corrections to the record: every earlier figure was a
local build measurement, and the budget was silently exceeded at 25.13 MiB in
v0.5.3 because the release profile sat in a non-root workspace manifest where
cargo ignores it. Measure the release asset, not the local build. No Windows
figure has been recorded.

**Frontend.** Static HTML, CSS and JavaScript. No bundler, no node_modules, no
Node or npm required to build on either platform.

**Scale envelope.** One workstation. The pane view is designed for 1–12 panes
and beyond that the interaction model should change rather than be stretched.
The account view is designed for the strip to outgrow the window: v0.6.0 made
it scroll because eight accounts across three providers do not fit, and zero
panes is now a normal, supported state rather than an error.

## The payload contract

One Tauri event, `qhud://report`, emitted every 2 s. Source of truth is
`src-tauri/src/view.rs`; schema version is 1 and every addition has been
additive.

```jsonc
{
  "schema": 1,
  "source": "live",        // "live" | "local" | "demo"
  "backend": "herdr",      // "herdr" | "tmux" | null
  "generated_at_ms": 1788790282397,
  "poll_secs": 2,
  "provider_health": [],
  "configured_connections": [],

  "quotas": [{             // one row per (provider, account, organization)
    "provider": "claude",  // claude | codex | agy | gemini
    "h5": { "pct": 49, "source": "providerofficial",
            "reset_unix": 1788438599, "of_tokens": null },
    "d7": { "pct": 7, "source": "providercache",
            "reset_unix": 1788976799, "of_tokens": null },
    "from_label": "claude:1:main",   // pane whose reading won; "" if synthesized
    "session": "demo-session",
    "account": {
      "display": "member@example.test", // precomputed label → email → id
      "label": null, "email": "…", "account_id": "…",
      "org": "…", "org_type": "claude_team", "org_id": "…",
      "tiers": [{ "kind": "org", "tier": "max_5x" }],
      "plan": "team", "config_dir": null   // null ⇒ the default account
    },
    "origin": "pane",              // pane | cache | fetched
    "cache_fetched_at_ms": 1788790243688,
    "scoped": [{ "kind": "weekly_scoped", "scope": "Fable",
                 "pct": 12, "reset_unix": 1788976799 }],
    "extra": { "enabled": true, "used_minor": 4997, "currency": "USD",
               "exponent": 2, "limit_minor": null, "percent": 0,
               "severity": "normal", "limit_reached": false }
  }],

  "panes": [{
    "pane_id": "wC:p1", "label": "claude:1:main", "session": "…",
    "provider": "claude", "status": "active", "status_label": "active",
    "elapsed_secs": null, "cli_version": null, "update_hint": null,
    "model": "…", "effort": "max", "branch": null, "cwd": "~/qhud",
    "mem": "165 KB", "cost_usd": 0.0, "flags": [],
    "gauges": { "ctx": { … }, "h5": null, "d7": { … } },
    "conflicts": [{ "reason": "…", "severity": "warning",
                    "paths": ["…"], "peers": ["codex:1:review"] }]
  }],

  "summary": { "panes": 8, "conflicts": 0, "max_5h_pct": 6 },

  "account_placeholders": [{ "provider": "claude", "key": "personal-free",
                             "label": "…", "hint": "…", "plan": "free" }],
  "workspace_names":  { "<account_id>": "business" },
  "workspace_plans":  { "<account_id>": "ChatGPT Business" },
  "codex_workspaces": [{ "account_id": "…", "name": null,
                         "plan_type": "prolite", "credits_balance": "0",
                         "active": true,
                         "windows": [{ "label": "weekly", "used_percent": 41,
                                       "reset_unix": 1789147159,
                                       "scope": null }] }],
  "codex_fetched_at_ms": 1788790245717,

  "system": {
    "sampled_at_ms": 1788790282397, "interval_ms": 2000,
    "cpu_count": 16,
    "gpu": { "name": "Intel GPU", "memory_used_bytes": null,
             "memory_total_bytes": null },
    "current": { "at_ms": 1788790282397, "cpu_pct": 18.2,
                 "memory_pct": 50.0,
                 "memory_used_bytes": 8589934592,
                 "memory_total_bytes": 17179869184,
                 "gpu_pct": 5.0,
                 "disk_read_bps": 1024.0, "disk_write_bps": 0.0,
                 "disk_used_bytes": 214748364800,
                 "disk_total_bytes": 536870912000,
                 "network_rx_bps": 4096.0, "network_tx_bps": 512.0 },
    "history": [
      { "at_ms": 1788790280397, "cpu_pct": null,
        "memory_pct": 50.0,
        "memory_used_bytes": 8589934592,
        "memory_total_bytes": 17179869184,
        "gpu_pct": null,
        "disk_read_bps": null, "disk_write_bps": null,
        "disk_used_bytes": 214748364800,
        "disk_total_bytes": 536870912000,
        "network_rx_bps": null, "network_tx_bps": null },
      { "at_ms": 1788790282397, "cpu_pct": 18.2,
        "memory_pct": 50.0,
        "memory_used_bytes": 8589934592,
        "memory_total_bytes": 17179869184,
        "gpu_pct": 5.0,
        "disk_read_bps": 1024.0, "disk_write_bps": 0.0,
        "disk_used_bytes": 214748364800,
        "disk_total_bytes": 536870912000,
        "network_rx_bps": 4096.0, "network_tx_bps": 512.0 }
    ]
  }
}
```

A `provider_health` entry describes local readiness and the last usage request. `configured_connections` lists requested logins, their scope and any dated seat verification. Each `quotas` entry may carry a provider-reported `reset_credits` count and `plan_name`. An absent count means unknown, and a returned zero remains visible.

On Windows, `can_reauthenticate` marks rows eligible for sign-in. A mismatched login can be repaired in an isolated profile. A default profile can be renewed only when its matching credential has expired.

The optional `claude_reset_observations` array carries dated readings from Claude's Limit resets screen. The latest reading for the same member email and organization can supply an explicitly labeled, last-observed count when the provider count is missing. Its entries retain their individual types and expirations. An empty observed list records zero at that time. When all recorded offers expire, the UI marks the observation as expired.

Fields that are usually empty are omitted rather than sent as null:
`account`, `origin`, `cache_fetched_at_ms`, `scoped`, `extra`,
`account_placeholders`, `workspace_names`, `workspace_plans`,
`codex_workspaces`, `codex_fetched_at_ms`. System sample fields use null for an
unavailable reading; `qhud --system-dump` prints a standalone two-sample system
snapshot without loading accounts or opening a window. `qhud --dump` prints the
combined payload.

**Contract rules.**

- **Facts render at the scope where they are true** (D-011). Quota is an
  account fact and appears once per account row; context and status are pane
  facts and appear on tiles. Per-pane `gauges.h5`/`d7` remain in the payload
  because the rollup needs them, but no tile renders them.
- **Units convert once, at this boundary.** Pressures leave as integer
  percents, reset instants as unix seconds; the frontend owns countdown text.
  The webview never sees qmonster types.
- **Window labels are wire values** (`5h`, `daily`, `weekly`, `30d`,
  `yearly`); the interface displays one duration vocabulary — 5H, 1D, 7D, 30D
  — everywhere, because "weekly" and "7D" are one seven-day rolling window and
  one fact must not wear two names.
- **`scoped[].kind`** is the provider's own word for a non-primary window:
  `session`, `weekly_all`, `weekly_scoped` from Claude, and `pool_<label>`
  for any provider's extra pools, with `scope` carrying the model or pool
  name. An unrecognized kind degrades to a tooltip line rather than vanishing.
- **`origin` is the honesty field.** `pane` is a live reading; `cache` is the
  CLI's own on-disk copy; `fetched` is qhud's last usage request. Anything
  but `pane` must render its age, and an absent origin means the row makes no
  claim at all.
- **Plan display names use a reviewed presentation mapping.** The raw
  `plan_type` remains unchanged in the payload. For Codex, `prolite`, `pro`, and
  `promax` display as Pro 100, Pro 200, and Pro 500. Explicit `plans` and
  `workspace_plans` registry values take precedence; unknown wire values remain
  available only in details and tooltips.
- **Money is minor units** plus a currency and an exponent, so no float money
  round-trips.

## Verification

Automated gates cover format, lint with warnings as errors, Rust tests, the
Node frontend-helper tests and release builds. The v0.7.1 tree passed 127 Rust
tests and 6 Node tests locally on Ubuntu; dated evidence stays in TEST_PLAN.

Interaction claims have a protocol (D-010): synthetic X11 input alone is
inadmissible because it bypasses the compositor's surface picking, which is
where real input was being stolen. A claim requires compositor-path injection
or a human hand, confirmed through the widget's own breadcrumbs.

Rendering claims have a separate protocol (D-017): breadcrumbs prove logic,
never paint. Pixels **are** verifiable — hash the window twice a few seconds
apart, or read the frame guard's own log — and the absence of an error is not
proof that anything was drawn.

The manual checklist, its dated evidence and the still-pending rows live in
TEST_PLAN.

## Out of scope

- **Actuation.** qhud never sends keys to a pane, restarts a CLI, or changes a
  provider setting.
- **Notifications.** Alerting belongs to the TUI and the providers; a second
  notifier would double-fire (D-004).
- **A settings UI.** Display names and registered accounts are hand-edited in
  one operator-owned file.
- **macOS.**
- **Native Windows terminal-pane observation.** The Windows widget shows
  account usage; discovering and attributing Windows Terminal or PowerShell
  panes is not implemented (D-020). Linux `/proc`-derived process metrics may
  simply be empty there.
- **Installers and package formats.** The release set is a Linux tarball and a
  Windows ZIP: no npm, deb, AppImage or MSI, and on Windows no installer,
  autostart or shortcut registration.
- **Per-gauge threshold configuration.** The severity bands are inherited from
  the design mockup and are not configurable.
- **Invented data.** No quota is synthesized for a pool a provider did not
  return, and no missing reading is rendered as zero.
