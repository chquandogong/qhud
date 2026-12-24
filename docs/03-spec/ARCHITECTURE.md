<!-- qhud:languages -->
<p align="center">
  <a href="../i18n/ko/docs/03-spec/ARCHITECTURE.md">한국어</a> · <strong>English</strong> · <a href="../i18n/zh-CN/docs/03-spec/ARCHITECTURE.md">简体中文</a>
</p>
<!-- /qhud:languages -->

# ARCHITECTURE — qhud

> Status: living (updated through v0.8.7) · Date: 2026-12-25 · Owner:
> chquandogong
> Companion to SPEC (what it must do) and DECISION_LOG (why it is built this
> way). The module map is updated through v0.8.7; dated verification stays in
> TEST_PLAN.

## 1. What qhud is, structurally

A single-process Tauri v2 desktop application: a Rust core that observes and
fetches, and a bundler-free web frontend that renders. It is the **second
frontend** for qmonster's observe pipeline (D-001), linking that crate as a
library at a pinned git revision and never writing to its state.

Two platforms, one codebase:

|                | Linux (reference)                                      | Windows x64                                      |
| -------------- | ------------------------------------------------------ | ------------------------------------------------ |
| Webview        | WebKitGTK via GTK 3                                    | WebView2 (Edge runtime, required)                |
| Desktop layer  | XWayland + EWMH `_NET_WM_STATE_BELOW`/`STICKY` (D-003) | native always-on-bottom                          |
| Terminal panes | tmux or herdr through qmonster (D-007)                 | **not implemented** — account quota only         |
| Frame guard    | active (GTK pixel sampling, D-017)                     | compiled out; WebView2 has no equivalent failure |
| Dependency     | plain git pin, no sibling checkout                     | command-scoped patch of a sibling checkout       |

The Windows port added no second code path for data: providers, parsing,
merging and rendering are shared, and only path resolution, process spawning
and the frame guard are platform-gated.

## 2. Process and thread model

`main()` runs, in order:

1. **Linux-only environment forcing**, before any thread exists. Three
   set-if-unset pairs, each with an escape hatch: `GDK_BACKEND=x11`
   (`QHUD_NO_X11_FORCE`), `WEBKIT_DISABLE_DMABUF_RENDERER=1`
   (`QHUD_KEEP_DMABUF`), `WEBKIT_DISABLE_COMPOSITING_MODE=1`
   (`QHUD_KEEP_COMPOSITING`). Any value counts as set, including empty. The
   whole block is absent on Windows.
2. **Argv pre-flight.** The diagnostic and relay flags are handled here,
   before Tauri or GTK initializes, so a diagnostic run never creates a
   window. `--respawned` sleeps 1.5 s first so a re-exec is not swallowed by
   the single-instance guard.
3. **Tauri builder**, in registration order: the single-instance plugin (which
   doubles as the argv-relay channel), seven commands, the window-state and
   opener plugins, then `setup`.
4. **`setup`**: fetch the `main` window (a hard panic if absent — the label is
   a build-time contract), re-assert the layer states that `tauri.conf.json`
   already requested (X11 only honors them once the window is realized), build
   the tray (failure is non-fatal and logged), and spawn the poll thread.
5. `run()` — the main thread becomes the GTK or WebView2 event loop.

Exactly one thread is spawned: the poll loop. Everything touching the window
runs on the main thread, including the frame guard, which marshals its sample
through `run_on_main_thread`. The `fetch_*` commands are `async` and run on
Tauri's runtime; the standalone diagnostic flags each build their own Tokio
runtime and exit.

## 3. Tray and the layer state machine

The tray menu is `Show / Hide`, `Pin above windows` (a checkbox), `Reset
position`, `Quit qhud`. Pin state lives in one process-wide atomic: false is
the desktop layer (keep-below, the default), true is pinned above.

Applying a layer always re-asserts sticky-on-all-workspaces, skip-taskbar and
visibility alongside the bottom/top flip, then emits `qhud://layer` and logs
`qhud ui: layer:pinned` or `qhud ui: layer:below`. The frame guard calls the
same re-assertion after a heal, so a remap never silently drops the operator's
pin choice. `Reset position` exists because a monitor unplug can leave the
geometry restore pointing at a gone display (CV-1).

## 4. The poll loop

Cadence 2 s. Per tick, in order: bump the counter; every 15th tick checkpoint
the window geometry (the window-state plugin only persists on a graceful exit,
and a widget usually dies by signal or logout); probe for a live multiplexer if
none is attached and the last attempt is at least 10 s old; observe; select and
enrich the payload; emit `qhud://report`; run the frame guard; sleep.

