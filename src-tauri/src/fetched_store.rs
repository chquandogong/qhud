//! qhud's own record of explicit-refresh results.
//!
//! A ⟳ produces the freshest reading the widget ever has, and before this
//! module it lived only in the webview's JS state: restart qhud and the
//! numbers fell back to Claude Code's on-disk cache (often a day stale)
//! and the Codex workspace rows vanished entirely. Persisting the fetch
//! result — with its own `fetched_at_ms`, always rendered — keeps "the
//! last thing qhud actually knew" across restarts without adding any new
//! network path.
//!
//! Written temp+rename: the poll loop re-reads this file every tick, and
//! a truncate-in-place writer is exactly how the statusline sidefiles
//! produced torn reads (see the v0.4.0 changelog).

use serde::{Deserialize, Serialize};

use crate::codex_usage::{WorkspaceRefresh, WorkspaceUsage, same_login_workspace};
use crate::usage_cache::CachedUsage;

pub const SCHEMA_VERSION: u32 = 1;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct FetchedStore {
    #[serde(default)]
    pub schema: u32,
    /// Last successful Claude ⟳ (the full usage snapshot) for the
    /// DEFAULT account (~/.claude).
    #[serde(default)]
    pub claude: Option<CachedUsage>,
    /// Last successful Codex per-workspace fetch.
    #[serde(default)]
    pub codex: Option<CodexFetched>,
    /// Per-account Claude ⟳ results for the extra config dirs (D-015),
    /// keyed by the expanded config-dir path.
    #[serde(default)]
    pub claude_extras: std::collections::BTreeMap<String, CachedUsage>,
    /// Last successful agy loopback-RPC read (same snapshot shape —
    /// gemini pool on the primary windows, other pools scoped).
    #[serde(default)]
    pub agy: Option<CachedUsage>,
    /// Last confirmed usage for other Antigravity accounts seen on this device.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub agy_previous: Vec<CachedUsage>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CodexFetched {
    pub fetched_at_ms: u64,
    #[serde(default)]
    pub workspaces: Vec<WorkspaceUsage>,
}

/// Junk, an old schema, or a missing file all read as an empty store: a
/// persistence layer for a HUD must never break a tick.
pub fn parse(json: &str) -> FetchedStore {
    serde_json::from_str(json).unwrap_or_default()
}

/// `~/.config/qhud/fetched-usage.json` — next to `accounts.json`, and like
/// it deliberately OUTSIDE this public repo: fetch results carry account
/// ids.
fn store_path() -> Option<std::path::PathBuf> {
    crate::paths::config_dir().map(|d| d.join("fetched-usage.json"))
}

pub fn load_from(path: &std::path::Path) -> FetchedStore {
    std::fs::read_to_string(path)
        .map(|s| parse(&s))
        .unwrap_or_default()
}

pub fn save_to(path: &std::path::Path, store: &FetchedStore) -> Result<(), String> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)
            .map_err(|e| crate::diag::failure("create store directory", crate::diag::io(&e)))?;
    }
    let json = serde_json::to_string_pretty(store)
        .map_err(|e| format!("serialize store: {}", crate::diag::json(&e)))?;
    // Same-directory temp + rename, so the 2 s poll loop can never read
    // a torn file (rename within one filesystem is atomic to readers).
    let name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("fetched-usage.json");
    let tmp = path.with_file_name(format!("{name}.tmp.{}", std::process::id()));
    std::fs::write(&tmp, json)
        .map_err(|e| crate::diag::failure("write store", crate::diag::io(&e)))?;
    std::fs::rename(&tmp, path)
        .map_err(|e| crate::diag::failure("rename store into place", crate::diag::io(&e)))
}

pub fn load() -> FetchedStore {
    store_path().map(|p| load_from(&p)).unwrap_or_default()
}

/// Best-effort merge-and-save; a failed write is logged, never surfaced —
/// the fetch that produced the data already succeeded.
fn record(update: impl FnOnce(&mut FetchedStore)) {
    let Some(path) = store_path() else { return };
    if let Err(e) = record_at(&path, update) {
        eprintln!("qhud: fetched-usage store not saved: {e}");
    }
}

fn record_at(path: &std::path::Path, update: impl FnOnce(&mut FetchedStore)) -> Result<(), String> {
    // The three provider refreshes run concurrently. Hold the lock across
    // load, merge and atomic replacement so one result cannot erase another.
    static WRITE_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());
    let _guard = WRITE_LOCK
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner());
    let mut store = load_from(path);
    store.schema = SCHEMA_VERSION;
    update(&mut store);
    save_to(path, &store)
}

pub fn record_claude(usage: &CachedUsage) {
    record(|s| s.claude = Some(usage.clone()));
}

