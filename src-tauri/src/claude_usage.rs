//! Read the signed-in Claude Code account's subscription windows using the
//! same local control request as the Agent SDK's experimental usage method.
//! No user message is sent. Claude Code owns sign-in and token renewal.

use crate::provider_health::{HealthState, ProviderHealth};
use crate::usage_cache::CachedUsage;
use serde_json::Value;
use std::{path::Path, process::Stdio};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};

fn default_credentials() -> Result<std::path::PathBuf, String> {
    crate::paths::claude_config_dir()
        .map(|dir| dir.join(".credentials.json"))
        .ok_or_else(|| "Claude configuration directory could not be determined".to_string())
}

fn claude_binary() -> Option<std::path::PathBuf> {
    crate::provider_health::path_binary("claude").or_else(|| {
        let home = crate::paths::home_dir()?;
        let path = home.join(if cfg!(windows) {
            ".local/bin/claude.exe"
        } else {
            ".local/bin/claude"
        });
        path.is_file().then_some(path)
    })
}

pub fn local_health(now_ms: u64) -> ProviderHealth {
    local_health_paths(
        default_credentials().ok(),
        crate::paths::claude_config_file(),
        now_ms,
    )
}

/// Local evidence for one isolated profile. Does not merge the provider-wide
/// last-refresh outcome, so one account cannot make another appear connected.
#[cfg(test)]
fn local_health_at(
    config_dir: &std::path::Path,
    config_file: &std::path::Path,
    now_ms: u64,
) -> ProviderHealth {
    local_health_paths(
        Some(config_dir.join(".credentials.json")),
        Some(config_file.to_path_buf()),
        now_ms,
    )
}

fn local_health_paths(
    credential_path: Option<std::path::PathBuf>,
    config_file: Option<std::path::PathBuf>,
    now_ms: u64,
) -> ProviderHealth {
    let mut health = ProviderHealth::new("claude", "claude_code", now_ms);
    health.cli_available = claude_binary().is_some();
    health.credential_modified_at_ms = credential_path
        .as_ref()
        .and_then(|path| crate::provider_health::credential_modified_at_ms(path));
    health.identity_fingerprint = config_file
        .and_then(|path| crate::provider_health::read_metadata(&path))
        .and_then(|body| crate::accounts::claude_account(&body))
        .and_then(|account| {
            account.account_id.map(|id| {
                crate::provider_health::identity_fingerprint(&[
                    "claude",
                    &id,
                    account.org_id.as_deref().unwrap_or(""),
                ])
            })
        });
    let metadata = credential_path
        .and_then(|path| crate::provider_health::read_metadata(&path))
        .and_then(|body| crate::provider_health::claude_auth_metadata(&body));
    health.expires_at_ms = metadata.as_ref().and_then(|m| m.expires_at_ms);
    if metadata.is_none_or(|m| !m.has_credential) {
        health.state = HealthState::LoginRequired;
        health.code = "claude_login_missing";
        health.message = "Sign in through Claude Code; Claude Chat app login is not shared here.";
        health.action = Some("claude_login");
    } else if health
        .expires_at_ms
        .is_some_and(|expires| expires <= now_ms)
    {
        health.state = HealthState::CredentialExpired;
        health.code = "claude_credential_expired";
        health.message = "The Claude Code login has expired. Open Claude Code and sign in again.";
        health.action = Some("claude_login");
    } else {
        health.state = HealthState::Ready;
        health.code = "claude_ready";
        health.message = "Claude Code login was found; refresh to check usage.";
    }
    health
}

/// One ⟳ result for one account. `key` is `"default"` or the expanded
/// config-dir path; `account_id` comes from that dir's own `.claude.json`
/// (the live body's identity fields are deliberately never parsed).
#[derive(serde::Serialize)]
pub struct AccountFetch {
    pub key: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub account_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub org_id: Option<String>,
    pub usage: CachedUsage,
}

