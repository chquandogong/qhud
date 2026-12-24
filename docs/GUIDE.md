<!-- qhud:languages -->
<p align="center">
  <a href="i18n/ko/docs/GUIDE.md">한국어</a> · <strong>English</strong> · <a href="i18n/zh-CN/docs/GUIDE.md">简体中文</a>
</p>
<!-- /qhud:languages -->

# User guide

A practical guide to installing qhud, connecting existing CLI accounts, and
reading usage without confusing a saved snapshot with a current response.

## Install and start

Choose the Windows ZIP or Linux tarball from
[Releases](https://github.com/chquandogong/qhud/releases/latest). Each archive
contains a versioned directory and comes with a separate SHA-256 file.

| Platform | Start | Requirements |
| --- | --- | --- |
| Windows x64 | Extract the ZIP; run `qhud.exe` inside the extracted directory. | Microsoft Edge WebView2 Runtime. See [Windows setup](05-ops/WINDOWS.md). |
| Linux x86_64 | Extract the tarball; install the binary inside its versioned directory. | GTK/WebKitGTK; Ubuntu 24.04 is the reference system. See [Linux operations](05-ops/RUNBOOK.md). |

For Linux v0.8.7, after downloading both files:

```sh
sha256sum -c qhud-v0.8.7-linux-x86_64.tar.gz.sha256
tar -xzf qhud-v0.8.7-linux-x86_64.tar.gz
install -Dm755 qhud-v0.8.7-linux-x86_64/qhud "$HOME/.local/bin/qhud"
"$HOME/.local/bin/qhud"
```

For a Windows download, compare the displayed digest with the `.sha256` file:

```powershell
Get-FileHash -Algorithm SHA256 .\qhud-v0.8.7-windows-x86_64.zip
Get-Content .\qhud-v0.8.7-windows-x86_64.zip.sha256
```

Archives published by the current release workflow also carry GitHub build
provenance. Install GitHub CLI, substitute the exact downloaded filename, and
verify the archive itself rather than the `.sha256` sidecar:

```sh
gh attestation verify ./qhud-vX.Y.Z-linux-x86_64.tar.gz --repo chquandogong/qhud
```

```powershell
gh attestation verify .\qhud-vX.Y.Z-windows-x86_64.zip --repo chquandogong/qhud
```

The checksum detects transfer damage or replacement relative to its sidecar;
the attestation verifies that GitHub Actions built the archive for this
repository. A release created before attestations were enabled will not verify.

Releases after v0.7.2 also carry a CycloneDX 1.5 JSON software bill of
materials, `qhud-vX.Y.Z-sbom.cdx.json`, with its own `.sha256` sidecar and
build-provenance attestation. The release workflow generates it from the
tagged source and its locked `Cargo.lock` for every target platform, so it
lists the Rust crates of both the Linux and Windows builds; the frontend is
qhud's own HTML, CSS, and JavaScript and has no third-party packages. Local
build paths are removed before publication. Verify the SBOM itself (on
Windows, compare `Get-FileHash` with the sidecar as above):

```sh
sha256sum -c qhud-vX.Y.Z-sbom.cdx.json.sha256
gh attestation verify ./qhud-vX.Y.Z-sbom.cdx.json --repo chquandogong/qhud
```

For Codex and Claude Code, sign in through the provider CLI. For Antigravity on Windows, open the signed-in desktop app for automatic checks. For an on-demand check with the app closed, install the official standalone `agy` CLI (1.5.22 or later) and sign in to Google through it. Start qhud and press the provider’s ⟳ to fetch usage. The portable packages do not register shortcuts or automatic startup.

## Read the widget

Each provider groups rows by **email address**.
Under an address, **Personal** comes before **Team**. Each workspace or
organization keeps its own plan, usage windows and reset times. Configured
profiles awaiting a connection appear under the same address.

**Monthly price chip**

Each chip shows one monthly amount. The blue fill measures $200 per unit, so $100 fills half a unit, $500 fills 2.5 and Free has an empty track. For plans offering both billing cycles, a verified monthly subscription shows `m` and a verified annual subscription shows `y` alongside the annual price divided by twelve. If the cycle is unknown, the chip shows the published monthly rate without a suffix. A paid plan offered only monthly can show `m` from its published terms. The 5H and 7D bars continue to show quota usage.

Codex Business and Claude Team prices are per seat. For example, Standard shows **$25 m** with monthly billing or **$20 y** with annual billing. Premium shows **$125 m** or **$100 y**. If the seat type is unspecified, a plus sign marks the public starting price, such as **$25+**. A recognized discounted or special Claude Team seat shows **Price unknown** when its rate is unavailable. Expand the row for the published seat rates. The Claude **Max 5x** label describes the member’s usage grade. List prices were reviewed on **2026-11-24**.
The local `accounts.json` registry keeps dated billing-page observations in `billing_cycles`. A record applies only to the matching provider, email, workspace and plan. A separate connection-status row without a recognized plan can omit the price chip. Plans with custom pricing have no public dollar amount.

To record a cycle you have checked in a billing portal, add an entry to the top-level `billing_cycles` array in your existing registry. For a Codex Business team, use `provider` = `codex`, `plan` = `business` and the Codex workspace ID as `workspace_id`. For Claude Team, use `claude`, `team` and the organization ID. For Google AI Pro, use `agy`, `google ai pro` and the account email as `workspace_id`. Set `email` to the subscription login, `cycle` to `monthly` or `annual`, and `verified_at_ms` to the observation time in Unix milliseconds.

The following example contains a synthetic account. Replace the example values with your verified subscription details and merge the entry into your existing `billing_cycles` array, preserving your other settings. qhud reads this local record. It does not retrieve invoices.

```json
{
  "billing_cycles": [
    {
      "provider": "codex",
      "email": "member@example.com",
      "workspace_id": "ws-example",
      "plan": "business",
      "cycle": "annual",
      "verified_at_ms": 1795478400000
    }
  ]
}
```

[ChatGPT Pro prices](https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers) ·
[ChatGPT Business seats](https://help.openai.com/en/articles/8792828-chatgpt-business-overview) ·
[Claude Team seats](https://support.claude.com/en/articles/9266767-what-is-the-team-plan)

In the Korean UI, Google AI Pro shows **₩29,000 m** for confirmed monthly billing or **₩24,167 y** for confirmed annual billing (₩290,000 a year). The fill uses the US monthly equivalent for the same cycle. English and Chinese use US list prices. [Google One Korea](https://one.google.com/about/plans?hl=ko&gl=KR) · [Google One US](https://one.google.com/about/google-ai-plans/?gl=US) · [Claude pricing](https://claude.com/pricing)

- **5H / 7D** describe the window duration, not the time left until reset.
- **The time at the right** is the remaining time until reset. Hover for the exact local date and time.
- **Model names** distinguish separate quota pools. They appear only when the provider supplies them.
- **A snapshot age** identifies stored usage. Restarting qhud does not turn an old reading into a fresh response.
- **Zero panes** means no supported terminal source is available. Account usage can still be shown.

A missing model quota is not the same as zero usage. For example, Spark 5H/7D
is displayed only if the current Codex account's response contains those limits.
Refreshing another account does not establish the limits for the active account.

The **Reset credits** badge on a Codex account shows `rateLimitResetCredits.availableCount` from its last usage snapshot. A reported `0` is valid. A missing count stays unknown.

**Claude limit resets.** Open **Settings → Usage → Limit resets** in the relevant Claude organization. When the usage feed omits a count, qhud can show what you last saw on that screen. Expand the badge to see each offer's type, count, local expiry and the observation time. Each offer drops out of the total at expiry. If you use a reset in Claude, update the local observation to reflect the new balance. [Claude's guide to limit resets](https://support.claude.com/en/articles/17007452-what-is-a-limit-reset)

In `accounts.json`, add an entry to `claude_reset_observations` with the member's `email`, Claude `org_id`, `observed_at_ms` and an `offers` array. Each offer has a `kind` (`full`, `fable`, `five_hour` or `weekly`), positive `count` and `expires_at_ms`. Both timestamps use Unix milliseconds. For a screen that explicitly reports zero, save a newer observation with `offers: []`. The newest matching observation applies only to that member and organization.

Claude's legacy personal `claude_max` metadata with
`default_claude_max_20x` is displayed as **Ultra**, following the
[official Max 20x rename](https://support.claude.com/en/articles/17728952-what-is-the-ultra-plan).
The `default_claude_max_5x` tier displays as **Max 5x**. For Team/Enterprise,
the primary badge shows the member's explicit user usage grade: **Max 5x** or
**Ultra** for those two known tiers. The separate personal/team scope and
expanded **Organization plan: Team/Enterprise** preserve the actual organization
plan. An organization's tier never substitutes for an unknown member tier;
without a recognized user grade, the badge retains Team/Enterprise. Explicit
plan overrides still win. Exact `claude_ultra` or `ultra` metadata also displays
as Ultra; unknown organization values are not guessed. An absent 5H limit stays
absent, including when a fresh Ultra response no longer supplies that window.

Select **Supported models** next to a recognized plan or seat badge to expand
the provider guidance. This is an official-plan reference reviewed on
**2026-11-23**, not a live check of that account's model access or remaining
quota. Check the signed-in account and workspace in the provider's own picker:

- **Codex:** run `/model` in Codex CLI. Available models depend on the account,
  workspace permissions, and client version; a Team/Business plan name alone
  does not establish a member's seat type. See [official Codex models](https://developers.openai.com/codex/models).
- **Claude Code:** run `/model` in the terminal or Claude Desktop's Code tab.
  Max and Ultra plans and Team Premium seats include Fable usage within their
  limits. Team Standard seats require usage credits for Fable. When Claude Code
  reports the member’s seat for the same organization, qhud uses it in the model
  guide. **Max 5x** describes the member’s usage grade.
  See [Claude Code model configuration](https://code.claude.com/docs/en/model-config)
  and [Fable eligibility and limits](https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan).
- **Antigravity:** use its model picker. Paid Google AI Pro and trial
  subscriptions can have different model access; some models require a paid
  subscription or a qualifying trial. Work accounts follow their organization's
  access rules, including administrator approval for partner models. See
  [Antigravity plans and model conditions](https://antigravity.google/pricing).

On supported Linux setups, session tiles add status, context pressure, model,
effort, branch, working directory, and conflict indicators. Windows Terminal,
PowerShell, and WezTerm tabs are not observed natively by this release.

## System usage and About

The small bottom strip samples every 2 seconds and keeps up to 30 points from
roughly the last 60 seconds. Select CPU, MEM, GPU, DISK or NET to open its details.
Select the same metric again to close the panel, or another metric to switch it.
CPU, memory and GPU use a fixed 0–100% scale; disk and network graphs show
read + write or receive + send throughput with a scale that follows recent traffic.
Hover a metric for its current values. Keyboard users can Tab to a metric and
press Enter or Space.

| Metric | What it measures |
| --- | --- |
| CPU | Total CPU utilization across logical processors. |
| MEM | Used physical memory / total physical memory; the details show byte capacities. |
| GPU | One supported adapter, chosen by the busiest valid initial sample and retained for that sampling session. Windows reports the busiest engine after combining process instances of that engine. |
| DISK | Aggregate physical-disk read/write speed in bytes per second, excluding duplicate partition/stacked-device I/O. Details show used/total capacity of mounted local disk volumes, deduplicated by volume; capacity refreshes every 30 seconds. |
| NET | Aggregate receive/send speed on non-loopback interfaces with usable IP addresses. Linux also filters interfaces whose operational state is down. VPN/virtual and physical interfaces can count the same traffic more than once; this is not an ISP bandwidth meter. |

GPU measurement is conditional on the device and driver: Windows uses WDDM GPU
Engine counters; Linux supports AMD's available busy-percent sysfs value, Intel's
i915/xe idle-residency counters read as their complement, and NVIDIA through an
installed NVML library. Linux can show VRAM usage when the selected
provider supplies it; Windows does not currently report VRAM. Unsupported GPUs are
hidden. If a previously supported reading fails, the column remains with a gap.
The first CPU/rate sample, counter resets and unavailable readings show `--` or a
gap, never a fabricated zero. A valid idle sample is zero.

System sampling pauses when the window is hidden or minimized. Showing it again
starts a new history and warms up rate counters. A long sampling gap also resets
the baseline. History stays in memory; system sampling does not scan processes,
launch monitoring commands, read account credentials or send telemetry. `--demo`
uses clearly identified synthetic system values.

Click **qhud** at the top left to open About. It shows the version embedded in the
running build, maker **Chenghao Quan (chquandogong)** and the
[maker's homepage](https://chquandogong.github.io/CHENGHAO-QUAN/).
Close with ×, Escape or a click outside the panel. For a local system-only JSON
diagnostic, run `qhud --system-dump`; it waits for two samples and exits without
loading account information or opening the widget.

## Controls and commands

Drag the header/footer to move the widget, use the corner grip to resize, and
Ctrl+wheel to change zoom. Select an account or tile to expand its details.
The tray provides *Pin above windows* and *Quit qhud*.

These commands target an **already running** instance:

| Command | Action |
| --- | --- |
| `qhud --peek` | Toggle pinned-above and desktop-layer mode. |
| `qhud --refresh-all` | Request a refresh for all supported providers. |
| `qhud --refresh-claude` | Request Claude usage refresh. |
| `qhud --fetch-codex` | Request Codex workspace usage refresh. |

On Windows, use the executable path, for example `& '.\qhud.exe' --refresh-all`.
The relay flags do not perform their action on the first launch; start the
widget before using them.

These diagnostics run independently:

```sh
qhud --provider-health
qhud --refresh-health
qhud --dump
qhud --system-dump
qhud --claude-usage
qhud --codex-usage
qhud --agy-usage
qhud --codex-appserver
```

`--dump` prints one local observation payload. The three `--*-usage` commands
fetch, print JSON, and save the result. `--codex-appserver` prints the CLI
fallback response without saving it. Use `qhud --demo` for example data after
closing the existing instance. Diagnostics may contain account identities,
local paths, and session details; redact them before sharing an issue.

## Configuration and local data

qhud keeps its configuration outside the source repository:

| Item | Location or behavior |
| --- | --- |
| Default Linux configuration | `~/.config/qhud/` |
| New Windows installation | `%APPDATA%\qhud\` |
| Display settings and registered accounts | `accounts.json` inside the configuration directory |
| Last explicitly fetched usage | `fetched-usage.json` inside the configuration directory |
| Default Codex home | `~/.codex`, or `CODEX_HOME` |
| Default Claude config directory | `~/.claude`, or `CLAUDE_CONFIG_DIR` |

Configuration directory precedence is: `QHUD_CONFIG_DIR` as given;
`XDG_CONFIG_HOME/qhud`; on Windows, an existing `%USERPROFILE%\.config\qhud`
then `%APPDATA%\qhud`; finally `~/.config/qhud`. Windows prefers `USERPROFILE`
for the home directory, while Linux prefers `HOME`.

`accounts.json` is ordinary JSON: no comments or trailing commas. The following
example uses placeholder account IDs; replace them with the identity reported
by your CLI or qhud diagnostics. Merge settings into your existing file rather
than discarding other entries.

```json
{
  "labels": {
    "codex:YOUR_ACCOUNT_ID": "work@example.com"
  },
  "plans": {
    "codex:YOUR_ACCOUNT_ID": "Pro 200"
  },
  "workspace_names": {
    "YOUR_OTHER_WORKSPACE_ID": "Work"
  },
  "workspace_plans": {
    "YOUR_OTHER_WORKSPACE_ID": "Pro 500"
  },
  "claude_config_dirs": ["~/claude-personal"],
  "codex_homes": ["~/.codex-personal"]
}
```

Codex automatically shows the email available in the local `auth.json` ID token.
This is a best-effort display hint: missing or malformed email data falls back
to the account/workspace ID. No separate label file is needed for ordinary email
display on a new computer. A matching `labels` entry still takes precedence over
the email, and neither changes the account/workspace identity used for usage.

For Codex plan badges, qhud follows the current upstream status names for three
reviewed wire values: `prolite` becomes **Pro 100**, `pro` becomes **Pro 200**,
and `promax` becomes **Pro 500**. An explicit `plans` entry overrides the
account badge, and `workspace_plans` overrides the matching workspace badge.
Unknown wire values remain available in expanded details and tooltips but do not
become visible plan badges.

## More than one account

Codex Business now shows one row for a connected team workspace. Personal Free usage stays separate. When Codex reports `self_serve_business_prolite`, qhud now matches the team connection to its usage row. Previously a saved Premium seat could appear twice, once with usage and once as a connection status. The saved seat still requires the same email and workspace ID.

Keep each additional account signed in under its own provider directory, then
register that directory using `claude_config_dirs` or `codex_homes`.

```sh
CLAUDE_CONFIG_DIR=~/claude-personal claude
CODEX_HOME=~/.codex-personal codex login
```

For Windows, set an environment variable for the CLI session:

```powershell
$previousCodexHome = $env:CODEX_HOME
try {
  $env:CODEX_HOME = "$env:USERPROFILE\.codex-personal"
  codex login
} finally {
  $env:CODEX_HOME = $previousCodexHome
}
```

That example restores the shell's previous `CODEX_HOME` after login. Registered directory
strings expand a leading `~/` or bare `~`; `%ENV%`, `$ENV`, and `~\` are not
expanded inside the JSON file. Absolute paths also work.

Claude rows distinguish **account and organization**. Two directories signed
into the same account and organization do not produce separate quota pools.
A verified Antigravity desktop reading belongs to the email returned by that service. An email-less standalone CLI reading appears once in the Antigravity section. Earlier email-bound readings are available in collapsed history. A `known` account
list is maintained by the operator, not automatically learned by qhud. Forgetting
a placeholder does not hide a live account.

### Windows personal and team profiles

To keep two email addresses' personal and team scopes visible for both Codex
and Claude, register eight desired connections in `accounts.json` under
`profiles`. Registration creates a pending display entry; it does not create
credentials, switch an app's login, or invent an account ID. Use your own email
addresses and private directories in place of this synthetic example, and merge
the entries into the existing configuration:

```json
{
  "profiles": [
    { "key": "codex-first-personal", "provider": "codex", "label": "First personal", "email": "first@example.com", "scope": "personal", "directory": "~/qhud-accounts/codex-first" },
    { "key": "codex-first-team", "provider": "codex", "label": "First team", "email": "first@example.com", "scope": "team", "directory": "~/qhud-accounts/codex-first" },
    { "key": "codex-second-personal", "provider": "codex", "label": "Second personal", "email": "second@example.com", "scope": "personal", "directory": "~/qhud-accounts/codex-second" },
    { "key": "codex-second-team", "provider": "codex", "label": "Second team", "email": "second@example.com", "scope": "team", "directory": "~/qhud-accounts/codex-second" },
    { "key": "claude-first-personal", "provider": "claude", "label": "First personal", "email": "first@example.com", "scope": "personal", "directory": "~/qhud-accounts/claude-first-personal" },
    { "key": "claude-first-team", "provider": "claude", "label": "First team", "email": "first@example.com", "scope": "team", "directory": "~/qhud-accounts/claude-first-team" },
    { "key": "claude-second-personal", "provider": "claude", "label": "Second personal", "email": "second@example.com", "scope": "personal", "directory": "~/qhud-accounts/claude-second-personal" },
    { "key": "claude-second-team", "provider": "claude", "label": "Second team", "email": "second@example.com", "scope": "team", "directory": "~/qhud-accounts/claude-second-team" }
  ]
}
```

One Codex login can enumerate that email's accessible personal and team
workspaces, so its two profiles may share one isolated Codex home. Claude needs
separate authenticated profiles for the selected personal/team organizations.
During Claude login, select the requested organization, not just the right
email. If an exact organization must be pinned, add its verified
`expected_org_id` to that profile; do not guess it. Two emails sharing a Codex
team workspace are kept distinct by email plus workspace ID.

Open PowerShell in the extracted Windows package directory (the one containing `qhud.exe`) or the source repository root. The [connection script](../scripts/Connect-Account.ps1) lists registered profiles with `-List`. Use `-AllPending` to connect them, or `-Profile codex-first-personal` to select that example profile.

```powershell
.\scripts\Connect-Account.ps1 -List
.\scripts\Connect-Account.ps1 -AllPending
```

The script handles pending profiles and deduplicates provider/directory pairs,
so a shared Codex home is not logged in twice. Sign-in remains interactive in
the provider's own flow. It uses isolated profile directories and preserves the
default `~/.codex` and `~/.claude` logins rather than overwriting them. Refresh
qhud afterward. Unconnected profiles stay numberless as **Connect to qhud**;
expired credentials, a different email, and a different organization are shown
explicitly. A matching real account/workspace row replaces its pending entry.
Adding a profile does not grant access to a personal or team workspace that the
account does not own.

A Claude personal profile can record a Free plan
confirmed in the Claude web account menu. Set the profile's `observed_plan`
fields to its `email`, `plan` (`"free"`) and `verified_at_ms` (Unix time in
milliseconds). The personal row shows **Free** and reports that usage is
unavailable. A matching provider usage row takes precedence.

A Codex team profile can also carry a separately verified seat annotation from
the workspace's admin Members page. It appears as **Standard · Web verified**
or **Premium · Web verified**, including while the profile needs connection to
qhud. This is a dated manual observation, not an automatically refreshed API
value or proof that qhud is connected. The tooltip and expanded detail show the
source and verification time. On a usage row, both the email and workspace ID
must match; the annotation never replaces the provider's Business or other
plan, and qhud never infers a seat type from that plan.

## Network and freshness

### Windows provider connection status

Select **Auto off** beside Codex, Claude or Antigravity to enable **Auto 5m** for that provider on this device. While qhud is running, each enabled provider checks usage about every five minutes using its existing login. A manual refresh restarts that provider’s interval. Each account retains its own last successful reading and time if a request fails. Repeated failures increase the retry interval to at most one hour.

For Claude, keep each account and organization connected through its own Claude Code profile. Claude Code manages the lifetime of its session. Use the account row’s sign-in button when it asks you to authenticate again. On Windows, Antigravity’s five-minute checks pause when the desktop app closes and resume when its quota service returns. While the app is closed, select ⟳ for an on-demand check through the official CLI.

Codex, Claude, and Antigravity remain visible even before a quota is available.
**Ready to fetch** means local prerequisites were found. **Fetch succeeded** means the provider
answered a usage request. Expand a provider's status to see its source, last attempt,
last successful snapshot, credential expiry when available, and recovery action.
Credential expiry describes the local login token, not your subscription expiry.
Old readings stay dated after a failed refresh; missing usage is never zero.

Codex uses the installed CLI's `app-server` for the active account and supports
the native Windows `Programs/OpenAI/Codex/bin` layout. Claude reads usage through the selected Claude Code profile.

**Reconnect from the widget (Windows).** Select **Sign in again** on the expired personal or team row. Claude pre-fills the row's email and preselects its organization when a verified organization ID is available. Codex first tries its saved session. When a new login is needed and the workspace ID is known, Codex restricts sign-in to that workspace.

If an isolated profile already has the wrong email or organization, select **Sign in to this account** on that row. If your browser shows another account, switch to the email on the row. qhud checks the new login in a separate profile. If the email or workspace differs, the existing connection stays in place. Once they match, qhud updates the connection and requests fresh usage.

The access token used for usage checks can expire while the provider still recognizes your login. The provider determines its lifetime. Claude's one-year `claude setup-token` supports model requests only. Use the normal Claude Code login for usage checks. [Claude Code authentication](https://code.claude.com/docs/en/authentication#generate-a-long-lived-token)

If Codex returns fresh usage for the selected workspace but its local credential file still shows an old expiry, the widget shows both the new usage and the local expiry. That successful check requires no browser sign-in.

**Antigravity with the desktop app closed.** Select Antigravity’s ⟳ or run `qhud --agy-usage`. qhud invokes `agy usage --json` with the CLI’s saved Google login. The command reads subscription quota with zero model turns. If the CLI requests sign-in, sign in through `agy` and try again. The standalone CLI runs only on request when the desktop app is closed. [Google’s guidance on personal subscription quota checks](https://github.com/google-antigravity/antigravity-cli/issues/2053#issuecomment-7276575602)

**Manual check · email unverified** shows the latest successful CLI reading once in the Antigravity section, including its confirmation time and any plan the CLI confirms. This result does not create an account. Expand **Previous verified accounts** to see earlier email-bound readings with their original times. When the Windows desktop service confirms a newer reading and email, the widget shows that account’s current usage again.

For a verified desktop account, the Antigravity plan badge uses its native `userTier.name`,
such as **Google AI Pro**, saved with that account's usage snapshot. An upgrade
prompt or quota shape is not treated as a current plan. A fresh response without
the plan name clears the previous badge; an explicit account `plans` override
still takes precedence. If the provider supplies no name and no override exists,
the badge remains absent. A stored plan name has the same snapshot age and account
ownership as its quota values.

`qhud --provider-health` prints bounded local connection diagnostics without
emails, account IDs, paths, or credentials. `qhud --refresh-health` explicitly
refreshes all three providers through the same commands as the widget, then
prints those diagnostics. The latter performs provider requests. Both run
without opening another window; ordinary background observation stays passive.

For a Windows source build, `scripts/Build-Windows.ps1 -DependenciesRoot <path>`
uses a separate dependency directory without overwriting an existing modified
qmonster checkout. The default remains the adjacent `qhud-deps` directory.

| Provider | Passive observation | Usage request |
| --- | --- | --- |
| Claude | Local identity, statusline, and usage cache where available. | The installed `claude` CLI checks each account and organization through `get_usage`, without sending a model prompt. |
| Codex | Local identity and supported pane statusline data. | Active account via `codex app-server`; usage/account endpoints as fallback and for saved credentials. |
| Antigravity | Local account, native daemon readiness, and pane information where available. | Verified Windows daemon or running CLI listener. With the desktop closed, an explicit refresh can use standalone `agy usage --json`. |

Local observation runs every 2 seconds and does not make provider API requests.
It can read identity fields from files that also contain credentials. Claude Code owns its usage request. A Codex workspace request may use an existing access token. The provider CLI manages authentication
and token renewal. The five-minute setting controls how often qhud requests usage.

Fetched results are saved with their age. Account matching prevents a previous
login's snapshot from appearing under a new login. Concurrent refreshes preserve
each other's stored results. qhud observes the qmonster pipeline without writing
to qmonster's database.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Account missing | Confirm the provider CLI is signed in and qhud is reading the intended config/home directory. |
| Email replaced by an ID | Confirm qhud is v0.6.2 or newer and reads the intended Codex home. If its local ID token has no usable email, add a matching `labels` entry for a display override. |
| Spark or another model missing | Refresh and inspect the current account's response. An absent model is not synthesized. |
| Old reading or 401 error | Refresh the account and check its connection status. On an expired Windows row, select **Sign in again**. On Linux, sign in through the provider CLI using the affected profile. |
| No terminal panes | Check tmux/herdr on Linux. Native Windows terminal tabs are outside this release's support. |
| Widget not visible | Check the tray, use `--peek` on the running instance, and ensure the desktop is unlocked. |
| Rows extend beyond the window | Scroll the quota area or increase the window size. |
| Linux pixels freeze after display sleep | Consult the frame-guard diagnostics in the [runbook](05-ops/RUNBOOK.md#troubleshooting). |

Before reporting a bug, record the qhud version, OS, provider, how it was
installed, steps to reproduce, and a redacted error. See
[Contributing](../CONTRIBUTING.md) and the [test plan](04-quality/TEST_PLAN.md)
for the distinction between automated checks and actual desktop verification.