/// Records a ⟳ result for one of the extra Claude accounts (D-015),
/// keyed by its expanded config-dir path.
pub fn record_claude_extra(config_dir: &str, usage: &CachedUsage) {
    let dir = config_dir.to_string();
    let usage = usage.clone();
    record(move |s| {
        s.claude_extras.insert(dir, usage);
    });
}

pub fn record_agy(rows: &[CachedUsage]) {
    record(|store| {
        for usage in rows {
            merge_agy(store, usage);
        }
    });
}

fn merge_agy(store: &mut FetchedStore, usage: &CachedUsage) {
    let Some(owner) = usage.account_id.as_deref().filter(|id| !id.is_empty()) else {
        return;
    };
    let latest = store
        .agy
        .iter()
        .chain(&store.agy_previous)
        .filter(|row| {
            row.account_id
                .as_deref()
                .is_some_and(|id| id.eq_ignore_ascii_case(owner))
        })
        .map(|row| row.fetched_at_ms)
        .max();
    if latest.is_some_and(|at| at > usage.fetched_at_ms) {
        return;
    }
    store.agy_previous.retain(|row| {
        row.account_id
            .as_deref()
            .is_some_and(|id| !id.eq_ignore_ascii_case(owner))
    });
    if let Some(previous) = store.agy.replace(usage.clone())
        && previous
            .account_id
            .as_deref()
            .is_some_and(|id| !id.is_empty() && !id.eq_ignore_ascii_case(owner))
    {
        store.agy_previous.push(previous);
    }
}

pub fn record_codex(refresh: &WorkspaceRefresh, fetched_at_ms: u64) {
    record(|s| s.codex = Some(merge_codex(s.codex.take(), refresh, fetched_at_ms)));
}