#[derive(Clone, PartialEq, Eq)]
struct AccountScope {
    account_id: String,
    email: String,
    org_id: Option<String>,
}

fn account_scope(config_json: &std::path::Path) -> Result<AccountScope, String> {
    let account = crate::provider_health::read_metadata(config_json)
        .and_then(|body| crate::accounts::claude_account(&body))
        .ok_or_else(|| {
            "Claude account identity unavailable — open Claude Code and sign in".to_string()
        })?;
    let account_id = account
        .account_id
        .filter(|id| !id.is_empty())
        .ok_or_else(|| {
            "Claude account identity unavailable — open Claude Code and sign in".to_string()
        })?;
    Ok(AccountScope {
        account_id,
        email: account
            .email
            .filter(|email| !email.trim().is_empty())
            .ok_or("Claude login email is unavailable")?,
        org_id: account.org_id.filter(|id| !id.is_empty()),
    })
}

fn bind_scope(
    mut usage: CachedUsage,
    before: &AccountScope,
    after: &AccountScope,
) -> Result<CachedUsage, String> {
    if before != after {
        return Err("Claude account or organization changed during refresh; retry".into());
    }
    usage.account_id = Some(before.account_id.clone());
    usage.org_id = before.org_id.clone();
    Ok(usage)
}

const NEEDS_LOGIN: &str = "Claude credential expired — sign in again";
const NO_LIMITS: &str = "Claude Code returned no current subscription usage";
const RATE_LIMITED: &str = "Claude usage rate limited (429)";

fn metadata(credentials: &Path) -> Option<crate::provider_health::AuthMetadata> {
    crate::provider_health::read_metadata(credentials)
        .and_then(|body| crate::provider_health::claude_auth_metadata(&body))
}

fn quota_reply(reply: &Value, now_ms: u64) -> Result<CachedUsage, String> {
    let rates = &reply["rate_limits"];
    // The SDK omits model_scoped on cached replies. Even a known-empty array
    // is affirmative server evidence. An undated fallback cannot advance
    // this member's last-success time.
    if reply["rate_limits_available"] != true || !rates["model_scoped"].is_array() {
        return Err(NO_LIMITS.into());
    }
    let mut usage = crate::usage_cache::parse_utilization_detailed(&rates.to_string(), now_ms)?;
    // Older CLI versions expose model_scoped but omit the raw limits array.
    if !rates["limits"].is_array() {
        for model in rates["model_scoped"].as_array().into_iter().flatten() {
            if let (Some(label), Some(percent)) = (
                model["display_name"].as_str(),
                model["utilization"].as_f64(),
            ) && (0.0..=100.0).contains(&percent)
                && !label.trim().is_empty()
            {
                usage.scoped.push(crate::usage_cache::ScopedLimit {
                    kind: "weekly_scoped".into(),
                    scope: Some(label.into()),
                    pct: percent.round() as u8,
                    reset_unix: model["resets_at"]
                        .as_str()
                        .and_then(crate::usage_cache::parse_reset),
                });
            }
        }
    }
    if usage.five_hour.is_none()
        && usage.seven_day.is_none()
        && usage.scoped.is_empty()
        && usage.extra.is_none()
        && usage.reset_credits.is_none()
    {
        return Err(NO_LIMITS.into());
    }
    Ok(usage)
}

fn cli_command(binary: &Path, directory: Option<&Path>) -> tokio::process::Command {
    let mut cmd = std::process::Command::new(binary);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    cmd.args([
        "--print",
        "--input-format",
        "stream-json",
        "--output-format",
        "stream-json",
        "--verbose",
        "--safe-mode",
        "--no-session-persistence",
        "--strict-mcp-config",
        "--tools",
        "",
    ]);
    cmd.current_dir(std::env::temp_dir());
    // The selected local subscription is the source. Inherited API keys,
    // cloud providers, profile overrides and custom API origins are unrelated.
    for (key, _) in std::env::vars_os() {
        let name = key.to_string_lossy().to_ascii_uppercase();
        if name.starts_with("ANTHROPIC_")
            || name.starts_with("CLAUDE_CODE_USE_")
            || name == "CLAUDE_CODE_OAUTH_TOKEN"
        {
            cmd.env_remove(key);
        }
    }
    if let Some(path) = directory {
        cmd.env("CLAUDE_CONFIG_DIR", path);
    }
    cmd.env("DISABLE_AUTOUPDATER", "1")
        .env("DISABLE_TELEMETRY", "1")
        .env("DISABLE_ERROR_REPORTING", "1")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    let mut child = tokio::process::Command::from(cmd);
    child.kill_on_drop(true);
    child
}

