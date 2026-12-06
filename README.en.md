<!-- qhud:languages -->
<p align="center">
  <a href="README.md">한국어</a> · <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
</p>
<!-- /qhud:languages -->

<p align="center">
  <img src="docs/assets/qhud-banner.svg" alt="qhud — AI usage, resets, and sessions at a glance" width="100%">
</p>

<p align="center">
  A quiet desktop companion for <strong>Claude Code, Codex, and Antigravity</strong>.<br>
  See account usage, reset times, and supported terminal sessions in one place.
</p>

<p align="center">
  <a href="https://github.com/chquandogong/qhud/releases/latest"><img src="https://img.shields.io/github/v/release/chquandogong/qhud?style=flat-square&color=28a99e" alt="Latest release"></a>
  <a href="https://github.com/chquandogong/qhud/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/chquandogong/qhud/ci.yml?branch=main&style=flat-square&label=build" alt="Ubuntu and Windows build status"></a>
  <img src="https://img.shields.io/badge/platforms-Linux%20%7C%20Windows-52677d?style=flat-square" alt="Linux and Windows">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-52677d?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="#install">Download</a> · <a href="docs/GUIDE.md">User guide</a> · <a href="docs/README.md">Documentation</a> · <a href="https://github.com/chquandogong/qhud/wiki">GitHub Wiki</a> · <a href="CONTRIBUTING.md">Contribute</a>
</p>

---

## One view for your AI work

