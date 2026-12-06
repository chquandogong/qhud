//! Standalone, non-interactive Antigravity CLI subscription quota.

use crate::usage_cache::CachedUsage;
use serde_json::{Value, json};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::time::Duration;
use tokio::io::AsyncReadExt;

pub fn executable() -> Option<PathBuf> {
    #[cfg(windows)]
    let install = std::env::var_os("LOCALAPPDATA").map(|dir| PathBuf::from(dir).join("agy/bin"));
    #[cfg(not(windows))]
    let install = crate::paths::home_dir().map(|dir| dir.join(".local/bin"));

    let path = std::env::var_os("PATH").unwrap_or_default();
    install
        .into_iter()
        .chain(std::env::split_paths(&path))
        .filter(|dir| dir.is_absolute())
        .map(|dir| dir.join(if cfg!(windows) { "agy.exe" } else { "agy" }))
        .find(|candidate| {
            candidate.metadata().is_ok_and(|metadata| {
                #[cfg(unix)]
                {
                    use std::os::unix::fs::PermissionsExt;
                    metadata.is_file() && metadata.permissions().mode() & 0o111 != 0
                }
                #[cfg(not(unix))]
                metadata.is_file()
            })
        })
}

/// Inherit the OS settings needed by the CLI's user keyring, networking and
/// certificates. A parent IDE's API key, project, endpoint or auth override
/// must not change whose subscription is queried.
pub(super) fn command(binary: &Path) -> tokio::process::Command {
    let mut cmd = tokio::process::Command::new(binary);
    cmd.env_clear();
    for name in [
        "HOME",
        "USERPROFILE",
        "USER",
        "USERNAME",
        "HOMEDRIVE",
        "HOMEPATH",
        "APPDATA",
        "LOCALAPPDATA",
        "SystemRoot",
        "WINDIR",
        "ProgramData",
        "PATH",
        "TEMP",
        "TMP",
        "TMPDIR",
        "XDG_RUNTIME_DIR",
        "XDG_CONFIG_HOME",
        "XDG_DATA_HOME",
        "XDG_CACHE_HOME",
        "XDG_STATE_HOME",
        "DBUS_SESSION_BUS_ADDRESS",
        "GNOME_KEYRING_CONTROL",
        "LANG",
        "LC_ALL",
        "SSL_CERT_FILE",
        "SSL_CERT_DIR",
        "HTTP_PROXY",
        "HTTPS_PROXY",
        "NO_PROXY",
        "http_proxy",
        "https_proxy",
        "no_proxy",
    ] {
        if let Some(value) = std::env::var_os(name) {
            cmd.env(name, value);
        }
    }
    #[cfg(windows)]
    {
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    // Work outside the project so its local configuration cannot select a
    // different authentication method or workspace.
    if let Some(root) = binary.ancestors().last() {
        cmd.current_dir(root);
    }
    cmd.env("NO_COLOR", "1")
        .env("CI", "1")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true);
    cmd
}

const UNAVAILABLE: &str = "Antigravity CLI returned no valid subscription quota";

fn parse_usage(bytes: &[u8], fetched_at_ms: u64) -> Option<CachedUsage> {
    let response: Value = serde_json::from_slice(bytes).ok()?;
    if response["status"].as_str() != Some("SUCCESS")
        || response["num_turns"].as_u64() != Some(0)
        || response["command"]["name"].as_str() != Some("usage")
    {
        return None;
    }

    // Normalize explicitly reported CLI fields into the existing quota
    // mapper. Only the protobuf RPC defines an omitted fraction as zero.
    let mut buckets = Vec::new();
    for group in response["command"]["data"]["groups"].as_array()? {
        for bucket in group["buckets"].as_array()? {
            if let Some(disabled) = bucket.get("disabled")
                && disabled.as_bool()?
            {
                continue;
            }
            // Some pools only report remaining_amount. Without a denominator
            // there is no percentage to display, even if other pools have one.
            let Some(fraction) = bucket.get("remaining_fraction") else {
                continue;
            };
            let remaining = fraction.as_f64()?;
            let id = bucket["id"].as_str()?;
            let window = bucket["window"].as_str()?;
            if id.is_empty()
                || id.len() > 100
                || !id
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.'))
                || !(0.0..=1.0).contains(&remaining)
            {
                return None;
            }
            if matches!(id, "gemini-5h" | "3p-5h") && window != "5h"
                || matches!(id, "gemini-weekly" | "3p-weekly") && window != "weekly"
            {
                return None;
            }
            let reset = bucket["reset_time"].as_str().filter(|value| {
                crate::usage_cache::parse_reset(value).is_some_and(|seconds| seconds > 0)
            });
            buckets.push(json!({
                "bucketId": id, "window": window, "remainingFraction": remaining, "resetTime": reset
            }));
        }
    }
    let normalized = json!({ "response": { "groups": [{ "buckets": buckets }] } });
    crate::agy_usage::parse_quota_summary(&normalized.to_string(), fetched_at_ms)
}