**Backend selection** (D-007). qmonster's own `auto` detects herdr from
environment variables that exist only _inside_ a herdr pane, and qhud normally
runs outside every pane. So when the config says `auto` and neither
`HERDR_ENV` nor `HERDR_SOCKET_PATH` is present, qhud builds two candidates and
tries **herdr first, then tmux**; an explicit `[mux] backend` is used as
given. A candidate must survive one validation observe tick before it is
accepted, and the reported backend label comes from the resolved source rather
than from the config that asked for it. Config is read from
`~/.qmonster/config/qmonster.toml`; a parse failure logs and falls back to
serde defaults.

**No multiplexer is no longer a demo.** Before v0.6.0, a mux-less start
rendered the demo fixture. Now it renders a real local payload: zero panes,
`source = "local"`, plus every locally discoverable account identity and the
dated snapshots qhud has saved, with missing usage left missing rather than
zero-filled. Example data requires `--demo`, which also disables live probing
entirely. Two tests hold this line: one asserting no invented usage with no
mux, one asserting the default account stays reachable when only an extra
account has a row.

Enrichment order is fixed: detect accounts, attach saved snapshots, attach
accounts, attach identity-only rows, attach placeholders, then recompute the
summary's five-hour maximum. Identity-only rows exist so that an account with
no saved reading still renders — and therefore still has a reachable refresh
control.

**Ownership gate.** A saved snapshot is used only if its account matches the
current login, by account id or email. This prevents a fresher reading from a
previous login masking this login's older one — the failure v0.6.0 closed.
Saved Codex workspaces likewise have their `active` flag recomputed against
the current account rather than trusted from disk.

**Degradation.** No config falls back to defaults; one backend failing falls
through to the next; all failing falls back to the local payload and retries
every 10 s; a live source lost mid-run falls back to the local payload while
keeping real accounts and saved usage; emit and geometry-save failures are
ignored by design.

### System sampling in the poll loop (v0.7)

One `system_metrics::Collector` lives with the poll thread because CPU, disk,
network and GPU rates require consecutive observations. Each 2 s tick refreshes
only aggregate counters, keeps at most 30 in-memory samples, and adds a `system`
snapshot to the same `qhud://report` payload. It does not enumerate processes,
launch monitoring commands, read account credentials or send telemetry.

Hidden or minimized windows stop collection. On return, or after a gap longer
than 10 s, the collector clears rate baselines and history so sleep time cannot
be averaged into a false spike. Storage capacity refreshes separately every
30 s. GPU support is optional: Windows uses WDDM counters; Linux uses AMD sysfs,
Intel i915/xe idle-residency counters, or an installed NVIDIA NVML library. The
first valid sample chooses one adapter for that sampling session; missing and
invalid readings stay null. `--system-dump` creates its own collector, waits for
the second sample, prints only the system snapshot, and exits before Tauri.

## 5. Paths

`paths.rs` (added in v0.6.0) is the single place that resolves where anything
lives, and every lookup treats an empty environment variable as unset.

| What               | Resolution order                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home               | Windows: `USERPROFILE` then `HOME`. Elsewhere: `HOME` then `USERPROFILE`.                                                                                                             |
| qhud config        | `QHUD_CONFIG_DIR` verbatim → `XDG_CONFIG_HOME/qhud` (both platforms) → on Windows, the legacy `~/.config/qhud` if it already exists, else `APPDATA/qhud` → otherwise `~/.config/qhud` |
| Codex home         | `CODEX_HOME` → `~/.codex`                                                                                                                                                             |
| Claude config dir  | `CLAUDE_CONFIG_DIR` → `~/.claude`                                                                                                                                                     |
| Claude config file | `CLAUDE_CONFIG_DIR/.claude.json` → `~/.claude.json`                                                                                                                                   |

The Windows home preference is deliberate: a Git-Bash-style `HOME` must not
beat the native profile. The Windows config-dir order is deliberate too — an
existing `~/.config/qhud` keeps working rather than being orphaned by a move
to `APPDATA`.

Other environment variables the core reads: `QHUD_CODEX_BIN` and
`LOCALAPPDATA` plus `PATH` for Codex CLI discovery, `SystemRoot` for the
Windows helper process.

## 6. Frame guard (Linux only, D-017)

