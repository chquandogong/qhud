<!-- qhud:languages -->
<p align="center">
  <a href="docs/i18n/ko/CHANGELOG.md">한국어</a> · <strong>English</strong> · <a href="docs/i18n/zh-CN/CHANGELOG.md">简体中文</a>
</p>
<!-- /qhud:languages -->

# Changelog

All notable changes to qhud. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [0.8.7] — 2026-12-25

- Codex Business now shows one row for a connected team workspace. Personal Free usage stays separate.
- The plan code identifies a team workspace. It does not determine Standard or Premium. Personal `prolite` stays personal. Windows reconnect, billing and model details use the same distinction.
- Updated `serde_json` to 1.0.157 and `tao` to 0.37.2. This version of `tao` fixes a crash when Linux cannot open an X11 display.

## [0.8.6] — 2026-12-06

- With the Antigravity desktop app closed on Windows, automatic checks pause. Select ⟳ or run `qhud --agy-usage` to read the saved Google subscription through the official Antigravity CLI (1.5.22 or later).
- Show one set of current limits under **Manual check · email unverified** when the CLI omits the email. **Previous verified accounts** keeps earlier email-bound readings and their original confirmation times in collapsed history.

## [0.8.5] — 2026-12-06

- Enable five-minute automatic usage checks separately for Codex, Claude and Antigravity. Each account keeps its last successful confirmation time. A failed check backs off independently.
- Use the installed Claude Code CLI to read current limits and renew an eligible login. Codex uses its CLI session, and Antigravity uses the signed-in local service. On Windows, reconnect the selected account when the provider asks for sign-in.

## [0.8.4] — 2026-11-25

- Reconnect a registered Claude or Codex account from its Windows widget row. The official CLI handles sign-in. qhud verifies the requested email and workspace before updating the profile and fetching usage.
- Show dated Claude limit-reset observations by type and expiry when the usage response omits a count. Provider counts, including zero, take precedence.

## [0.8.3] — 2026-11-24

- Show one monthly price with a blue fill. Confirmed billing cycles use `m` for monthly billing or `y` for the monthly equivalent of annual billing. An unknown cycle uses the published monthly reference without a suffix.
- Recognize Claude Team’s regular seat type from Claude Code. Match dated billing records by provider, email, workspace and plan. Show a starting price for an unspecified team seat.
- Display Google AI Pro in Korean won in the Korean UI. Use the US monthly equivalent for the same billing cycle to scale the bar.

## [0.8.2] — 2026-11-24