async fn cli_quota(
    directory: Option<&Path>,
    expected: &AccountScope,
) -> Result<CachedUsage, String> {
    let binary = claude_binary().ok_or("Claude Code CLI not found")?;
    let mut child = cli_command(&binary, directory)
        .spawn()
        .map_err(|e| crate::diag::failure("Claude Code launch", crate::diag::io(&e)))?;
    let mut writer = child.stdin.take().ok_or("Claude Code input unavailable")?;
    let stdout = child
        .stdout
        .take()
        .ok_or("Claude Code output unavailable")?;
    let mut lines = BufReader::new(stdout).lines();
    let read = async {
        for (id, request) in [
            ("identity", serde_json::json!({"subtype":"initialize"})),
            (
                "usage",
                serde_json::json!({"subtype":"get_usage","skip_behaviors":true}),
            ),
        ] {
            let msg =
                serde_json::json!({"type":"control_request","request_id":id,"request":request});
            writer
                .write_all(format!("{msg}\n").as_bytes())
                .await
                .map_err(|_| "Claude Code input closed")?;
            loop {
                let line = lines
                    .next_line()
                    .await
                    .map_err(|_| "Claude Code output unavailable")?
                    .ok_or("Claude Code closed without a quota reply")?;
                let Ok(message) = serde_json::from_str::<Value>(&line) else {
                    continue;
                };
                let answer = &message["response"];
                if message["type"] != "control_response" || answer["request_id"] != id {
                    continue;
                }
                if answer["subtype"] != "success" {
                    let error = answer["error"].as_str().unwrap_or_default().to_lowercase();
                    return Err(if error.contains("429") || error.contains("rate limit") {
                        RATE_LIMITED
                    } else {
                        "Claude Code quota command unavailable"
                    }
                    .into());
                }
                let response = &answer["response"];
                if id == "usage" {
                    return quota_reply(response, crate::view::now_ms());
                }
                if !response["account"]["email"]
                    .as_str()
                    .is_some_and(|email| email.eq_ignore_ascii_case(&expected.email))
                {
                    return Err("Claude Code returned a different login".into());
                }
                break;
            }
        }
        Err(NO_LIMITS.into())
    };
    let result = tokio::time::timeout(std::time::Duration::from_secs(25), read)
        .await
        .unwrap_or_else(|_| Err("Claude Code usage request timed out".into()));
    let _ = child.kill().await;
    result
}

fn check_pinned_profile(
    directory: &Path,
    before: &AccountScope,
    profiles: &[crate::registry::ConnectionProfile],
    now_ms: u64,
) -> Result<(), String> {
    let mut pinned = profiles
        .iter()
        .filter(|p| {
            p.provider == "claude"
                && crate::connections::same_directory(
                    directory,
                    &crate::connections::profile_directory(p),
                )
        })
        .peekable();
    if pinned.peek().is_some()
        && !pinned.any(|p| {
            let status = crate::connections::profile_status(p, now_ms, &[], &[]);
            matches!(status.state, "ready" | "credential_expired")
                && status.account_id.as_deref() == Some(before.account_id.as_str())
                && status.org_id == before.org_id
                && p.email.eq_ignore_ascii_case(&before.email)
        })
    {
        return Err("Claude profile account or organization does not match".into());
    }
    Ok(())
}