Every 14th poll tick — about 28 s — the widget hashes a strip of its own
window: 24 pixels tall at the bottom edge, at most 420 wide, read from the
GdkWindow. The footer clock there repaints every second, so a byte-identical
strip means the compositor is not presenting frames.

The ladder is a two-rung escalation with a reset: a changed hash clears any
ladder in progress; one static sample hides and re-shows the window and
re-asserts the layer states; a second static sample re-execs the process with
`--respawned`; a third does nothing, because a restart is already in flight. A
hidden window resets the state instead of tripping it, because static pixels
are correct when nothing is visible. The first successful sample of a session
logs `qhud: frame guard armed (first pixel sample ok)` — proof that the
sampler itself works, so a silently broken sampler cannot be mistaken for a
healthy screen.

The hash is FNV-1a 64-bit with one adjustment: a result of zero is remapped to
one, because zero is the reserved "no sample yet" sentinel.

Non-Linux builds compile the whole mechanism out; the decision logic stays
unit-testable on every platform.

## 7. Window and capability surface

The window is 392×520, undecorated, transparent, always-on-bottom,
skip-taskbar, visible on all workspaces, resizable, minimum 320×200. No
position is declared — geometry comes from the window-state plugin. The
frontend runs with `withGlobalTauri` because it has no bundler, and the
content-security policy allows only self, inline styles and data-URI images.

Capabilities are deliberately minimal and enumerated: the defaults plus
cursor position, webview zoom, set position and set size, and the window-state
plugin's own set. Everything the widget does to itself — drag, resize, zoom —
is done through those four window permissions rather than by asking the
compositor (D-008).

`bundle.active` is false: releases ship the raw binary in an archive, not an
installer (D-006).

## 8. Build and release

One CI workflow, two platform jobs, on every push to `main` and every pull
request:

- **Ubuntu 24.04**: `cargo fmt --all --check`, `cargo clippy --locked
--all-targets -- -D warnings`, `cargo test --locked --all-targets`, `cargo
build --locked --release`.
- **Windows 2022**: the Windows build script in test mode, then a
  `git diff --exit-code` on `Cargo.toml` and `Cargo.lock` to prove the
  canonical dependency files were restored byte for byte.

The release workflow fires on any `v*` tag, runs both platform builds again
with their tests, packages a Linux tarball and a Windows ZIP each with a
SHA-256 sidecar and a build-provenance attestation, and publishes only after
both jobs pass. The publish step requires `docs/05-ops/releases/<tag>.md` to
exist — a release without written notes fails rather than shipping unexplained.

**The Windows dependency patch** exists because the pinned qmonster revision
spawns console windows when hosted by a GUI process and has tests that assume
Unix. The patch adds one helper that applies `CREATE_NO_WINDOW` on Windows and
nothing elsewhere, routes every process-probe site through it, and gates
Unix-only tests. It is applied only to a sibling checkout outside the qhud
tree, wired in through a temporary `cargo --config` patch table that is deleted
afterwards, with one validated `Cargo.lock` line removed and restored byte for
byte in a `finally` block. A plain Linux `cargo build` therefore resolves
qmonster from git with no sibling checkout and no patch.

The release profile — `strip`, `lto`, `codegen-units = 1` — lives in the
workspace root manifest. It sat in the member manifest until v0.6.0, where
cargo ignores it, which is why every release before v0.6.0 shipped an
unoptimized-size binary: 25.13 MiB for v0.5.3 against 15.07 MiB for v0.6.0.
Cargo printed that warning on every build for a month.

## 9. The payload contract

One event, `qhud://report`, carries everything the frontend knows. The core
re-serializes qmonster's rich pane reports into a small display-oriented
payload, so the webview never sees upstream types and an upstream refactor
touches one file. Two conversions are fixed by that boundary: pressure arrives
as a 0..1 fraction and leaves as an integer percent, and reset instants leave
as unix seconds so the frontend owns countdown rendering.

Schema version is 1 and has stayed 1 through every release: fields have only
ever been added, and additive fields that are usually empty are omitted rather
than sent as null.

```
schema, source, backend, generated_at_ms, poll_secs
quotas[]   provider, h5, d7, from_label, session, account?, origin?,
           cache_fetched_at_ms?, scoped[]?, extra?, reset_credits?, plan_name?
provider_health[], configured_connections[]
panes[]    pane_id, label, session, provider, status, status_label,
           elapsed_secs, cli_version, update_hint, model, effort, branch,
           cwd, mem, cost_usd, flags[], gauges{ctx,h5,d7}, conflicts[]
summary    panes, conflicts, max_5h_pct
account_placeholders[]?, workspace_names{}?, workspace_plans{}?,
codex_workspaces[]?, codex_fetched_at_ms?
system?      sampled_at_ms, interval_ms, cpu_count?, gpu?, current, history[]
```