- Show each recognized plan’s US monthly list price in a higher-contrast chip. $200 fills one unit, $500 fills 2.5 units, and Free shows $0.
- Show the published $20–125 per-seat range for Codex Business and Claude Team when the plan is known and the seat type is unavailable. Verified Codex Standard and Premium seats show their narrower billing-cycle ranges.
- Updated the Rust dependency `cookie` to 0.18.3 to address the security advisory. [RUSTSEC-2026-0594](https://rustsec.org/advisories/RUSTSEC-2026-0594)

## [0.8.1] — 2026-11-23

- Each provider now groups workspaces by account email, with Personal first and Team next. Each workspace keeps its own plan, usage windows and reset times.
- A verified Claude personal Free workspace shows “Usage unavailable” when no usage windows are available. A paid team under the same email still shows its own usage.

## [0.8.0] — 2026-11-23

### Account connections and usage

- Show provider readiness, expiry, refresh failures and snapshot age. Add isolated Codex and Claude personal/team profiles and Windows native Antigravity usage.
- Show provider-reported reset credits, Claude usage grades and the Google AI Pro badge. A dated model guide explains plan and seat conditions. Codex team seats can carry a dated manual verification.
- Apply security updates for Rustls, WebPKI, Tokio, rustix and URL parsing. Keep qmonster at its pinned revision and update bundled SQLite through `rusqlite` 0.41.1 and `libsqlite3-sys` 0.39.1. Update Tauri patch releases and pinned CI actions.

### Documentation and verification

- Add native Windows captures of the published v0.7.4 WebView2 build to the
  README: compact, expanded, and About at 394×522. Windows Graphics Capture
  recorded an isolated `--demo` run with synthetic values, fresh, isolated
  provider and configuration homes, and a fresh default-zoom profile; no live
  account data appears.
- Record the 2026-10-02 post-publication Windows check. The downloaded
  `qhud-v0.7.4-windows-x86_64.zip` matched SHA-256
  `d1c5bcbd7177075fcf00d48cd1d9a2239f8415f97b3ec945eaeeaa59a3a098cf`,
  and the executable and About dialog reported v0.7.4. The native WebView2
  system strip did not overlap at the verified 394-pixel normal and 361-pixel
  narrow window widths at default zoom; About displayed the homepage and GitHub
  links. This synthetic visual pass did not exercise a live provider account.

## [0.7.4] — 2026-10-02

### Fixed

- In a narrow window the system strip no longer draws the DISK rates over the
  NET label. WebKitGTK renders the strip's small mono text larger than a browser
  does, so a half-row rate cell overflowed. Below 320 CSS pixels each rate takes
  its own row, and a value that still does not fit is clipped inside its cell.

### Documentation

- Replace the README screenshots with native Linux captures in demo mode at the
  default zoom (compact, expanded and About), rendered under Xvfb with synthetic
  data.

### Dependencies

- Update `sysinfo` to 0.38.4, the newest release that builds on the declared
  Rust 1.90; 0.39 requires Rust 1.95.
- Update Tauri to 2.12.1 (with tauri-build 2.7.1 and the window-state, opener
  and single-instance plugins) and raise the declared minimum Rust version from
  1.88 to 1.90, which Tauri 2.12 requires. The locked graph had already needed
  1.89 through `notify-rust`, so 1.88 was no longer accurate. A new
  `Rust minimum version` CI job checks the declared version. Tauri 2.12 also
  drops `urlpattern` 0.3, so the five `unic-*` advisory exceptions are removed
  from `deny.toml`.
- `Rust dependency policy` is now a required status check on `main`.

### Verification

- Record the 2026-10-01 post-publication native Windows verification of the
  published v0.7.3 asset. The downloaded
  `qhud-v0.7.3-windows-x86_64.zip` matched SHA-256
  `d6268bfd696e2a9c8b17d77a6590bfb11df18d73498e9d96f627998114183d4f`,
  and its executable reported version 0.7.3. With a live Codex account, the
  raw plan value `pro` rendered as **Pro 200**; About displayed v0.7.3; and
  CPU, memory, GPU, disk and network metrics rendered in the native WebView2
  widget. A private local screenshot was inspected and then deleted; no
  live-account image is retained.

## [0.7.3] — 2026-10-01

### Added

- Releases attach a CycloneDX 1.5 JSON SBOM generated from the tagged, locked
  tree for every target platform, with a SHA-256 sidecar and a build-provenance
  attestation. Local build paths are stripped and checked before upload.

### Fixed

- Display Codex's current subscription names from its reviewed wire values:
  `prolite` as **Pro 100**, `pro` as **Pro 200**, and `promax` as **Pro 500**,
  following the upstream [wire enum](https://github.com/openai/codex/blob/f70810bcd210ed780a3da5940e9e60f74ac8ee60/codex-rs/protocol/src/auth.rs#L73-L95),
  [display mapping](https://github.com/openai/codex/blob/f70810bcd210ed780a3da5940e9e60f74ac8ee60/codex-rs/tui/src/subscription.rs#L10-L19),
  and [regression cases](https://github.com/openai/codex/blob/f70810bcd210ed780a3da5940e9e60f74ac8ee60/codex-rs/tui/src/status/helpers.rs#L200-L221).
  Explicit operator plan labels still win, and an unknown wire value remains
  available in detail text without becoming a visible badge. Automated tests
  cover the three mappings, normalization, override precedence, and unknown
  values. No live Codex-account or desktop-runtime pass had been performed
  before v0.7.3 was published; the post-publication Windows pass is recorded
  under Unreleased above.
- The release workflow finds its draft by listing releases. GitHub's tag lookup
  returns only published releases, so the v0.7.2 run failed right after
  creating the draft and was completed by hand from the gated assets.

### Changed

- CI no longer runs separately on `codex/**` branch pushes; branch work is
  validated through its (draft) PR, giving one run per commit. Required check
  names are unchanged.

### Security

- Add a Rust dependency policy gate: `deny.toml` and the `Rust dependency
  policy` CI job run cargo-deny over `Cargo.lock` for RustSec advisories,
  licenses, and sources, with each accepted exception documented.
- Update `rustls` to 0.23.45 in the locked dependency graph (with `aws-lc-rs`
  1.18.1, `aws-lc-sys` 0.45.0, and `rustls-webpki` 0.103.15), addressing
  RUSTSEC-2026-0285, where TLS 1.3 handshake messages were accepted across
  encryption-level boundaries.
- Reduce the remaining ambient library errors to a typed category allowlist
  (`timeout`, `network`, `authentication`, `rate-limited`, `not-found`,
  `permission-denied`, `io`, `spawn`, `unavailable`, `protocol`, `parse`,
  `configuration`, `platform`). HTTP client, process start, tray, opener,
  usage-store, registry, and qmonster errors no longer copy upstream text, which
  can embed a URL, path, or tmux/herdr output, into stderr or a ⟳ error. qmonster
  startup diagnosis returns as backend, stage, category, and pane-count lines,
  and a mux that stays unreachable is summarized only when the outcome changes.
  Explicit JSON dump commands are unchanged (#16).

### Dependencies

- Update `base64` to 0.23, `libloading` to 0.9, `reqwest` to 0.13.5 and `toml`
  to 1.1.6, and pin `dtolnay/rust-toolchain` to its 2026-09-12 commit. The
  Tauri 2.12 group and `sysinfo` 0.39 are held back: they raise the minimum Rust
  version to 1.90 and 1.95.

### Repository and documentation

- Define the translation workflow. CONTRIBUTING now names the pages that need
  complete Korean and Simplified Chinese mirrors and the records that keep one
  canonical language, and gives a reviewer checklist for meaning, links, and
  privacy. The repository checker compares IDs, dates, release versions, code
  blocks, table rows, and headings between every English source and its mirrors.
  On pull requests it fails when an English source changes without both
  translations, unless a `Translation-Exempt` commit trailer acknowledges an
  English-only change.

## [0.7.2] — 2026-10-01

### Fixed

- A quota row fed by a pane reading that carries no reset time now borrows the
  reset from the stored usage snapshot, while that reset is still ahead. An idle
  Codex pane reporting weekly 0% with no countdown had hidden the reset the last
  fetch already knew. The pane's percentage still wins.

### Security

- Patch `quinn-proto` to 0.11.17 in the locked dependency graph, addressing
  a remote memory-exhaustion advisory in the earlier revision.
- Redact normal diagnostics across Codex, Claude, terminal-multiplexer, storage,
  and frontend paths. UI breadcrumbs now use a typed allowlist that preserves
  bounded counts, interaction state, and target kinds without accepting account
  labels, IDs, paths, usage values, or exception text. Provider JSON failures
  report only an error category and position, and `QHUD_EXTRA_DIAG` reports field
  presence without values. Explicit JSON dump commands remain operator-requested
  diagnostics and must be redacted before sharing.

### Repository and documentation

- Protect `main` and release tags; require pull requests, up-to-date Linux and
  Windows builds, documentation integrity, dependency review, conversation
  resolution, and Rust/JavaScript/Actions CodeQL analyses. Restrict workflow
  permissions and third-party actions, and prepare releases through a gated
  environment with immutable future releases.
- Add issue forms, a pull request template, CODEOWNERS, agent instructions,
  security/support/community policies, Dependabot automation, and a repository
  operations guide for solo private, team private, and public work.
- Clarify the distinction between the v0.7.1 binaries and later `main` changes;
  correct redacted-error troubleshooting and keyboard-control documentation.

## [0.7.1] — 2026-09-11

### Intel GPUs on Linux

- Measure Intel GPUs on Linux. The i915 and xe drivers publish no busy
  percentage, so the strip reads each GT's idle-residency counter and reports
  its complement over the sampling window, keeping the busiest GT — the rule the
  Windows engine counters already follow. A card's first read is a gap, and a
  counter reset stays a gap instead of a fabricated 100%. VRAM stays
  unavailable: these GPUs render from the shared system memory MEM reports.

The v0.7.0 strip added a GPU column that no Linux source filled on Intel
graphics. Cards that already publish a busy percentage are untouched: amdgpu
keeps its sysfs reading, NVIDIA keeps NVML. Verified on Ubuntu 24.04 against
Intel Arc (Meteor Lake, i915): the reading matched an independent rc6-residency
computation over the same window exactly.
See the [0.7.1 release notes](docs/05-ops/releases/v0.7.1.md).

## [0.7.0] — 2026-09-11

### System strip and About

- Add a quiet bottom strip for CPU, memory, supported GPU, physical-disk I/O and
  network throughput, sampled every 2 seconds with up to 60 seconds of history.
  Metric buttons expose detail without enlarging the default strip.
- Use fixed percentage scales for CPU/memory/GPU and adaptive throughput scales
  for disk/network. Show unavailable/warming values as gaps; preserve valid idle
  zeroes. Reset rate baselines and history after long gaps or visibility changes.
- Pause system sampling while hidden/minimized. Keep history in memory; use local
  native measurements without process scans, monitoring subprocesses or telemetry.
- Support Windows WDDM GPU Engine counters and Linux AMD sysfs / NVIDIA NVML when
  available. Retain one selected adapter per sampling session; VRAM details are
  conditional and currently Linux-only.
- Add `--system-dump` for a standalone two-sample system diagnostic and synthetic
  system metrics in explicit demo mode.
- Add About through the top-left qhud name, showing the running build version,
  maker Chenghao Quan (chquandogong), the
  [maker's homepage](https://chquandogong.github.io/CHENGHAO-QUAN/) and repository.

Disk throughput aggregates physical devices; capacity details deduplicate mounted
local volumes and refresh every 30 seconds. Network throughput excludes loopback
but may count traffic at both VPN/virtual and physical interfaces. Unsupported
GPU counters remain unavailable rather than implying the machine has no GPU.
See the [0.7.0 release notes](docs/05-ops/releases/v0.7.0.md) for support boundaries.

## [0.6.2] — 2026-09-11

### Fixed

- Automatically display the Codex email available in the local `auth.json`
  ID token in the current Codex home (`CODEX_HOME` is respected). New computers no longer
  need a manual account-label mapping when the login provides an email.
- Keep operator labels as the highest-priority display override. Missing or
  malformed token/email data falls back to the account ID without hiding the
  account. Account/workspace IDs remain the identity and usage keys.
- Read the email locally for display only, without network requests, credential
  writes, or OAuth refresh grants.

### Documentation

- Make Korean the default repository README, preserve English in `README.en.md`,
  and keep `README.ko.md` as a compatible Korean copy. Put Korean first in
  language navigation.
- Provide complete English, Korean, and Simplified Chinese editions of all
  23 documentation pages, including architecture, decisions, research,
  retrospectives, and release history. Add language navigation and corresponding
  section anchors throughout.
- Redesign the README with a new banner, labeled demo screenshots, platform
  support and download tables, and a complete documentation index.
- Add a practical user guide, contribution guidance, and trilingual issue and
  pull request templates.
- Correct installation/configuration examples and clarify passive identity
  reads versus explicit provider authentication. Update current download links
  and document automatic Codex email display in all three languages.

## [0.6.1] — 2026-09-07

A documentation and verification release. No behavior change: the only source
edits are stale comments, and the binaries do what v0.6.0's do.

### Changed

- **SPEC and ARCHITECTURE rewritten from scratch** against the v0.6.0 source
  rather than patched. The old SPEC stopped at v0.5.0 and the old ARCHITECTURE
  was a v0.4.0 document; between them they omitted four modules
  (`agy_usage.rs`, `fetched_store.rs`, `frame_guard.rs`, `paths.rs`), both
  platforms' path handling, the frame guard, the dual-platform release, five
  of the eleven command-line flags and eighteen of the twenty environment
  variables the code touches — and every module line count in the table was
  wrong. Requirements now cover every
  shipped release: FR-1 … FR-24 keep the numbers other documents cite, and
  FR-25 … FR-34 give the v0.5.1 → v0.6.0 work the spec rows it never had
  (inline row selection, the frame guard, (account, organization) identity,
  lenient wire numbers, the Windows widget, the real-accounts fallback,
  scrolling and exact resets, model-only snapshots, concurrent refreshes,
  snapshot ownership). Line counts are gone from the module table; they have
  been wrong at every release. Two claims were retired: Windows is no longer
  "out of scope", and "the pixels are not verifiable from outside the webview"
  is the opposite of what D-017 proved — it was still being repeated in
  ARCHITECTURE and the README.
- **RISK_REGISTER rewritten.** It had stood since v0.4.0, was entirely
  Linux-shaped, and had no row for the failure that dominated the field.
  Status is now an explicit column, realized risks carry the date they
  happened, and six rows are new: the display-sleep frame freeze, provider
  wire-format drift (realized three times), the WebView2 runtime requirement,
  the Windows dependency-patch and lockfile dance, a stale reading rendering
  as current, and one account's numbers wearing another's name.
- **ASSUMPTIONS rewritten.** The pinned-revision assumption named a revision
  superseded a month earlier and no longer names one at all; the
  single-platform premise, the "never persists" claim and a relative
  "verified today" date are corrected; six assumptions are new, including the
  frame guard's premise that the footer clock repaints every second, and the
  inverse assumption that provider wire formats are *not* stable.
- Stale comments corrected in `view.rs`, `main.rs`, `demo.rs`,
  `usage_cache.rs` and `codex_usage.rs`: the payload's `source` gained
  `"local"` in v0.6.0 and the doc comment still listed two values; a
  diagnostic flag carried its neighbour's description; the demo module still
  claimed to be the no-mux fallback.

### Noted

- **Ubuntu re-verified on the published v0.6.0 build**, closing the gap
  v0.6.0 recorded when it shipped from a Windows host. The Linux release
  asset was checksum-verified, installed and exercised on the reference
  machine: desktop-layer states all present with `_NET_WM_DESKTOP` at
  `0xFFFFFFFF`, two `xwd` hashes three seconds apart differing (so the
  window is painting), the frame guard arming, herdr observation with eight
  panes, and all three providers answering a refresh. The same tree passed
  fmt, clippy with warnings as errors, 98/98 tests and a release build
  locally. Dated rows are in TEST_PLAN.
- **The frame guard's field tally was five times larger than recorded.**
  Journal-captured window 2026-08-26 → 09-07: 28 freezes, 28 first-rung
  heals, 0 re-execs, 0 operator-visible incidents. Freezes cluster minutes
  apart after a display sleep. The earlier figures came from a
  terminal-attached instance whose stderr never reached the journal and
  cannot be re-derived.
- **v0.6.0 cut the Linux binary from 25.13 MiB to 15.07 MiB**, and the reason
  is worth recording: `[profile.release]` had been sitting in the member
  manifest, where cargo ignores it, so `strip`, `lto` and
  `codegen-units = 1` had never applied to any release. v0.5.3 quietly
  exceeded D-014's 25 MB budget. Cargo had printed that warning on every
  build for a month. Measure the release asset, not the local build.
- The v0.5.3 wire-drift fix has held: every Claude refresh since 2026-09-04
  has succeeded. `~/claude-personal` still answers 401 — its token expired
  2026-08-17 and only an operator login clears it.

### Corrected after tagging

- **The counts above were wrong when v0.6.1 was tagged.** The entry claimed
  the old ARCHITECTURE omitted "eight of the eleven CLI flags and nine of the
  environment variables"; counted from the source, it named six flags of
  eleven and two environment variables of twenty, so five and eighteen were
  missing. The `docs:` commit message for this release also gave SPEC's new
  length as 322 lines where it is 263. Corrected on `main` after publication;
  the published v0.6.1 archives carry the original wording, and the tag was
  left where it is. Recorded rather than quietly edited, because getting a
  count wrong in the release whose whole subject is wrong counts is exactly
  the kind of thing this project writes down.

## [0.6.0] — 2026-09-07

### Added

- Native Windows x64 widget with WebView2, Windows account/config paths,
  desktop Codex CLI discovery, and hidden provider helper processes.
- Reproducible Windows build script and a Windows ZIP release alongside the
  existing Linux x86_64 tarball. Ubuntu and Windows tests/builds gate publishing.
- Scrollable account usage and full wrapped model labels. Gauge tooltips and
  expanded model details show the exact reset date and time.

### Fixed

- Codex app-server fallback uses the supported `on-request` approval option.
  Missing/null legacy or per-model limit fields no longer hide the other valid
  readings; the main pool is retained once, without duplication.
- Model-only snapshots, including Spark 5H/7D, keep their percentages and
  individual reset times across restarts.
- Concurrent provider refreshes preserve each other's saved results. Cached
  usage is matched to the current account before being displayed after a login
  change.

### Compatibility

- Linux keeps its pinned Git dependency, GTK frame guard, X11 behavior and
  tmux/herdr observation. Windows dependency patching is confined to the Windows
  build command; a normal Linux source build needs no sibling checkout.
- On either platform, starting without a multiplexer now displays real local
  account snapshots with zero panes. Example data requires `--demo`.
- `QHUD_CONFIG_DIR`, `XDG_CONFIG_HOME`, `CODEX_HOME` and `CLAUDE_CONFIG_DIR` are
  honored. Existing default Linux paths continue to work. Older Antigravity
  snapshots without an account identity require one explicit refresh.
- Native Windows terminal-pane/process attribution is not implemented. A model
  absent from the provider's current response is not synthesized as a 0% limit.

## [0.5.3] — 2026-09-04

The usage endpoint changed how it writes one number. qhud stopped
reading the whole body for two days.

### Fixed

- **A wire number that turned into a float killed every Claude ⟳.**
  From 2026-09-01 18:26 every refresh reported "usage response did not
  parse" while HTTP was 200 and the Codex and agy fetches in the SAME
  click succeeded; the strip went on rendering the 08-31 19:00
  snapshot, correctly dated, for two days. Cause, found by running the
  shipped diagnostic (`QHUD_EXTRA_DIAG=1 qhud --claude-usage`): the
  body is valid JSON, but `extra_usage.used_credits` now arrives as
  `4997.0` where it used to be `4997`, and serde rejects a float for
  `i64` — so ONE optional fallback field failed the entire response,
  including the 5h/7d windows that had nothing to do with it. The same
  4997 minor units still arrive as an integer in
  `spend.used.amount_minor`, which is what proves a float there is
  minor units and not dollars. Integer-meaning money fields
  (`used_credits`, `decimal_places`, `amount_minor`, `exponent`) now
  read an integral float as that integer; a fractional float keeps the
  existing scale-guess prohibition and is dropped — but neither can
  fail the body any more. Verified live: the widget's own ⟳ answered
  `claude usage ok [default] (5h 49%, 7d 7%, 3 scoped)` with the
  extra-usage row intact, and the result persisted to the fetched
  store.

### Changed

- **A rejected usage body now names the field that drifted.** The error
  was the bare string "usage response did not parse" — a two-day
  diagnosis. It now carries serde's own field-and-type message with its
  position. The body holds account uuid and email; this message holds
  neither, by construction: unknown fields are skipped untyped, and
  every typed field is a number, a boolean, or a window/plan string.
  HTTP 200 plus an unexplained "no data" is the same shape of report
  that once hid two Codex bugs (`a937a3b`), and it is now a shape qhud
  cannot produce.

### Noted

- **The frame guard is working far harder than v0.5.2 recorded.** Field
  tally over the journal's full coverage, 2026-08-26 → 09-04: **21
  freezes detected, 21 remap heals, 0 re-execs, 0 operator-visible
  incidents** (the v0.5.2 entry said 4 through 08-17, measured over the
  guard's first days). Freezes cluster
  — three inside three minutes on 09-01, two inside two minutes on
  09-04 — so each heal is real (the ladder never escalated) but the
  underlying stall recurs quickly once the display has slept. D-017's
  detector-and-heal stance is what makes this invisible; the trigger is
  still not reproducible on demand.
- The extra account in `~/claude-personal` is still 401: its token
  expired 2026-08-17 and no login has replaced it. Unrelated to this
  drift, and it never hid the default account's numbers — partial
  failure stayed partial, as D-015 requires.
- `tauri.conf.json` had carried `"version": "0.4.0"` since v0.4.0;
  it now tracks `Cargo.toml` again.

## [0.5.2] — 2026-08-17

### Fixed

- **Row identity is (account, organization), not account alone.** Wiring
  the operator's "second account" revealed there is no second account:
  one claude.ai login (same email, same accountUuid) belongs to TWO
  organizations — a team seat and a personal free org — each with its
  own quota pools, and a CLI login is scoped to one org per config dir.
  D-015's dedupe by account id silently discarded any second org as "a
  duplicate of the default". `AccountLabel` now carries `org_id`
  (organizationUuid) and exposes `config_dir`; dedupe keys on
  (account, org); the frontend keys strip rows the same way and matches
  each row to its ⟳ slice by config dir — matching by account id alone
  would have fed one org's numbers to both rows of the same login.
  Same account re-logged into the SAME org still dedupes (verified live:
  a team re-login in the extra dir adds no row). Field verification of
  an actual second-org row is pending an operator login that picks the
  personal org at the CLI's organization step — the OAuth flow keeps
  auto-continuing with the browser's active team session.

### Noted

- The v0.5.1 frame guard is earning its keep in the field: freezes
  keep occurring at display sleep (4 detected through 08-17) and every
  one was healed by the remap rung, zero re-execs, zero
  operator-visible incidents.

## [0.5.1] — 2026-08-14

"Selection doesn't work" — three real causes, peeled in order with the
new input breadcrumbs, ending at a frozen renderer.

### Fixed

- **The widget's pixels froze after display sleep** (the root of the
  operator's recurring morning "selection doesn't work" and the daily
  restarts). Proven live: the window pixmap stayed byte-identical
  across seconds while JS, input and IPC all ran — tile and row
  selections fired their breadcrumbs, fetches went out, and the
  operator was looking at an hours-old frame the whole time. Fixed in
  depth, because the trigger (idle blank + lock) is not reproducible
  on demand:
  - `WEBKIT_DISABLE_DMABUF_RENDERER=1` (the GPU path was degraded from
    launch — libEGL "DRI3 device" errors). Alone it was NOT enough:
    the freeze recurred the same day at an idle blank, with the
    variable confirmed in the WebKit child's environment.
  - `WEBKIT_DISABLE_COMPOSITING_MODE=1` — the frozen instance showed
    WebKit's VBlankMonitor waiting on a DRM vblank, so the threaded-
    compositor frame clock goes entirely. Software rendering is
    effortless at this size. Opt-outs: `QHUD_KEEP_DMABUF=1`,
    `QHUD_KEEP_COMPOSITING=1`.
  - Neither env proved sufficient alone (the freeze recurred with both
    set), and a JS rAF watchdog stayed blind through a real freeze —
    software rendering decouples rAF from the screen. What holds is
    measuring the SYMPTOM: **a Rust-side pixel guard** hashes a strip
    of the widget's own window every ~28 s (the footer clock there
    repaints every second). Two identical samples ⇒ frozen ⇒ heal:
    unmap/remap first (verified live to resume painting on an actual
    frozen instance; layer states re-asserted after), then re-exec
    with `--respawned` if still static. Arms itself with one
    "frame guard armed" stderr line; every detection and heal is
    logged. The widget can no longer stay frozen — it heals within a
    minute or says exactly why not. Field result, first 22 h on the
    reference machine: three freezes, three remap heals, zero
    re-execs, and the operator noticed none of them.

- **Strip rows now SELECT.** The operator's recurring "selection does
  nothing" report was diagnosed live: the new `ptr:` breadcrumbs showed
  every click arriving — and every one landing on quota-strip rows,
  which had no selection behavior at all (tiles, which do select, were
  not where the operator was clicking; daily restarts had never been
  the variable). Clicking any strip row — account, workspace, ghost —
  now expands its detail inline: the same facts the hover tooltip
  carries, which barely works on a keep-below window.
- **Ghost rows had TWO identical pointerdown listeners**, so a click
  toggled twice and visibly did nothing. One unified strip handler now
  owns ⟳ dispatch, ghost dismissal, and row selection.
- **Clicking the codex row no longer fires a network fetch.** Fetching
  moved to an explicit ⟳ on the row (like Claude and agy) — selecting
  a row must never be a network action. `--fetch-codex` unchanged.

### Added

- **`ptr:` breadcrumbs** — every real pointerdown logs coordinates,
  button and resolved target at the CAPTURE phase, before any handler
  can swallow it. Presence proves delivery and names what was hit;
  absence during a "clicks do nothing" moment relocates the bug to the
  compositor/session layer. `qsel:` mirrors the tiles' `sel:` for
  strip-row selection.

## [0.5.0] — 2026-08-10

Every account, at a glance, without the provider web pages: several
Claude accounts at once, agy without a pane, Codex that survives an
expired token, extra-usage spend, and readings that survive a restart.

### Added

- **Several Claude accounts at once** (D-015, FR-22). The registry
  gains `claude_config_dirs` / `codex_homes`: each Claude config dir
  kept signed in via `CLAUDE_CONFIG_DIR` contributes its own strip
  row — identity from that dir's `.claude.json`, numbers from the
  fresher of its usage cache and qhud's last ⟳ for it, dated with
  true origin. One ⟳ walks every account; an expired one logs a
  partial error and never hides the others. "One live login per
  provider" is now a default, not a ceiling.
- **Explicit-fetch results persist** (FR-20).
  `~/.config/qhud/fetched-usage.json` (temp+rename, outside the repo)
  keeps the last ⟳ per provider and per extra account; on restart the
  freshest snapshot renders dated (`⟳ 12m ago` vs `~22h old`) instead
  of falling back to a day-old CLI cache. Stored Codex workspace rows
  ride the payload dimmed, and synthesize a provider row when no
  codex pane runs.
- **Claude extra-usage spend** (FR-19): the usage endpoint's
  `spend`/`extra_usage` pair — the last thing the provider's own page
  shows that qhud dropped — normalized to minor-unit money and shown
  on the claude account line (`extra $X.XX[/limit]`),
  severity-tinted, detailed in the tooltip. A bare-float limit is
  dropped rather than scale-guessed.
- **agy quota on ⟳, no pane required** (FR-23). A running agy binds
  loopback Connect listeners; `RetrieveUserQuotaSummary` answers the
  CLI surface with no token and no CSRF. Port discovery is
  /proc-only; gemini pools take the primary gauges, every other pool
  (3p-\*, future ones) becomes a scoped `pool_5h`/`pool_weekly` chip.
  `qhud --agy-usage` is the CLI twin.
- **Codex app-server fallback** (FR-24): when the active login's raw
  `/wham` fetch fails (typically an expired access token), a
  short-lived `codex -s read-only -a untrusted app-server` child
  answers `account/rateLimits/read` — Codex owns its own rotation, so
  the reading works without qhud touching a credential.
  `qhud --codex-appserver` exercises the path on demand (FR-18).
- **One ⟳ for everything** (FR-21): a topbar button (excluded from
  the drag region) refreshes every provider concurrently and mirrors
  the union of fetch states; `qhud --refresh-all` relays from a GNOME
  shortcut. Per-provider triggers stay; the agy row gets its own ⟳.
- **`QHUD_EXTRA_DIAG=1`**: env-gated, identity-free dump of the live
  body's `extra_usage`/`spend` sub-objects, for shape drift. Used to
  prove a surprise was real data, not a parse bug: the org had
  disabled extra usage while the day-old cache still said enabled.

### Changed

- Snapshot merging: a pane row's MISSING window is now filled from
  the snapshot (filling a hole is not overriding a reading — seen
  live on an agy pane that carried only the weekly window). Scoped
  windows render as gauges only on rows whose provenance caption
  covers them (snapshot-origin rows; dimmed with the stale marker on
  CLI-cache rows); pane rows keep them tooltip-only (the v0.4.0
  Fable lesson).
- **One window vocabulary** (operator report): the strip said `7D`
  while codex workspace rows said `weekly` and scoped chips said `wk` —
  three names for the same 7-day rolling window. The frontend now
  displays duration names everywhere (`5H`/`1D`/`7D`/`30D`); wire
  labels are unchanged. `labels(...)` breadcrumbs now include gauge
  labels, so a wrong window name is visible from stderr.
- `fetch_claude_usage` returns one entry per account;
  `attach_usage_cache` is provider-generic; strip rows are keyed by
  (provider, account) instead of provider.
- tokio gains `process`/`io-util`/`time` for the app-server child.

### Fixed

- **Two identically-labelled "weekly" chips with different values on a
  Codex workspace row** (operator report — the D-011 class of mistake
  again). The main pool and the per-model pools share a 7-day duration,
  and the label was derived from duration alone, dropping the pool
  name. `UsageWindow` now carries `scope` (from `limit_name` /
  `limitName`, wire id as fallback) on both the HTTP and app-server
  paths; the chip reads "Codex-Spark wk" (version prefix dropped for
  width, full name in the tooltip) and the main pool stays "weekly".
- **The codex account row and its `↳` workspace row showed the same 7D
  pool twice, clock-skewed** (operator report, same D-011 root). The
  pane statusline on the account row IS the active login's workspace,
  so the fetched copy of that workspace now merges into the account row
  (pane wins, holes fill, per-model pools become chips) and the row
  names the workspace it shows (`user@example.com · personal`, plan
  and credits in the tooltip). `↳` rows render only for OTHER
  workspaces, where a differing value means something.
- **CI was red on main since e6e31ed**: clippy `-D warnings` tripped
  over dead `read_auth()` and the unmodelled `structure` field left
  behind by the every-credential change. Both removed.
- `attach_accounts` used to stamp the first detected account onto
  EVERY row of a provider — with multi-account rows that would have
  relabelled one account's numbers with another's name (caught by
  test before it shipped).

## [0.4.0] — 2026-08-07

Quota you can trust: the numbers now match what the providers' own
screens say, and where they cannot, the widget says so instead of
guessing.

### Fixed

- **Quota attribution was silently broken for any pane running an MCP
  plugin child.** `current_path` followed the pane's foreground
  descendant, so a Claude pane with a `bun`/`node` plugin child reported
  the plugin's cache directory. Provider sidefiles are matched to a pane
  by exact cwd equality, so the match failed and every sidefile-only
  signal was dropped: `cost_usd`, both reset timestamps, and
  `context_window_size`. **FR-8's `resets 47m` countdown was marked done
  but had no timestamp to count down from.** Fixed upstream in qmonster
  (`eff5f63`, `f5c9ed6`, `6a21c44`) across three layers — the cwd itself,
  the fallback order for when `pane process-info` fails, and a
  process-confirmation gate that excluded `pane_pid` even when herdr
  reports the agent process directly as the pane pid.
- **Statusline sidefiles were written truncate-in-place**, so the 2 s
  poller could read a torn file and lose cost/reset for that tick. The
  operator's statusline scripts now write temp+rename.
- **A per-model window showed a 27-hour-old value as if live** (Fable 5%
  against an actual 22%). Per-chip provenance is now distinct from row
  provenance.

### Added

- **Account identity on every quota row** (D-013). Read from files the
  CLIs already keep in cleartext — no network, no token use, and the
  credential fields themselves are never opened. A Claude team seat
  carries two quota-bearing tiers (org pool and member seat), so both
  are surfaced.
- **Provider-grouped layout.** Provider is the outer axis as a section
  header; account and plan sit on the identity line; each window gets
  its own gauge line. Eight accounts across three providers do not fit
  one row each at the widget's real width.
- **A registry of accounts that have ever connected**
  (`~/.config/qhud/accounts.json`, deliberately outside this public
  repo). Accounts with no live credential render as dimmed, dated
  placeholders — their quota is still ticking — collapsed behind one
  line and dismissable. A live credential is never hidden.
- **Claude usage refresh (⟳)** — the only affordance that reaches the
  network, on click, never on a timer, and never running the OAuth
  refresh grant. It exists because nothing else can produce the
  per-model windows: the statusLine feed has none, and nothing qhud can
  run refreshes Claude's on-disk cache.
- **Codex per-workspace quota**, click-triggered. One login can own
  several workspaces with separate pools.
- **Diagnostics that make wrong output visible from outside the
  webview**, since `scrot` cannot capture XWayland-composited windows
  (D-010): `QMONSTER_SIDEFILE_DIAG=1` names which of three silent
  attribution declines fired; the widget reports the structure, the
  rendered text, and the gauge counts it actually built; and
  `--claude-usage` / `--codex-usage` / `--fetch-codex` /
  `--refresh-claude` expose each path without synthesizing pointer
  input.

### Changed

- **"No network" becomes "passive by default, network only on request"**
  (D-014). The 2 s poll loop still opens no socket and touches no
  credential. Binary budget raised 20 → 25 MB; actual 22.9 MB.

### Known limits

- **One live login per provider.** All three store a single active
  credential; `codex login` revokes the previous token, so parked
  credential files answer 401. Showing two accounts of one provider at
  once is not possible through the CLI-credential path.
- **Codex will not re-scope a token to another workspace.**
  `chatgpt-account-id` is ignored; a body describing a different
  workspace is dropped rather than mislabelled.
- **Per-model windows are only current right after ⟳.**
- At v0.4.0, wire `plan_type` values were not treated as display names. The
  operator registry label then rendered `prolite` as ChatGPT Pro 5x and `team`
  as ChatGPT Business. v0.7.3 supersedes that policy for the reviewed Codex
  values with the Pro 100 / Pro 200 / Pro 500 mapping while preserving explicit
  registry overrides.

## [0.3.2] — 2026-08-06

### Fixed

- **Expired-window quota poisoning** (preemptive): the max-snapshot
  rollup let an idle pane's pre-reset percentage outrank the fresh
  post-reset reading forever. Snapshots whose reset instant has passed
  are now excluded (90 s grace); if every snapshot is expired the
  window is omitted rather than shown wrong. Unit-tested.

### Added

- `qhud --dump` — one-shot diagnostic printing the exact payload the
  widget renders (pretty JSON), for "is this number right?" moments.
  Documented in the RUNBOOK.

## [0.3.0] — 2026-08-06

### Added

- **Font zoom**: Ctrl+wheel over the widget scales the whole UI
  (70–160%), persisted across restarts (D-012).
- **Layer peek**: tray "Pin above windows" check item and
  `qhud --peek` (relayed to the running instance) flip the widget
  above all windows and back — bind a GNOME custom shortcut to
  `~/.local/bin/qhud --peek`. Footer shows `pinned ·` while above.
- **Single-instance guard**: launching qhud twice no longer stacks a
  second widget (tauri-plugin-single-instance).

### Fixed

- First peek design (SIGUSR1) segfaulted the webview — WebKitGTK's
  JavaScriptCore reserves SIGUSR1 for thread suspension; signals are
  now documented as off-limits in this codebase (D-012).

## [0.2.0] — 2026-08-06

### Changed

- **Information architecture rebuilt around fact scope** (D-011, from
  operator feedback): 5h/7d quota windows are account facts and now
  render once per provider in a quota strip (freshest-snapshot rollup
  — max percent wins, since usage within a window only grows). Tiles
  show pane facts only (status + CTX + expanded detail) and gain a
  `@workspace` badge so identical labels are distinguishable. Top-bar
  summary simplified (quota lives in the strip).
- Payload schema v1 additive fields: `quotas[]`, `panes[].session`.
- README screenshots regenerated for the new layout.

## [0.1.4] — 2026-08-06

### Fixed

- **Real-mouse interaction was still dead on Ubuntu GNOME** while every
  synthetic test passed: Ubuntu's Desktop Icons NG (DING) extension
  window swallows real pointer input over the desktop layer, and
  XTEST-based verification bypasses Mutter's surface picking entirely
  — a methodology blind spot, now closed with compositor-path
  injection via the Mutter RemoteDesktop API (D-010). A/B proven:
  identical compositor-path clicks toggle selection with DING
  disabled and vanish with it enabled. Reference machine runs with
  DING disabled (its `~/Desktop` is empty); icon users: see RUNBOOK
  and the companion-extension backlog item.

### Added

- Permanent stderr interaction breadcrumbs (`qhud ui: …` via a
  `ui_event` command) — real-input behavior is now verifiable from
  logs on any machine.

### Changed

- `core:window:allow-set-title` capability removed again (debug
  beacons replaced by breadcrumbs).

## [0.1.3] — 2026-08-06

### Fixed

- **Tile selection (click-to-expand) never fired** (D-009): this
  WebKitGTK/X11 webview reliably delivers `pointerdown` but fails to
  synthesize `click` from the down/up pair, so the selection handler
  simply never ran. Selection now triggers on `pointerdown`
  (beacon-verified end-to-end: select → deselect → reselect with
  rendered state applied). localStorage was investigated and
  exonerated — writes work; the storage directory was missing only
  because the click handler had never executed. Persistence is now
  try/catch-wrapped and ordered after `render()` regardless, so
  storage can never gate the UI.

## [0.1.2] — 2026-08-05

### Fixed

- **Move, resize, and tile selection were dead in practice** (D-008).
  Four independent upstream quirks, each verified on-machine:
  compositor-side interactive move/resize (drag regions,
  `startResizeDragging`) no-ops for a keep-below XWayland window on
  GNOME; tao's invisible borderless-resize inset ate all pointer input
  within ~10px of the border — where the resize grip lived; WebKitGTK
  `screenX/Y` goes stale while the window moves; tao
  `outerPosition/outerSize` report a phantom ~37px frame. Geometry
  interaction is now fully self-driven: an rAF loop over the global
  `cursorPosition()` with DOM-derived grab metrics. Verified
  pixel-exact on both monitors.
- **Stale UI assets in rebuilds**: `tauri::generate_context!` does not
  register `../ui` with cargo's change tracking; `build.rs` now emits
  `cargo:rerun-if-changed=../ui`.
- **Window position/size lost on logout/kill**: the window-state
  plugin only persists on graceful exit; geometry is now checkpointed
  every 30 s from the poll loop.

### Changed

- Resize grip enlarged with an inner hit-zone that clears the tao edge
  inset; capabilities trimmed to exactly `cursor-position`,
  `set-position`, `set-size`, `window-state:default`.

## [0.1.1] — 2026-08-05

### Fixed

- **herdr rigs never went live**: v0.1.0 hardcoded the tmux polling
  source. qhud now builds its pane source through qmonster's own
  `build_tmux_source` factory, so `[mux] backend` (`auto` / `tmux` /
  `herdr`) means the same thing in both frontends (D-007).

### Added

- Widget-flavored `auto`: when qhud runs outside any mux pane (no
  herdr env inherited), it probes herdr first, then falls back to
  tmux.
- Payload schema v1 additive field `backend` ("herdr" | "tmux"),
  rendered in the footer (`live·herdr · poll 2s · …`).
- Live/demo transition logs on stderr with resolved backend and pane
  labels — greppable evidence for the TEST_PLAN checklist.

## [0.1.0] — 2026-08-05

First release — the smallest useful wedge.

### Added

- Desktop-layer widget window: keep-below + sticky + skip-taskbar via
  XWayland/EWMH (GNOME Wayland verified), frameless, transparent,
  drag-move, grip-resize, geometry persisted across restarts
  (`tauri-plugin-window-state`).
- qmonster observe bridge: links the qmonster crate at a pinned rev,
  polls `run_once_with_target` every 2 s with a no-write `NoopSink` +
  `SilentNotify`, shares `~/.qmonster/config/qmonster.toml` read-only.
- Widget UI ported from the reference mockup: pane tiles with status
  pills (active / done / wait / limit / stale / dead), CTX · 5H · 7D
  severity-banded gauges with reset countdowns, click-to-expand config
  chips (model / effort / flags / branch / cwd / mem / cost) and
  cross-pane conflict banner.
- Demo mode: mockup-parity payload with `DEMO` badge when no tmux
  server is reachable; live re-probe every 10 s.
- Tray icon (Show/Hide · Quit), best-effort.
- JSON payload contract schema v1 (`view.rs`) with unit tests.
- CI (fmt · clippy · test · build) and tag-driven release workflow
  (Linux x86_64 tarball + sha256 + build provenance attestation).
- Quetzalcoatl decision-doc set under `docs/`.