async fn fetch_scoped(
    directory: &Path,
    config_json: &Path,
    is_default: bool,
    profiles: &[crate::registry::ConnectionProfile],
    now_ms: u64,
) -> Result<CachedUsage, String> {
    let credentials = directory.join(".credentials.json");
    let meta = metadata(&credentials)
        .filter(|m| m.has_credential)
        .ok_or("Claude login required")?;
    // Claude Code writes expiresAt=0 when renewal is rejected. A new sign-in
    // replaces that value and becomes eligible on the next widget report.
    if meta.expires_at_ms == Some(0) {
        return Err(NEEDS_LOGIN.into());
    }
    let before = account_scope(config_json)?;
    check_pinned_profile(directory, &before, profiles, now_ms)?;
    let cli_dir = (!is_default).then_some(directory);
    let mut result = cli_quota(cli_dir, &before).await;
    let current = metadata(&credentials).and_then(|m| m.expires_at_ms);
    let renewed = meta.expires_at_ms.is_some_and(|e| e <= now_ms)
        && current.is_some_and(|e| e > crate::view::now_ms());
    if result.as_ref().err().map(String::as_str) == Some(NO_LIMITS)
        && renewed
        && account_scope(config_json)? == before
    {
        result = cli_quota(cli_dir, &before).await;
    }
    if result.as_ref().err().map(String::as_str) == Some(NO_LIMITS)
        && current.is_some_and(|e| e <= crate::view::now_ms())
    {
        return Err(NEEDS_LOGIN.into());
    }
    bind_scope(result?, &before, &account_scope(config_json)?)
}

pub struct AccountBatch {
    pub rows: Vec<AccountFetch>,
    pub default_error: Option<String>,
    pub rate_limited: bool,
}

/// Query each distinct configured login. Each verified success is saved with
/// its own response timestamp and account/organization binding.
pub async fn fetch_all(now_ms: u64) -> Result<AccountBatch, String> {
    let registry = crate::registry::load();
    let default =
        crate::paths::claude_config_dir().ok_or("Claude configuration directory unavailable")?;
    let config =
        crate::paths::claude_config_file().ok_or("Claude account configuration unavailable")?;
    let mut sources = vec![("default".to_owned(), default, config)];
    if let Some(home) = crate::paths::home_dir() {
        for raw in &registry.claude_config_dirs {
            let dir = crate::registry::expand_tilde(raw, &home.to_string_lossy());
            let base = Path::new(&dir);
            if !sources
                .iter()
                .any(|(_, path, _)| crate::connections::same_directory(base, path))
            {
                sources.push((dir.clone(), base.to_path_buf(), base.join(".claude.json")));
            }
        }
    }
    let mut batch = AccountBatch {
        rows: Vec::new(),
        default_error: None,
        rate_limited: false,
    };
    let mut last_error = None;
    for (key, dir, config) in sources {
        let is_default = key == "default";
        match fetch_scoped(&dir, &config, is_default, &registry.profiles, now_ms).await {
            Ok(usage) => {
                if is_default {
                    crate::fetched_store::record_claude(&usage);
                } else {
                    crate::fetched_store::record_claude_extra(&key, &usage);
                }
                batch.rows.push(AccountFetch {
                    key,
                    account_id: usage.account_id.clone(),
                    org_id: usage.org_id.clone(),
                    usage,
                });
            }
            Err(error) => {
                if is_default {
                    batch.default_error = Some(error.clone());
                }
                batch.rate_limited = error == RATE_LIMITED;
                last_error = Some(error);
                if batch.rate_limited {
                    break;
                }
            }
        }
    }
    if batch.rows.is_empty() {
        return Err(if batch.rate_limited {
            RATE_LIMITED.into()
        } else {
            batch
                .default_error
                .or(last_error)
                .unwrap_or_else(|| NO_LIMITS.into())
        });
    }
    Ok(batch)
}