`source` is `live`, `local` or `demo`. `backend` is `herdr` or `tmux` when a
multiplexer feeds the payload and null otherwise. A gauge is `{pct, source,
reset_unix, of_tokens}`; `origin` is `pane`, `cache` or `fetched` and is the
field the frontend uses to decide whether a row may look live at all.

`qhud --dump` prints this exact payload as pretty JSON, which is why the
runbook answers "do you doubt a number?" with that command rather than with a
screenshot.

## 10. Merge rules

When Codex reports `self_serve_business_prolite`, qhud now matches the team connection to its usage row. Previously a saved Premium seat could appear twice, once with usage and once as a connection status. The saved seat still requires the same email and workspace ID.

These rules exist because the same fact reaches qhud from up to three places
at different ages, and the widget must never present the stale one as current.

**Per-provider rollup.** Quota is an account fact, not a pane fact (D-011), so
panes of one provider collapse into one row and, per window, the highest
percent wins: usage only grows inside a window, so every pane's reading is a
lower bound and the maximum is the freshest. The pane that won the five-hour
window also supplies the row's attribution; the seven-day winner supplies it
only if the five-hour window is absent.

**Expired snapshots are excluded, with 90 seconds of grace.** A reading whose
reset instant has passed describes a window that no longer exists, and an idle
pane's 88% from yesterday would otherwise outrank today's real 12% forever.
The grace exists because a reading taken moments before its own reset is still
honest about the new window for a beat. If every reading for a window is
expired the window is omitted entirely — showing nothing beats showing a lie.

**A live pane reading is never overridden.** A stored snapshot may fill a
window the pane does not have, attach per-model windows and spend that only
the snapshot carries, and date itself — but it may not replace a number the
pane reported. Filling a hole is not overriding.

**A provider with no pane still gets a row**, synthesized from the snapshot
and stamped with that snapshot's origin. This is the entire point of the
persistence layer: the numbers survive with no CLI running. Since v0.6.0 the
bar for synthesizing is lower — a snapshot carrying only model-specific pools,
or only extra spend, is still a real reading and now produces a row instead of
being discarded for lacking a primary window.

**Ownership before age.** A saved snapshot is used only if it belongs to the
account currently signed in. Comparing ages first is how a fresher reading
from a previous login could mask this login's older one, which v0.6.0 fixed.
Saved Codex workspaces have their active flag recomputed against the current
login for the same reason.

**One account's numbers never wear another's name.** Only rows that do not
already carry an identity get one attached, because an extra-account row
arrives with its own; and the active Codex workspace merges into the provider
row rather than rendering a second, clock-skewed copy of the same weekly
window.

## 11. Window vocabulary

Every window is named by its duration — 5H, 1D, 7D, 30D — everywhere in the
interface, translated in exactly one table in the frontend. The wire says
"weekly" and "30d" on Codex windows, and the operator rightly asked whether
"weekly" and "7D" were two different things; they are one seven-day rolling
window, so they carry one name.

On the wire, a Codex window's label is derived from its **duration**, never
from its primary/secondary lane. That was verified on the reference machine:
before 2026-07-13 primary was the five-hour window and secondary the weekly
one; afterwards primary became weekly, secondary went null, and a thirty-day
window appeared. Codex itself labels by duration and so does qhud, with a ten
percent tolerance and a minutes fallback for anything unrecognized.

A per-model pool has the same duration as its primary pool, so the scope
**name** is the only thing distinguishing two 7D chips. Scope is therefore
carried end to end from each provider's own wire field into the payload and
into the rendered label, and an unknown pool kind degrades to a tooltip line
rather than vanishing.

## 12. The frontend

No framework and no bundler: the DOM is patched in place so a 2 s refresh
never restarts a CSS transition. Static HTML, CSS and JavaScript modules are
served through Tauri's asset protocol with `withGlobalTauri`.

**Render order** is summary, demo badge, refresh-all state, then the quota
strip (sections, rows, Codex sub-rows, collapsed placeholder rows) inside a
try/catch that routes any exception to stderr, then the tiles as a keyed patch
in payload order, then the footer. A frontend exception used to be invisible
from outside the webview, which is how a broken strip once shipped.

**Row identity in the strip is (provider, account, organization)**, matching
the core's deduplication key (D-018). The frontend groups rows by
email within each provider and orders personal rows before team rows. Each
row retains its own usage and connection state.

