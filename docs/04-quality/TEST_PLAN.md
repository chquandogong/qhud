<!-- qhud:languages -->
<p align="center">
  <a href="../i18n/ko/docs/04-quality/TEST_PLAN.md">한국어</a> · <strong>English</strong> · <a href="../i18n/zh-CN/docs/04-quality/TEST_PLAN.md">简体中文</a>
</p>
<!-- /qhud:languages -->

# TEST_PLAN

> Status: Windows provider panel checked on a development build · Date: 2026-12-06 · Owner: chquandogong

## Automated gates

CI runs on pushes to `main` and on pull requests; open a draft PR to
validate a `codex/**` branch. Ubuntu 24.04 uses the canonical pinned Git dependency and runs:

```bash
cargo fmt --all --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked --all-targets
node --test tests/*.test.cjs
cargo build --locked --release
```

Windows MSVC uses the scoped dependency patch through the build script:

```powershell
./scripts/Build-Windows.ps1 -Test -VisualStudioPath '<Visual Studio installation>'
git diff --exit-code -- Cargo.toml Cargo.lock
./tests/connect-account.test.ps1
```

CI also runs a separate Ubuntu `repository-integrity` job with Node 22:

```bash
node scripts/check-repository.mjs
```

It checks package/Tauri/lockfile version alignment, the byte-identical Korean
README copy, current release notes and installation examples, corresponding
English/Korean/Simplified Chinese documentation file sets and release-note
language links, and local Markdown link targets. For a documentation-only
change, run this command locally without compiling Rust; CI still runs all
jobs on the push or pull request.

`-Test` runs qhud Rust tests and then builds in the same dependency context.
Run the Node 22 frontend suite for provider status, account identity, model guidance and system metrics.
The script restores the canonical lockfile after Windows commands; Linux
builds do not require a sibling checkout or the Windows patch. Release
publication waits for both Ubuntu and Windows tests and builds to succeed.