#[cfg(test)]
mod tests {
    #[test]
    fn quota_binding_rejects_account_and_organization_switches() {
        use super::{AccountScope, bind_scope};
        let usage = crate::usage_cache::parse_utilization_detailed(
            r#"{"seven_day":{"utilization":23}}"#,
            7,
        )
        .unwrap();
        let before = AccountScope {
            account_id: "same-account".into(),
            email: "member@example.test".into(),
            org_id: Some("personal-org".into()),
        };
        let bound = bind_scope(usage.clone(), &before, &before).unwrap();
        assert_eq!(bound.account_id.as_deref(), Some("same-account"));
        assert_eq!(bound.org_id.as_deref(), Some("personal-org"));
        for after in [
            AccountScope {
                account_id: "same-account".into(),
                email: "member@example.test".into(),
                org_id: Some("team-org".into()),
            },
            AccountScope {
                account_id: "another-account".into(),
                email: "member@example.test".into(),
                org_id: before.org_id.clone(),
            },
            AccountScope {
                account_id: "same-account".into(),
                email: "member@example.test".into(),
                org_id: None,
            },
        ] {
            let error = bind_scope(usage.clone(), &before, &after).unwrap_err();
            assert!(error.contains("changed during refresh"));
            assert!(!error.contains("same-account"));
            assert!(!error.contains("personal-org"));
            assert!(!error.contains("team-org"));
        }
    }

    #[test]
    fn isolated_profile_health_and_scope_use_only_that_profile() {
        let nonce = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("qhud-profile-{}-{nonce}", std::process::id()));
        std::fs::create_dir(&dir).unwrap();
        let config = dir.join(".claude.json");
        let credential = dir.join(".credentials.json");
        let missing = super::local_health_at(&dir, &config, 101);
        assert_eq!(
            missing.state,
            crate::provider_health::HealthState::LoginRequired
        );
        assert!(super::account_scope(&config).is_err());
        std::fs::write(&config,
            r#"{"oauthAccount":{"accountUuid":"fixture-account","emailAddress":"member@example.test","organizationUuid":"fixture-org"}}"#,
        ).unwrap();
        std::fs::write(
            &credential,
            r#"{"claudeAiOauth":{"accessToken":"never-send-profile-canary","expiresAt":100}}"#,
        )
        .unwrap();
        let expired = super::local_health_at(&dir, &config, 101);
        assert_eq!(
            expired.state,
            crate::provider_health::HealthState::CredentialExpired
        );
        let scope = super::account_scope(&config).unwrap();
        assert_eq!(scope.account_id, "fixture-account");
        assert_eq!(scope.org_id.as_deref(), Some("fixture-org"));
        let serialized = serde_json::to_string(&expired).unwrap();
        assert!(!serialized.contains("canary"));
        assert!(!serialized.contains("fixture-account"));
        assert!(!serialized.contains("fixture-org"));
        std::fs::remove_file(credential).unwrap();
        std::fs::remove_file(config).unwrap();
        std::fs::remove_dir(dir).unwrap();
    }

    #[test]
    fn sdk_usage_requires_current_server_evidence_and_parses_zero_and_model_buckets() {
        let body = serde_json::json!({"rate_limits_available":true,"rate_limits":{
            "five_hour":{"utilization":0},"seven_day":{"utilization":21},
            "model_scoped":[{"display_name":"Fable","utilization":33}]
        }});
        let usage = super::quota_reply(&body, 501).unwrap();
        assert_eq!(usage.fetched_at_ms, 501);
        assert_eq!(usage.five_hour.unwrap().pct, 0);
        assert_eq!(usage.seven_day.unwrap().pct, 21);
        assert_eq!(usage.scoped[0].scope.as_deref(), Some("Fable"));
        for stale in [
            serde_json::json!({"rate_limits_available":false,"rate_limits":{}}),
            serde_json::json!({"rate_limits_available":true,"rate_limits":null}),
            serde_json::json!({"rate_limits_available":true,"rate_limits":{"seven_day":{"utilization":21}}}),
        ] {
            assert!(super::quota_reply(&stale, 601).is_err());
        }
    }
}