**Age and origin are visible, always.** Only a snapshot-origin row wears an
age caption; on a live row the snapshot merely contributed per-model windows,
so badging it would wrongly imply the visible gauges are stale. Per-model
chips from a snapshot are dimmed and marked, because a scoped gauge can only
come from a cache and must not read as current — the v0.4.0 bug where a cached
5% sat beside live gauges while the truth was 22%.

**Three independent fetch state machines**, one per provider, each idle →
loading → done or error, each with its own failure surface, so one provider's
401 never hides another's numbers. The refresh-all control mirrors their union.
Live results are matched to a row by config directory **and** account id;
v0.6.0 added the account-id conjunct so a refresh cannot land on the wrong row.

**Selection expands a row inline.** Hover tooltips barely exist for a
keep-below window you are rarely pointing at, so the facts move into the row on
click. Usage requests come from refresh controls or an enabled scheduler.
Quota-row and tile pointer actions bind `pointerdown`, not `click`, because
this webview delivers pointerdown reliably but does not synthesize click for
those actions (D-009). System-metric buttons and About controls use `click`,
which also supports their keyboard activation.

**Geometry is self-driven** (D-008). Compositor-side interactive move and
resize are unreliable for a keep-below XWayland window, and this webview's
screen coordinates go stale while the window itself moves, so a
requestAnimationFrame loop reads Tauri's global cursor position and sets
position or size directly; pointer events only arm and disarm the loop. The
window's own reported position and size are deliberately unused because the
toolkit mis-reports both by a phantom frame height for an undecorated X11
window. Ctrl+wheel zooms 70–160% and persists. The XWayland desktop-layer
behavior affects pointer delivery and stacking, but controls can receive
keyboard focus: system-metric buttons activate with Enter or Space, and closing
About restores focus to its trigger.

**Observability is deliberate and redacted.** Breadcrumbs go to stderr through
one command and prove that rendering or interaction stages ran: strip and label
completion, pointer and selection delivery, zoom changes, and frontend-error
presence. The Rust boundary accepts only typed enums, bounded integers, and
booleans, so account labels, workspace and pane IDs, paths, usage values, and
exception text cannot enter logs. Library failures follow the same rule:
`src-tauri/src/diag.rs` reduces HTTP client, process, file, tray, JSON, and
qmonster errors to a fixed category allowlist behind a `'static` context, so an
upstream `Display` string, URL, path, response fragment, or pane label never
reaches stderr or a UI error. These events still do not prove paint, which is
why the frame guard exists.

A one-second ticker re-renders countdowns and marks the footer stale if no
payload has arrived for eight seconds, so a stopped backend says so instead of
freezing plausible numbers (CV-2).

**System metrics are a bounded frontend subsystem.** `ui/system-metrics.js`
owns pure formatting, history-slot and adaptive-scale helpers that run under
Node tests. `ui/app.js` renders fixed 0–100% charts for CPU, memory and GPU,
adaptive byte-rate charts for disk and network, and gaps for null samples. The
same-metric toggle closes details; another metric switches them; buttons support
pointer, Enter and Space. History remains in memory and is never persisted.

**About exposes build identity, not runtime state.** The `app_info` command
returns the Cargo build version plus fixed author/homepage/repository values.
`open_about_link` accepts only the symbolic `author` and `repository` targets,
so the webview cannot ask the native opener to launch an arbitrary URL. The
dialog restores focus on close and closes via its button, Escape or backdrop.

**What is persisted where.** Selected pane, placeholder-expansion state and
zoom live in browser storage behind a wrapper that tolerates being denied
outright; window geometry lives in the window-state plugin, checkpointed every
30 s by the poll loop.

## 13. Demo as a parity fixture

The demo payload mirrors the original design mockup pane for pane, so
rendering it identically to the mockup is the visual-parity test (D-005). It
carries three panes, one conflict, and computes its quota rows through the
real rollup, so demo mode exercises the production merge path rather than a
parallel one.

Since v0.6.0 it is opt-in: `--demo` is required, and it also disables live
probing. An empty pane list is no longer a reason to show sample data, because
a mux-less machine can still show real identities and the dated results of the
operator's last refresh.

## 14. Providers

Two questions decide everything about a provider path: does the fact arrive
without asking, and who holds the credential.