2026-09-07: [CI 34117359064](https://github.com/chquandogong/qhud/actions/runs/34117359064)
passed on `1514e09`: Ubuntu fmt/clippy, **98/98 tests** and release build;
Windows **98/98 tests**, release build and canonical dependency-file check.
The local Windows script also passed 98/98 tests and the release build.

2026-09-11, v0.7.1 local Ubuntu gate: format and clippy clean, **127/127 Rust
tests**, **6/6 Node tests**, and release build passed in 2 m 08 s. This is local
tree evidence; the release workflow remains the publication record.

2026-09-07, Ubuntu re-verification of the published v0.6.0 Linux asset —
the pass v0.6.0 recorded as missing. The release tarball was downloaded,
its SHA-256 matched its sidecar, and that exact binary (installed to
`~/.local/bin/qhud`, hash-compared against the asset) was relaunched on
the reference machine. Environment: Ubuntu 24.04.3, GNOME Shell 46.0
Wayland, kernel 7.0.0-28, eDP-1 2560×1600 + HDMI-1 3840×2160 both at
scale 1, webkit2gtk 2.52.6, herdr 0.7.5, rustc 1.94.1. The same tree
also passed locally: fmt clean, clippy `-D warnings` clean, 98/98 tests,
and a release build in 6 m 21 s from the pinned Git dependency with no
sibling checkout.

## Unit coverage

Check one login with a Free workspace and a `self_serve_business_prolite` workspace. Expect one team usage row, no duplicate status row and separate Free usage. A different workspace ID must not inherit the Premium seat.

- `view.rs`: percent clamping/rounding, byte humanization, `~` folding,
  label truncation. (Full `PaneReport` construction is upstream-private;
  mapping is covered by the live checklist below.)
- Saved quota ownership after an account switch; local account rows with
  no running mux; scoped-only and extra-only snapshots after restart.
- Codex model pools preserve the model name, 5H/7D duration, usage and
  reset through both provider parsers and the account-row merge. Fixtures
  do not establish that a live account currently has those pools.
- System metric tests cover warm-up, counter resets, bounded/timestamped
  history, long-gap rate rejection and history-reset helpers, aggregate
  disk/network filtering, adapter selection and platform GPU parsers.
  `tests/system-metrics.test.cjs` covers
  null-versus-zero formatting, fixed history slots and adaptive rate scales.
  It also asserts the exact Codex plan badge strings Pro 100, Pro 200 and
  Pro 500, explicit-override precedence, and suppression of unknown wire values.
- About tests reject every link target except the named author and repository
  destinations; the version itself comes from Cargo build metadata.

## Manual verification checklist — system metrics and About

| Check | Action | Pass criteria — evidence date |
| --- | --- | --- |
| System diagnostic | Run `qhud --system-dump` | waits for two samples; prints system-only JSON; unavailable counters are null, not zero |
| History and details | Observe for 60 s; select each visible metric with pointer and keyboard | at most 30 ordered points; correct units/details; second selection closes |
| Hide/resume | Hide or minimize for more than 10 s, then show | old history and rate baselines are cleared; no resume spike |
| Optional GPU | Compare a supported adapter with an independent OS/driver counter | same adapter and comparable interval; unsupported GPU stays hidden |
| About | Open qhud name; test close paths and both links | embedded version is correct; focus returns; only homepage/repository open |

2026-09-11 on Ubuntu, the installed v0.7.1 build rendered CPU, memory, Intel
GPU, disk and network history. `--system-dump` measured the Intel Arc GPU at
24.8%; an independent i915 rc6-residency calculation over the same interval
also returned 24.8%. This verifies one Intel/i915 host, not every adapter or OS.

## Manual verification checklist — Ubuntu desktop layer

Run on the target machine after any window-layer change:

| Check                 | Command / action                                                                       | Pass criteria — evidence date                                                           |
| --------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Below + sticky + skip | `xprop -id $(xdotool search --class qhud \| tail -1) _NET_WM_STATE _NET_WM_DESKTOP` | all four states present; desktop `4294967295` — **passed 2026-09-07 on the published v0.6.0 asset** |
| Stays under windows   | drag any app over the widget                                                           | widget never raises                                                                    |
| Workspace pinned      | switch workspaces                                                                      | widget visible on all                                                                  |
| Cross-monitor move    | drag topbar to the other monitor                                                       | position persists after restart                                                        |
| Resize                | drag ◢ grip                                                                            | content reflows; persists after restart                                                |
| Local fallback        | stop the active tmux/herdr server                                                       | real accounts and dated quota remain; no example panes or `DEMO` badge                 |
| Real data by default  | `qhud --dump` and `qhud --demo --dump`                                                  | without the flag `source` is `live`/`local` with real panes; with it `source` is `demo` with the three mockup panes — **passed 2026-09-07** |
| Explicit demo         | launch `qhud --demo` after closing the existing instance                               | `DEMO` badge; tiles mirror the mockup                                                  |
| Live recovery         | start tmux + an AI CLI                                                                 | live data within ≤12 s (10 s re-probe + 2 s poll) — 2026-08-05                          |
| Live observation      | read the startup line in the widget's stderr                                            | `live via herdr` with a pane count and no pane labels — **passed 2026-09-07** (8 panes) |
| Every provider refreshes | `qhud --refresh-all`, then read the widget's stderr                                  | all three providers answer with no error; logs contain aggregate counts only and no account IDs or usage values |
| Pixels are painting   | `xwd -id <window> \| md5sum` twice, a few seconds apart                                 | the two hashes **differ** (the footer clock repaints every second) — **passed 2026-09-07**; identical hashes mean a frozen frame (D-017) |
| Frame guard is armed  | grep the widget's stderr for `frame guard armed`                                        | exactly one line per process start — **passed 2026-09-07**; its absence means the sampler failed and a freeze would go undetected |
| Visual parity         | compare with `docs/assets/widget-*.png`                                                | palette/tiles/gauges/pills match mockup                                                |
| GNOME overview        | open Activities / workspace gestures                                                   | ⏳ widget may appear as a window (accepted quirk R2); must return below afterwards     |
| Lock / unlock         | lock screen, unlock                                                                    | ⏳ still below + sticky (`xprop` re-check)                                             |
| Suspend / resume      | suspend, resume                                                                        | ⏳ same as lock/unlock                                                                 |
| Fullscreen app        | fullscreen a window on the widget's monitor                                            | ⏳ widget never bleeds through                                                         |
| Monitor hotplug       | unplug/replug the external monitor                                                     | ⏳ recoverable via tray → Reset position                                               |

⏳ rows were added from the Codex cross-validation (CV log) and are
pending their first on-machine verification pass. Two of them —
lock/unlock and suspend/resume — are exactly the display-sleep
conditions that trigger the D-017 freeze, which was found in the field
rather than by this checklist. Until they are run, the frame guard's
field tally is the only evidence for that path: **28 detections, 28
first-rung heals, 0 re-execs, 0 operator-visible incidents** over the
journal-captured window 2026-08-26 → 09-07.

2026-08-05 (D-008): click delivery, drag-move, and grip-resize
re-verified pixel-exact on both monitors with the self-driven geometry
implementation (synthetic-input evidence in DECISION_LOG D-008).

## Manual verification checklist — Windows and account usage

To verify five-minute refresh, enable it for each provider and leave the widget running. Record each account’s last successful time twice without pressing ⟳. Check personal and team rows independently, including when their percentages stay unchanged. A failed account must keep its older time. Stop and restart the Antigravity service and confirm that checking resumes.

On Windows, close Antigravity and leave qhud running with the five-minute setting enabled. After one interval, the Antigravity confirmation time should still match the last successful check. Press ⟳ and verify that **Manual check · email unverified** shows one set of quotas with a new time. Expand **Previous verified accounts** and check the saved emails, plans, usage and original times. While the app stays closed, wait through another interval and verify that the manual time remains unchanged. A newer email-verified desktop reading should restore the account view.

- Start the native WebView2 app, move and resize it, and verify the tray,
  existing-instance `--peek`, and explicit refresh controls.
- With no tmux/herdr backend, confirm zero panes and real account rows.
  Refresh results remain dated after restart; no mock usage is substituted.
- Shrink the window or use multiple account/model rows. Every quota and
  reset remains reachable by scrolling; pane and footer controls remain.
- Confirm readable model names and reset countdowns. Server-absent model
  limits remain absent; no zero-filled values or another account's usage.
- Verify that background CLI probes do not open console windows. Native
  Windows terminal-tab monitoring is outside the current supported scope.

- Test a returned reset count of zero and a response without that field. Verify that the former displays zero and the latter stays unavailable. Compare two logins sharing a Codex workspace and switch the native Antigravity account during a refresh. Only readings with matching ownership may appear.
- Refresh with both personal and team profiles. Check that each email groups its own rows with Personal first, including pending profiles. Check each workspace’s usage and reset times after restart.
- Check a web-confirmed Claude Free personal profile with no quota alongside a paid team. The personal row shows **Usage unavailable** without a gauge. A matching provider usage row takes precedence over the plan observation.
- Check Codex and Claude Standard/Premium seats, unknown seats and cycles, custom pricing, Free, status-only profiles and Google AI Pro in Korean. Verify one monthly-equivalent price, correct `m`/`y` suffixes, the unmarked monthly reference and starting-price details. Mismatched account, workspace or plan records must not supply a cycle. At narrow widths, check the suffix fits, the chip uses one blue fill, $500 spans 2.5 times $200 and the usage windows retain their separate gauges.

On 2026-11-25, a Windows development build recovered a Claude team profile previously connected to another email. A fresh team usage reading appeared after sign-in and the default personal profile remained ready. PowerShell 5.1 and 7 fixtures covered canceled sign-in, mismatched accounts and workspaces, ambiguous Codex workspaces and preservation of existing profiles. A separate Windows console test exercised the embedded helper with a simulated CLI. Frontend tests covered organization-scoped reset records, explicit zero, expired offers and provider-count precedence.

On 2026-11-23, a local Windows build showed personal and team rows together for Codex. For Claude, the same email displayed a personal Free row without a gauge and a separate paid team row with usage.

On 2026-11-24, a local Windows build displayed price chips on individual, team and Free account rows. A separate browser check using synthetic accounts at 361px and 394px window widths measured 64px for $200 and 160px for $500 at both widths.

The Windows pre-release widget’s accessibility tree exposed the confirmed annual team price, the monthly Google price in won and a single unmarked monthly reference for teams with an unknown cycle. The final desktop capture showed the Windows lock screen. A separate Chromium test with synthetic accounts confirmed suffix readability and a single blue fill at 320px, 394px and 548px. At 320px the $200 and $500 widths were 58px and 145px. At 394px and 548px they were 64px and 160px.

In the development build tested on 2026-11-23, 187 Rust tests and 50 Node tests passed. In the native WebView2 widget, opening **Supported models** for a saved Codex Standard team seat displayed model examples, workspace constraints and the guide date. The row still showed that the profile needed to connect. This check covered the guide and pending status. The account’s live usage and individual model permissions still require a signed-in check.

2026-10-02, post-publication Windows visual verification of the published
v0.7.4 asset: the downloaded `qhud-v0.7.4-windows-x86_64.zip` matched SHA-256
`d1c5bcbd7177075fcf00d48cd1d9a2239f8415f97b3ec945eaeeaa59a3a098cf`,
and the extracted executable reported version 0.7.4. The native WebView2 build
ran in isolated `--demo` mode with synthetic values, fresh, isolated provider
and configuration homes, and a fresh 100% zoom profile. At default zoom the
CPU/MEM/GPU/DISK/NET strip did not overlap at the verified 394-pixel normal and
361-pixel narrow window widths. Three retained 394×522 images—compact,
expanded, and About—were recorded with Windows Graphics Capture; About showed
v0.7.4 plus the homepage and GitHub links. No live account was used. This pass
did not verify link activation, move/resize persistence, tray, `--peek`,
refresh, or background CLI behavior.

2026-10-01, post-publication Windows verification of the published v0.7.3
asset: the downloaded `qhud-v0.7.3-windows-x86_64.zip` matched SHA-256
`d6268bfd696e2a9c8b17d77a6590bfb11df18d73498e9d96f627998114183d4f`.
The extracted executable reported version 0.7.3. With a live Codex account
reporting the raw plan value `pro`, the widget displayed **Pro 200**. About
displayed v0.7.3, and the native WebView2 widget displayed CPU, memory, GPU,
disk and network metrics. A private local screenshot was inspected to confirm
the rendered result and then deleted; no live-account screenshot is retained.

Local Windows v0.6.0 display, account email, per-model/reset rows, explicit
Codex refresh and the actual app-server fallback were verified after install.
Installed executable SHA-256:
`3D688DB2F90E6D4780C0F016CB0CED1572189AC83FC1658F73A6688D1477F9FF`.
This identifies the local MSVC build, not the separate GitHub release artifact.

The final tag `v0.6.0` (`cfdd850`) passed
[main CI](https://github.com/chquandogong/qhud/actions/runs/34127575130) and
[Release](https://github.com/chquandogong/qhud/actions/runs/34127575141).
Both published archives were downloaded and matched their SHA-256 files.
The published Windows executable was installed; its SHA-256 is
`1233E4E7D58B8E6A0C855D3B528C7810FFD99DA476509F9C19509A3B5F094917`.
The installed published process responds and emits its account rows. Its final
compositor screenshot is pending because the Windows session entered the lock
screen; the earlier local-build visual check remains the direct pixel evidence.

## Ubuntu input-verification protocol (mandatory since D-010)

**XTEST (xdotool) alone is inadmissible for interaction claims** — it
injects inside XWayland and bypasses Mutter's surface picking, which
is exactly where real input was being stolen (D-010). Any "interaction
works" claim requires **compositor-path injection**: Mutter
RemoteDesktop absolute-pointer clicks (see the `rd_abs_click.py`
technique recorded in D-010) or a human hand, confirmed via the
`qhud ui:` stderr breadcrumbs.

2026-08-06 (D-010, v0.1.4): compositor-path selection toggle
round-trip verified (`sel:none:-` → `sel:wC:p3:R`) with DING disabled;
identical clicks vanish with DING enabled (A/B).

## Non-regression invariants

- No file under `~/.qmonster` is created/modified by qhud (R5):
  `find ~/.qmonster -newer /tmp/mark` after a 10-minute run ⇒ only
  TUI-attributable files.
- On Linux, pointer selection and drag/resize work through compositor-delivered
  input; system-metric buttons also activate with Enter or
  Space after Tab, and closing About restores focus to its trigger.
