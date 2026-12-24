<!-- qhud:languages -->
<p align="center">
  <a href="i18n/ko/docs/README.md">한국어</a> · <strong>English</strong> · <a href="i18n/zh-CN/docs/README.md">简体中文</a>
</p>
<!-- /qhud:languages -->

# Documentation


qhud's complete documentation is available in all three languages, from first
installation to architecture, decisions, and release history.

Codex Business now shows one row for a connected team workspace. Personal Free usage stays separate. [v0.8.7 release notes](05-ops/releases/v0.8.7.md)

## Start using qhud

| Document | What it covers |
| --- | --- |
| [Project introduction](../README.en.md) | Features, screenshots, platform support, and downloads. |
| [User guide](GUIDE.md) | Usage/reset semantics, commands, multiple accounts, configuration, and troubleshooting. |
| [Windows setup](05-ops/WINDOWS.md) | WebView2 requirements, portable installation, and native MSVC builds. |
| [Operations runbook](05-ops/RUNBOOK.md) | Linux setup, GNOME integration, diagnostics, and release procedure. |
| [Repository operations](05-ops/REPOSITORY.md) | Protected branches/tags, required checks, security triage, releases, and solo/team/public policy. |
| [Contributing](../CONTRIBUTING.md) | Bug reports, development checks, translations, and pull requests. |
| [Security policy](../SECURITY.md) · [Support](../SUPPORT.md) | Private vulnerability reporting and support routes. |
| [Changelog](../CHANGELOG.md) | Version-by-version changes and dated verification notes. |

## Understand the implementation

| Document | What it covers |
| --- | --- |
| [Project dashboard](00-overview/DASHBOARD.md) | Current release, dated evidence, open verification, and backlog. |
| [Project brief](00-overview/PROJECT_BRIEF.md) | Purpose, supported scope, requirements, and non-goals. |
| [Specification](03-spec/SPEC.md) | Requirements, CLI flags, environment variables, and payload contract. |
| [Architecture](03-spec/ARCHITECTURE.md) | Data flow, modules, identity, provider fetch paths, and platform boundaries. |
| [Decision log](02-decisions/DECISION_LOG.md) | Design decisions and the evidence behind them. |
| [Test plan](04-quality/TEST_PLAN.md) | Automated checks and dated desktop verification. |
| [Risk register](04-quality/RISK_REGISTER.md) | Known risks, mitigations, and observed failures. |
| [Assumptions](01-discovery/ASSUMPTIONS.md) | Current premises and their verification status. |

## Explore the project history

These documents preserve dated research and decisions. An early proposal or
old verification gap is a historical statement, not necessarily the current
product behavior. Start with the specification and dashboard for the current state.

| Document | Record |
| --- | --- |
| [Office hours](01-discovery/OFFICE_HOURS.md) | Initial problem framing and discussion. |
| [Research notes](01-discovery/RESEARCH_NOTES.md) | Early technical references and observations. |
| [Feasibility report](01-discovery/FEASIBILITY_REPORT.md) | Initial implementation options and feasibility. |
| [Alternatives](02-decisions/ALTERNATIVES.md) | Approaches considered and tradeoffs. |
| [Cross-validation log](02-decisions/CROSS_VALIDATION_LOG.md) | External review and adopted changes. |
| [Retrospective](05-ops/RETRO.md) | Lessons recorded through development. |
| [v0.6.0 release notes](05-ops/releases/v0.6.0.md) | Native Windows support and quota/reset fixes. |
| [v0.6.1 release notes](05-ops/releases/v0.6.1.md) | Documentation rewrite and Ubuntu verification. |
| [v0.6.2 release notes](05-ops/releases/v0.6.2.md) | Automatic Codex email display from local login data. |
| [v0.7.0 release notes](05-ops/releases/v0.7.0.md) | Subtle system usage history, conditional GPU measurement, and About. |
| [v0.7.1 release notes](05-ops/releases/v0.7.1.md) | Intel GPU measurement on Linux through idle-residency counters. |
| [v0.7.2 release notes](05-ops/releases/v0.7.2.md) | Reset countdown kept when a pane reading has none; first release with the post-v0.7.1 security work. |
| [v0.7.3 release notes](05-ops/releases/v0.7.3.md) | Automatic Pro 100/200/500 plan names and the security, dependency, release-workflow, and translation work after v0.7.2. |
| [v0.7.4 release notes](05-ops/releases/v0.7.4.md) | Narrow system-strip fix, Tauri 2.12.1, `sysinfo` 0.38.4 and Rust 1.90 as the declared minimum. |
| [v0.8.0 release notes](05-ops/releases/v0.8.0.md) | Connection status, multiple accounts, reset credits, and the supported-model guide. |
| [v0.8.1 release notes](05-ops/releases/v0.8.1.md) | Personal and team rows grouped by email, and the Claude Free usage state. |
| [v0.8.2 release notes](05-ops/releases/v0.8.2.md) | Monthly list-price chips and published team-seat ranges. |
| [v0.8.3 release notes](05-ops/releases/v0.8.3.md) | Single monthly prices, billing cycle indicators and Korean Google AI Pro prices. |
| [v0.8.4 release notes](05-ops/releases/v0.8.4.md) | Windows sign-in for the selected account and workspace, and dated Claude reset credits. |
| [v0.8.6 release notes](05-ops/releases/v0.8.6.md) | Manual Antigravity checks with the Windows app closed and a single current reading above verified account history. |
| [v0.8.7 release notes](05-ops/releases/v0.8.7.md) | Codex Business now shows one row for a connected team workspace. Personal Free usage stays separate. |
| [v0.8.5 release notes](05-ops/releases/v0.8.5.md) | Five-minute usage checks, account-specific timestamps and provider-managed session renewal. |

## Languages and source fidelity

The repository opens in Korean through `README.md`; English is available in
`README.en.md`, and `README.ko.md` remains a matching Korean copy for existing
links. Other English pages keep their original paths. Korean and Chinese mirrors
preserve those paths inside their language directories. Every page links to its
counterparts; translated headings retain anchors for source-document links.

Translations include the entire document, not only an overview. Command blocks,
API/schema identifiers, requirement/decision IDs, dates, and verification values
are preserved. The [MIT license](../LICENSE) remains in its original English text.

For a correction, open an [issue](https://github.com/chquandogong/qhud/issues/new/choose)
or follow the [contribution guide](../CONTRIBUTING.md). All three languages are welcome.