|        | Passive, every 2 s                                                                               | On a usage request                                                                                                                                  | Credential custody                                                                         |
| ------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Claude | Statusline through qmonster, Claude Code's on-disk usage cache, identity from `.claude.json` | The installed `claude` CLI handles `initialize` and `get_usage` over stdio for each signed-in configuration. | Claude Code owns the session and token renewal. |
| Codex | pane statusline and local login identity | Query each configured login via `codex app-server`, then use `wham/accounts/check` and `wham/usage` for additional workspaces or missing readings. | The CLI manages its login. HTTP uses the saved access token. |
| agy | Native CLI availability and desktop service readiness | Query the running service or, on explicit refresh, invoke standalone `agy usage --json`. | The official CLI owns Google sign-in. The current CLI reading is shown once at provider level. Earlier email-bound readings are in collapsed history. |

Three rules hold across all of them (D-014, D-016):

- **Passive by default.** The poll loop reads local files and the multiplexer.
  When enabled on this device, `ui/auto-refresh.js` checks the latest native report and invokes the enabled providers’ usage commands about every five minutes. Each provider waits for its own in-flight request and backs off after failures. On Windows, Antigravity’s timer waits for the desktop service. Only explicit refresh can launch the standalone CLI.
- **Never run a refresh grant.** Codex refresh tokens are single-use and
  rotated; failing to persist a rotation breaks the operator's login. Claude's
  is not raced either, because racing Claude Code's own refresh is what breaks
  a login.
- **Prefer delegation.** Where a provider's own process can answer, let it.
  That is what makes token rotation and keyring-held credentials someone
  else's problem.