fn merge_codex(
    previous: Option<CodexFetched>,
    refresh: &WorkspaceRefresh,
    fetched_at_ms: u64,
) -> CodexFetched {
    let mut workspaces = refresh.rows.clone();
    if let Some(previous) = previous {
        for mut old in previous.workspaces {
            // A shared team ID alone does not identify a member's quota.
            let Some(email) = old
                .email
                .as_deref()
                .filter(|value| !value.trim().is_empty())
            else {
                continue;
            };
            let matches = |id: &str, member: Option<&str>| {
                same_login_workspace(&old.account_id, Some(email), id, member)
            };
            if refresh
                .targets
                .iter()
                .any(|(id, member)| matches(id, member.as_deref()))
                && !workspaces
                    .iter()
                    .any(|ws| matches(&ws.account_id, ws.email.as_deref()))
            {
                old.fetched_at_ms.get_or_insert(previous.fetched_at_ms);
                old.active = false; // poll re-evaluates ownership against the current login
                workspaces.push(old);
            }
        }
    }
    CodexFetched {
        fetched_at_ms,
        workspaces,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::codex_usage::UsageWindow;

    fn sample() -> FetchedStore {
        FetchedStore {
            schema: SCHEMA_VERSION,
            claude: Some(CachedUsage {
                org_id: None,
                plan_name: None,
                reset_credits: None,
                fetched_at_ms: 42,
                account_id: Some("acct".into()),
                five_hour: Some(crate::usage_cache::CachedWindow {
                    pct: 8,
                    reset_unix: Some(1_786_011_600),
                }),
                seven_day: None,
                scoped: Vec::new(),
                extra: None,
            }),
            codex: Some(CodexFetched {
                fetched_at_ms: 43,
                workspaces: vec![WorkspaceUsage {
                    email: None,
                    fetched_at_ms: None,
                    reset_credits: None,
                    account_id: "ws-1".into(),
                    name: Some("Personal".into()),
                    plan_type: Some("prolite".into()),
                    windows: vec![UsageWindow {
                        label: "weekly".into(),
                        used_percent: 80,
                        reset_unix: Some(1_786_330_868),
                        scope: None,
                    }],
                    credits_balance: None,
                    active: true,
                }],
            }),
            claude_extras: std::collections::BTreeMap::new(),
            agy: None,
            agy_previous: Vec::new(),
        }
    }

    #[test]
    fn each_antigravity_account_keeps_its_actual_response_time_after_switches() {
        let mut store = sample();
        let mut first = store.claude.clone().unwrap();
        first.account_id = Some("one@example.test".into());
        let mut second = first.clone();
        second.account_id = Some("two@example.test".into());
        second.fetched_at_ms += 1;
        store.agy = Some(first.clone()); // previous single-account store format
        merge_agy(&mut store, &second);
        assert_eq!(store.agy_previous, vec![first.clone()]);
        let mut later = first.clone();
        later.account_id = Some("ONE@example.test".into());
        later.fetched_at_ms += 10;
        merge_agy(&mut store, &later);
        merge_agy(&mut store, &first);
        assert_eq!(store.agy, Some(later));
        assert_eq!(store.agy_previous, vec![second]);
        first.account_id = None;
        let previous_store = store.clone();
        merge_agy(&mut store, &first);
        assert_eq!(store, previous_store);
    }

    #[test]
    fn partial_codex_refresh_keeps_only_targeted_seats_with_their_own_success_times() {
        let row = |id: &str, email: Option<&str>, fetched_at_ms| WorkspaceUsage {
            account_id: id.into(),
            email: email.map(str::to_owned),
            fetched_at_ms,
            active: true,
            ..Default::default()
        };
        let current = row("personal", Some("a@example.test"), Some(99));
        let batch = WorkspaceRefresh {
            rows: vec![current.clone()],
            targets: vec![
                ("personal".into(), Some("a@example.test".into())),
                ("team".into(), Some("A@EXAMPLE.TEST".into())),
            ],
            rate_limited: true,
        };
        let saved = CodexFetched {
            fetched_at_ms: 50,
            workspaces: vec![
                row("personal", Some("a@example.test"), Some(12)),
                row("team", Some("a@example.test"), None), // older store with a batch timestamp
                row("team", Some("b@example.test"), Some(14)),
                row("team", None, None),
            ],
        };
        let once = merge_codex(Some(saved), &batch, 100);
        let twice = merge_codex(Some(once), &batch, 110);
        assert_eq!(twice.workspaces.len(), 2);
        assert_eq!(twice.workspaces[0], current);
        let old = &twice.workspaces[1];
        assert_eq!(old.email.as_deref(), Some("a@example.test"));
        assert!(!old.active);
        assert_eq!(old.fetched_at_ms, Some(50));
        assert_eq!(
            crate::codex_usage::workspace_snapshot(old, twice.fetched_at_ms).fetched_at_ms,
            50
        );
    }

    #[test]
    fn roundtrips_both_providers_through_disk() {
        let dir = std::env::temp_dir().join(format!("qhud-store-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("fetched-usage.json");

        let store = sample();
        save_to(&path, &store).expect("save succeeds");
        assert_eq!(load_from(&path), store, "what was saved is what loads");
        save_to(&path, &store).expect("an existing Windows store can be replaced");

        // The atomic write must not leave its temp file behind.
        let leftovers: Vec<_> = std::fs::read_dir(&dir)
            .unwrap()
            .flatten()
            .filter(|e| e.file_name() != "fetched-usage.json")
            .collect();
        assert!(
            leftovers.is_empty(),
            "temp files left behind: {leftovers:?}"
        );
        std::fs::remove_dir_all(&dir).ok();
    }

    #[test]
    fn concurrent_refresh_results_are_all_preserved() {
        let path =
            std::env::temp_dir().join(format!("qhud-concurrent-store-{}.json", std::process::id()));
        save_to(&path, &FetchedStore::default()).unwrap();
        let barrier = std::sync::Arc::new(std::sync::Barrier::new(8));
        let handles: Vec<_> = (0..8)
            .map(|index| {
                let path = path.clone();
                let barrier = barrier.clone();
                std::thread::spawn(move || {
                    barrier.wait();
                    record_at(&path, |store| {
                        store
                            .claude_extras
                            .insert(format!("account-{index}"), sample().claude.unwrap());
                    })
                    .unwrap();
                })
            })
            .collect();
        for handle in handles {
            handle.join().unwrap();
        }
        assert_eq!(load_from(&path).claude_extras.len(), 8);
        std::fs::remove_file(path).unwrap();
    }

    #[test]
    fn extra_account_results_roundtrip_and_old_files_still_load() {
        let mut store = sample();
        store.claude_extras.insert(
            "/home/u/claude-personal".into(),
            CachedUsage {
                org_id: None,
                plan_name: None,
                reset_credits: None,
                fetched_at_ms: 99,
                account_id: Some("acct-2".into()),
                five_hour: None,
                seven_day: None,
                scoped: Vec::new(),
                extra: None,
            },
        );

        let json = serde_json::to_string(&store).unwrap();
        assert_eq!(parse(&json), store, "extras survive the round-trip");

        // A store written before claude_extras existed must still load.
        let old = r#"{"schema":1,"claude":null,"codex":null}"#;
        assert!(parse(old).claude_extras.is_empty());
    }

    #[test]
    fn junk_missing_or_foreign_content_reads_as_empty() {
        assert_eq!(parse("not json"), FetchedStore::default());
        assert_eq!(parse("{}"), FetchedStore::default());
        // Unknown fields (a future schema) must not break an old binary.
        assert_eq!(
            parse(r#"{"schema":1,"someday":{"x":1}}"#).schema,
            1,
            "unknown fields are ignored, known ones still read"
        );
        assert_eq!(
            load_from(std::path::Path::new("/nonexistent/qhud/store.json")),
            FetchedStore::default()
        );
    }
}