pub async fn read_usage(binary: &Path) -> Result<CachedUsage, String> {
    const MAX_OUTPUT: u64 = 256 * 1024;
    let read = async {
        let mut child = command(binary)
            .args(["usage", "--json"])
            .spawn()
            .map_err(|_| "Antigravity CLI could not start")?;
        let mut bytes = Vec::new();
        child
            .stdout
            .take()
            .ok_or(UNAVAILABLE)?
            .take(MAX_OUTPUT + 1)
            .read_to_end(&mut bytes)
            .await
            .map_err(|_| "Antigravity CLI output could not be read")?;
        if bytes.len() as u64 > MAX_OUTPUT {
            return Err("Antigravity CLI output exceeded the quota response limit");
        }
        if !child.wait().await.map_err(|_| UNAVAILABLE)?.success() {
            return Err("Antigravity CLI could not check quota; check the CLI sign-in");
        }
        parse_usage(&bytes, crate::view::now_ms()).ok_or(UNAVAILABLE)
    };
    tokio::time::timeout(Duration::from_secs(20), read)
        .await
        .map_err(|_| "Antigravity CLI usage request timed out".to_string())?
        .map_err(str::to_owned)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reply(buckets: Value) -> Value {
        json!({"status":"SUCCESS","num_turns":0,"command":{"name":"usage","data":{
            "groups":[{"buckets":buckets}]}}})
    }

    #[test]
    fn maps_the_quota_command_without_a_model_turn_or_account_guess() {
        let body = reply(json!([
            {"id":"gemini-5h","window":"5h","remaining_fraction":0.75,"reset_time":"1970-01-01T00:00:00Z"},
            {"id":"gemini-weekly","window":"weekly","remaining_fraction":0},
            {"id":"3p-5h","window":"5h","remaining_fraction":1,"reset_time":"2026-08-06T10:20:00Z"},
            {"id":"future-monthly","window":"monthly","remaining_fraction":0.5},
            {"id":"gemini-argon-wtu-weekly","window":"weekly","remaining_amount":3},
            {"id":"disabled-weekly","window":"weekly","disabled":true}
        ]));
        let usage = parse_usage(body.to_string().as_bytes(), 123).unwrap();
        assert_eq!(usage.fetched_at_ms, 123);
        assert!(usage.account_id.is_none() && usage.plan_name.is_none());
        let five = usage.five_hour.unwrap();
        assert_eq!((five.pct, five.reset_unix), (25, None));
        assert_eq!(usage.seven_day.unwrap().pct, 100);
        assert_eq!(usage.scoped.len(), 2);
        assert_eq!(usage.scoped[0].scope.as_deref(), Some("3p"));
        assert_eq!(usage.scoped[0].pct, 0);
        assert_eq!(usage.scoped[0].reset_unix, Some(1786011600));
        assert_eq!(usage.scoped[1].kind, "pool_unknown");
        assert_eq!(usage.scoped[1].scope.as_deref(), Some("future-monthly"));
    }

    #[test]
    fn rejects_failed_or_incomplete_readings_instead_of_advancing_the_timestamp() {
        let valid = json!({"id":"gemini-5h","window":"5h","remaining_fraction":0.5});
        for invalid in [
            json!({"id":"3p-weekly","window":"weekly","remaining_fraction":"0"}),
            json!({"id":"3p-weekly","window":"weekly","remaining_fraction":-0.01}),
            json!({"id":"3p-weekly","window":"weekly","remaining_fraction":1.01}),
            json!({"id":"3p-weekly","window":"5h","remaining_fraction":0}),
        ] {
            assert!(
                parse_usage(reply(json!([valid, invalid])).to_string().as_bytes(), 1).is_none()
            );
        }
        let original = reply(json!([valid]));
        for (field, value) in [("status", json!("ERROR")), ("num_turns", json!(1))] {
            let mut wrong = original.clone();
            wrong[field] = value;
            assert!(parse_usage(wrong.to_string().as_bytes(), 1).is_none());
        }
        let mut wrong = original;
        wrong["command"]["name"] = json!("chat");
        assert!(parse_usage(wrong.to_string().as_bytes(), 1).is_none());
        assert!(parse_usage(reply(json!([])).to_string().as_bytes(), 1).is_none());
        let unknown = reply(json!([{"id":"3p-weekly","window":"weekly"}]));
        assert!(parse_usage(unknown.to_string().as_bytes(), 1).is_none());
    }
}