**Claude.** For the default profile and each distinct registered configuration, qhud starts the installed Claude Code CLI in safe mode with tools disabled. It sends the SDK control requests `initialize` and `get_usage` over stdio with no user turn. It checks the email returned by the CLI, verifies the account and organization before and after the request, and saves each successful reading under the matching configuration with its own timestamp. A rejected or cached-only response preserves the previous successful reading. The CLI manages the session and any token renewal. [Anthropic Agent SDK release notes](https://github.com/anthropics/claude-agent-sdk-typescript/blob/main/CHANGELOG.md#03335)

**Codex.** `codex app-server` reads rate limits over stdio in each configured home. `CODEX_HOME` applies to the child only. qhud verifies that the logged-in account and workspace stayed the same during the call. It then reads saved credentials to find additional workspaces and requires a matching response ID for each cross-workspace query. Deduplication uses the workspace ID and email when available. A per-limit pool may be absent, null or empty. Since v0.6.0 either the top-level pool or the per-model map is sufficient, and each main pool renders once.

**Antigravity.** On Windows the native daemon registers a PID, loopback port and local CSRF token. qhud validates the executable and port ownership before sending that token, calls the same process for identity before and after its quota, and discards a reading if the account or plan changes mid-refresh. The account’s `userTier.name` supplies the optional native plan name. For the CLI path, agy’s listener requires no token. Linux matches socket inodes using `/proc/net/tcp`. A standalone `agy usage --json` reply confirms the quota windows and omits the email. qhud records the CLI plan when confirmed around the query and stores the result separately from verified email rows.

## 15. Parsing and the snapshot shape

One shape — a snapshot with two primary windows, a list of scoped windows and
optional spend — carries every provider's reading, so the renderer needs no
second code path. Claude's on-disk cache and qhud's own refresh results parse
into it directly; Codex workspaces and agy pools are mapped into it.

Three parsing rules earn their place:

- **A missing percent is "no such limit", not zero.** A plan without a window
  reports null, and rendering that as 0% would claim nothing is used when the
  truth is that no such cap exists. Limits missing a kind or a percent are
  dropped rather than zeroed, and a model absent from the current response is
  removed from the display rather than shown at 0%.
- **Integer-meaning numbers are read for their meaning** (D-019). An integral
  float is that integer; a fractional float is dropped as unit-ambiguous,
  because guessing a scale could show fifty dollars as fifty cents. Neither
  outcome may fail the surrounding body.
- **Money never round-trips as a float.** Spend is minor units plus a currency
  and an exponent, and the richer of the two wire objects wins field by field
  rather than either/or, because one of them is the only source of the
  limit-reached flag.

When both Claude Code's own cache and qhud's last refresh exist, the fresher
wins, and a tie goes to qhud's own read because it is at least as complete.
Either way the row is dated with which source it came from.

## 16. Identity

Identity fields are selected from local files the CLIs already maintain,
without provider network requests: Claude's config file, Codex's `auth.json`,
and agy's active Google account. Since v0.6.2, Codex reads the email claim from
the local ID-token payload as a best-effort display hint. This local decoding
does not authenticate requests, verify the token, or refresh credentials.
A missing or malformed email leaves the account/workspace ID available for
display. Account and organization IDs remain the identity and usage keys;
an email never merges distinct workspaces. A provider that is logged out
contributes no row at all, and an unreadable or malformed auth file is simply
an absent account — this is enrichment and must never fail a tick.

**A row's identity is the pair (account, organization)** (D-018). One
claude.ai login can hold a team seat and a personal organization, and those
are separate quota pools; only the same account in the same organization is a
duplicate. The frontend keys rows the same way and matches a refresh result to
its row by config directory **and** account id, because matching on the
account alone would feed one organization's numbers to both rows of one login.

Display names use the operator's registry label first, then the locally read
email, then the account ID. The registry lives outside this repository and
remains an optional override when an email is available. Plan display follows a
small reviewed presentation mapping rather than exposing arbitrary provider
strings. Codex `prolite`, `pro`, and `promax` display as Pro 100, Pro 200, and
Pro 500, matching the current upstream status labels. Operator `plans` and
`workspace_plans` values take precedence. An unknown wire value stays in the
expanded detail or tooltip and does not become a visible badge.

`ui/plan-prices.js` selects a single monthly list price. A matched Codex seat annotation or a recognized Claude Team `seatTier` selects the seat. The local account registry stores dated `billing_cycles` observations scoped by provider, email, workspace ID and plan. A matching observation selects monthly billing (`m`) or annual billing (`y`, the annual price divided by twelve). With no cycle evidence, the public monthly rate serves as a reference without a suffix. A monthly-only paid plan can show `m` from its published terms. An unspecified team seat shows a starting price and lists options in the details. A recognized special or discounted Claude seat with no published rate shows an unknown price. Google AI Pro uses Korean prices in the Korean UI and the US monthly equivalent for the same cycle to set the fill. `ui/price-chip.js` uses one blue fill at $200 per unit.

The Windows webview sends a registered profile key to `reauthenticate_profile`. Rust resolves the target and checks eligibility. The helper runs the provider CLI in a fresh profile and validates its result before updating credentials. The widget refreshes the provider and confirms when the selected account and workspace returned fresh usage (D-023).

The registry can store dated Claude reset offers in `claude_reset_observations`. A count from the matching provider snapshot, including zero, takes precedence. If it is absent, the widget can show the latest observation for the member email and organization, excluding expired offers from its total.

## 17. Registry and placeholders

One operator-owned file holds display labels, workspace names and plans, the
list of accounts that have ever connected, dismissals, and the extra Claude
config directories and Codex homes that make multi-account work (D-015).

Three placeholder rules, in priority order:

1. A live credential always shows. Present facts are never hidden.
2. A known account with no live credential shows as a placeholder carrying a
   hint on how to restore it — its quota is still ticking, so hiding it would
   be a lie of omission.
3. An account the operator explicitly dismissed never shows as a placeholder.
   Dismissing does **not** hide a live account; log out for that. Silently
   hiding something in active use is the worse failure.

qhud writes exactly one key in that file, the dismissal list, and it edits the
file as generic JSON rather than through a typed struct so hand-maintained
keys survive. Malformed content reads as an empty registry: none of it is
load-bearing enough to fail a tick over.

## 18. Persistence

Two files, both outside this repository because they carry account ids, both
written temp-then-rename because the poll loop re-reads them every tick and a
truncate-in-place writer is exactly how the statusline sidefiles once produced
torn reads.

- `accounts.json` — the operator's registry, described above.
- `fetched-usage.json` — the results of usage requests: the default Claude
  account, each extra Claude account keyed by its config directory, the Codex
  workspaces with their fetch time, and agy. Deleting it is always safe; the
  next refresh rebuilds it.

Junk, an old schema or a missing file all read as an empty store, and unknown
fields are ignored so a store written by a newer build does not break an older
one.

**Concurrent refreshes cannot erase each other.** The three provider refreshes
run at once, and before v0.6.0 each one loaded, mutated and saved
independently, so two finishing together could each write a store built from a
pre-merge read. A process-wide lock is now held across load, merge and atomic
replacement. A regression test drives eight barrier-synchronized writers and
asserts all eight survive.

qhud writes nothing under qmonster's own directory. The TUI owns that state,
and a second writer would race it (D-004).

## 19. Invariants

The rules below are the ones that took a field failure to learn. Each is
enforced in code and asserted by tests.

- **A stale number must never pass for a current one.** Snapshot-origin rows
  wear their age; per-model chips from a cache are dimmed and marked; an
  expired window is omitted rather than shown. The bug behind this rule: a
  cached 5% for one model rendered beside live gauges while the truth was 22%.
- **Absence of an error is not proof anything painted.** Breadcrumbs prove
  logic, never pixels; the pixel guard exists because that distinction once
  cost three days (D-010, D-017).
- **One fact, one name; one name, one fact** (D-011). Every window is named by
  its duration everywhere, scope names travel end to end, and a per-model pool
  is never collapsed into the primary pool it shares a duration with.
- **Missing stays missing.** No zero-fill, no invented pools, no synthesized
  0% for a model the provider did not mention.
- **Partial failure stays partial.** One provider's 401, or one expired extra
  account, never hides another's numbers.
- **The poll loop is passive.** Local files and the multiplexer only. Network
  and RPC run through refresh commands. Each provider’s opt-in scheduler uses its existing usage command.
- **Ownership before age.** A snapshot is only used for the account it belongs
  to.
- **qhud does not run OAuth refresh grants.** Observation selects local
  identity fields, including the Codex ID-token email, without sending
  credentials to a provider.

## 20. Module map

This map records stable responsibilities instead of volatile line and
per-module test counts. Dated whole-suite evidence lives in TEST_PLAN.

| File | Role |
| --- | --- |
| `src-tauri/src/main.rs` | Entry point, platform env forcing, argv surface, native commands, tray, layer state machine, respawn |
| `src-tauri/src/poll.rs` | The 2 s loop: backend selection, observe tick, local fallback, snapshot and identity attachment, dump |
| `src-tauri/src/paths.rs` | Every path and environment override, Linux and Windows |
| `src-tauri/src/view.rs` | qmonster reports to payload; the rollup and every merge rule |
| `src-tauri/src/accounts.rs` | Local identity discovery, (account, organization) dedupe, label overlay |
| `src-tauri/src/registry.rs` | The operator's registry, placeholder rules, dismissal writes |
| `src-tauri/src/usage_cache.rs` | The snapshot shape, Claude's on-disk cache, lenient wire numbers, freshness |
| `src-tauri/src/claude_usage.rs` | Claude usage refresh, per config directory |
| `src-tauri/src/codex_usage.rs` | Workspace discovery, scope checks, duration labels and per-home app-server reads |
| `src-tauri/src/connections.rs` | Profile matching, dated seat validation and local readiness |
| `src-tauri/src/reauth.rs` | Windows sign-in eligibility and registered profile command |
| `scripts/Connect-Account.ps1` | Official provider CLI sign-in and verification before activation |
| `src-tauri/src/provider_health.rs` | Local health and bounded usage request diagnostics |
| `src-tauri/src/agy_usage.rs`, `src-tauri/src/agy_cli.rs` | Antigravity local service discovery, quota routing and standalone CLI usage |
| `src-tauri/src/fetched_store.rs` | Refresh persistence, atomic writes, concurrent-write lock |
| `src-tauri/src/frame_guard.rs` | Pixel sampling and the heal ladder (Linux) |
| `src-tauri/src/demo.rs` | The parity fixture |
| `src-tauri/src/system_metrics.rs` + `system_metrics/` | Passive CPU, memory, disk, network and optional GPU sampling; bounded history and platform adapters |
| `src-tauri/src/about.rs` | Build identity and allowlisted external links for About |
| `ui/system-metrics.js` | Pure metric formatting, history slots and adaptive scale |
| `ui/app.js` | The whole frontend: render pipeline, strip, tiles, fetch states, breadcrumbs, geometry, zoom |
| `ui/style.css` | Widget styling, gauge severity, scrolling, staleness marks |
| `ui/index.html` | Skeleton |

Passive reads also check provider prerequisites. A configured profile without a matching credential can have a connection row with empty quota values. Plan guidance is a reviewed, bundled catalog in `ui/model-guide.js`. Expanding it reads local plan and seat facts without contacting a provider.

Where to look first when something is wrong:

| Symptom | File |
| --- | --- |
| A number is wrong or too old | `view.rs` merge rules, then `poll.rs` attachment order |
| A refresh fails | the provider's own module; the error distinguishes credential, transport, and redacted response-shape failures |
| A row is missing or duplicated | `accounts.rs` dedupe, then the frontend's row key |
| Nothing renders, or renders stale | `frame_guard.rs` and the `xwd` check in the runbook |
| A path is wrong on one platform | `paths.rs` |