qhud brings account quotas and session signals out of separate command-line
interfaces and into a small desktop widget. It uses the observation pipeline
from [qmonster](https://github.com/chquandogong/qmonster), with a Rust/Tauri
backend and a lightweight webview. No Node.js or npm is required to build it.

| See | What you get |
| --- | --- |
| **Usage and resets** | Account windows, model-specific pools when available, reset countdowns, and exact reset timestamps. |
| **Account context** | Separate account/workspace rows and dated snapshots after restart. Codex displays an email from its local login when available; an operator label overrides it, and an unavailable email falls back to the account ID. |
| **Connections and plans** | Expand a provider to see its connection status. Personal and team usage are grouped by email. A verified Claude personal Free plan shows “Usage unavailable” when no quota is reported. Select a recognized plan to open its model guide. |
| **Monthly plan prices** | A single amount shows the monthly list price or its annual-plan equivalent. `m` marks monthly billing and `y` marks annual billing. The Korean UI shows Google AI Pro in won. |
| **Session activity** | On supported Linux setups: status, context pressure, model, effort, branch, working directory, and conflict indicators. |
| **Freshness** | Local data updates every 2 seconds. Enable five-minute provider checks or use ⟳ to read usage on demand. |
| **System usage and About** | A quiet CPU, memory, optional GPU, disk and network history strip; select a metric for detail. About shows the build version, maker Chenghao Quan and [homepage](https://chquandogong.github.io/CHENGHAO-QUAN/). |

## A compact view, with room for detail

<table>
  <tr>
    <td align="center"><img src="docs/assets/widget-compact.png" width="260" alt="Native Linux build in demo mode: provider usage, session tiles and the bottom system strip"><br><sub>Compact session overview</sub></td>
    <td align="center"><img src="docs/assets/widget-expanded.png" width="260" alt="Native Linux build in demo mode with an expanded session and its conflict details"><br><sub>Details when you need them</sub></td>
    <td align="center"><img src="docs/assets/widget-about.png" width="260" alt="Native Linux build showing the About dialog with version, author, homepage and GitHub links"><br><sub>About</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/assets/widget-windows-compact.png" width="260" alt="Published qhud v0.7.4 running natively on Windows in isolated demo mode: provider usage, session tiles and the bottom system strip"><br><sub>Windows · Compact session overview</sub></td>
    <td align="center"><img src="docs/assets/widget-windows-expanded.png" width="260" alt="Published qhud v0.7.4 running natively on Windows in isolated demo mode with an expanded session"><br><sub>Windows · Expanded detail</sub></td>
    <td align="center"><img src="docs/assets/widget-windows-about.png" width="260" alt="Published qhud v0.7.4 running natively on Windows with the About dialog showing its version, author, homepage and GitHub links"><br><sub>Windows · About</sub></td>
  </tr>
</table>

*The first row is the native Linux build of `main` after v0.7.3 in `--demo` at
the default zoom (600×880 window, rendered with WebKitGTK under Xvfb on Ubuntu
24.04). The second row is the published v0.7.4 Windows WebView2 build captured
at 394×522 with Windows Graphics Capture and a fresh default-zoom profile. Both
runs use synthetic values; the Windows run also used fresh, isolated
provider/config homes. Neither row contains a live account. The actual account
layout and available model windows depend on the provider, login, and platform.*

## Platform support

| Capability | Linux x86_64 | Windows x64 |
| --- | --- | --- |
| Native desktop widget | GTK / WebKitGTK | WebView2; no WSL required |
| Account usage and reset times | Supported | Supported |
| Multiple signed-in config directories | Supported | Supported |
| Terminal-pane observation | tmux / herdr | Native Windows terminal tabs are not supported |
| Desktop integration | Reference: Ubuntu 24.04, GNOME/Wayland through XWayland | Native window and tray; Linux desktop-layer behavior is not guaranteed |
| Distribution | Portable `.tar.gz` | Portable `.zip` |

Other Linux desktops are best effort. No macOS package is published.
Without a supported multiplexer, qhud shows real local accounts and zero panes.
Example data is available only with `--demo`.

## Install

**Current release: [v0.8.6](https://github.com/chquandogong/qhud/releases/tag/v0.8.6).**
Both platform build/test jobs gate publication. Each archive has a SHA-256 file.

| Download | Verify |
| --- | --- |
| [Windows x64 ZIP](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-windows-x86_64.zip) | [SHA-256](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-windows-x86_64.zip.sha256) |
| [Linux x86_64 tarball](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-linux-x86_64.tar.gz) | [SHA-256](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-linux-x86_64.tar.gz.sha256) |

In v0.8.6, select ⟳ to check Antigravity quota after closing its Windows app. The widget shows one manual reading with its own confirmation time. Expand the history to see earlier readings with verified emails. [v0.8.6 release notes](docs/05-ops/releases/v0.8.6.md)

Archives published by the current release workflow also carry GitHub build
provenance. With GitHub CLI, substitute the path of the archive you downloaded;
verify the archive itself, not its `.sha256` sidecar.

```sh
gh attestation verify ./qhud-vX.Y.Z-linux-x86_64.tar.gz --repo chquandogong/qhud
```

Releases after v0.7.2 also include a CycloneDX SBOM,
`qhud-vX.Y.Z-sbom.cdx.json`, with a `.sha256` file and its own attestation.
[Verify the SBOM →](docs/GUIDE.md)

### Windows

Extract the ZIP and run `qhud.exe` inside its versioned directory. Microsoft
Edge WebView2 Runtime is required. The portable package does not register
shortcuts or automatic startup. See the [Windows guide](docs/05-ops/WINDOWS.md)
for prerequisites, source builds, and configuration.

### Linux

After downloading the archive and its SHA-256 file into the same directory:

```sh
sha256sum -c qhud-v0.8.6-linux-x86_64.tar.gz.sha256
tar -xzf qhud-v0.8.6-linux-x86_64.tar.gz
install -Dm755 qhud-v0.8.6-linux-x86_64/qhud "$HOME/.local/bin/qhud"
"$HOME/.local/bin/qhud"
```

Runtime dependencies on Ubuntu 24.04 include `libwebkit2gtk-4.1-0`,
`libgtk-3-0`, and `libayatana-appindicator3-1` for the tray.
[Source builds and GNOME autostart →](docs/05-ops/RUNBOOK.md)

## Everyday use

- **Move and resize:** drag the header or footer; use the corner grip to resize.
- **Inspect:** select an account row or session tile; hover a gauge for its exact reset time.
- **Refresh usage.** Use ⟳ in the title bar for all providers or the ⟳ beside a single provider.
- **Five-minute refresh.** Select **Auto off** beside Codex, Claude or Antigravity to enable **Auto 5m** for that provider. Each account shows its last successful reading. On Windows, Antigravity checks automatically while the desktop app is running. With it closed, select ⟳ to query the signed-in standalone CLI.
- **Connect another account.** Register its Codex or Claude personal/team profile, run the bundled PowerShell helper, then refresh that provider. [Windows profiles](docs/GUIDE.md#windows-personal-and-team-profiles)
- **Reconnect on Windows.** Select **Sign in again** on an expired account row, or **Sign in to this account** if an isolated profile shows another account or organization. qhud checks the email and workspace before applying the new login and fetching usage.
- **Peek:** use the tray's *Pin above windows* action.
- **Quit:** choose *Quit qhud* from the tray.

For an **already running** widget, the equivalent shortcuts are:

```sh
qhud --refresh-all
qhud --peek
```

[Commands, account setup, and troubleshooting →](docs/GUIDE.md)

## Understand the numbers

A percentage belongs to an **account and a time window**. Model-specific
limits, including Spark 5H/7D, appear only when the provider returns them for
that login. Missing limits are never filled with invented zeros, and an
account's saved usage is not reused under another account's name.

Saved readings carry their age. A remaining reset time is a countdown;
hovering a gauge reveals the exact date and time. Local observation does not
make provider API requests. The installed Claude Code CLI checks its signed-in account. A Codex workspace check may use an existing access token. The provider CLI manages token renewal. The standalone Antigravity CLI (1.5.22 or later) can check the saved Google login’s quota without opening the desktop app. Its reply omits the email, so qhud shows one current reading under **Manual check · email unverified**. Expand **Previous verified accounts** for earlier email-bound readings.

Reset credits count the manual resets available. When the usage response omits that count, Claude can show a dated observation from its Usage page. Expand the badge to see the types, counts and expiry times. Expired credits drop out of the total. The countdown beside a usage bar shows when that window resets automatically.

Account settings stay outside the repository. See the
[configuration and data guide](docs/GUIDE.md#configuration-and-local-data).

## Explore the documentation

Every document, including design decisions and historical records, is available
in English, Korean, and Simplified Chinese.

| Start here | Go deeper |
| --- | --- |
| [User guide](docs/GUIDE.md) | [Architecture](docs/03-spec/ARCHITECTURE.md) |
| [Windows setup](docs/05-ops/WINDOWS.md) · [Linux operations](docs/05-ops/RUNBOOK.md) | [Specification](docs/03-spec/SPEC.md) · [Decision log](docs/02-decisions/DECISION_LOG.md) |
| [Contributing](CONTRIBUTING.md) | [Test plan](docs/04-quality/TEST_PLAN.md) · [Risk register](docs/04-quality/RISK_REGISTER.md) |
| [Changelog](CHANGELOG.md) | [Complete documentation index](docs/README.md) |
| [Repository operations](docs/05-ops/REPOSITORY.md) | [Security policy](SECURITY.md) · [Support](SUPPORT.md) |

## Work with this repository

Use the [issue forms](https://github.com/chquandogong/qhud/issues/new/choose)
for bugs and scoped proposals, and a pull request for changes to `main`.
Required Linux, Windows, documentation, dependency-review, and CodeQL checks
must pass before merge. The [contribution guide](CONTRIBUTING.md) explains what
to include in a report or PR; the [repository operations guide](docs/05-ops/REPOSITORY.md)
explains the protected branch, release tags, security workflow, and how the
policy adapts to a solo private, team private, or public repository. Report a
vulnerability through [private vulnerability reporting](SECURITY.md), not a
public issue.

## Contribute

Bug reports, documentation corrections, and translation improvements are
welcome in **English, 한국어, or 简体中文**. Start with the
[contribution guide](CONTRIBUTING.md) or [open an issue](https://github.com/chquandogong/qhud/issues/new/choose).

qhud is an independent project and is not affiliated with Anthropic, OpenAI,
or Google. Provider names identify compatible tools.

[MIT License](LICENSE) · Built on [qmonster](https://github.com/chquandogong/qmonster)
