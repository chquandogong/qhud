//! Read the current personal subscription tier through the official CLI's ACP handshake.

use serde_json::{Value, json};
use std::{path::Path, process::Stdio, time::Duration};
use tokio::io::{
    AsyncBufRead, AsyncBufReadExt, AsyncReadExt, AsyncWrite, AsyncWriteExt, BufReader,
};

const NO_TIER: &str = "Antigravity CLI did not confirm a personal subscription tier";
const MAX_FRAME: u64 = 64 * 1024;
const PERSONAL: &str = "oauth-personal";

async fn request(
    stdin: &mut (impl AsyncWrite + Unpin),
    stdout: &mut (impl AsyncBufRead + Unpin),
    id: u64,
    method: &str,
    params: Value,
) -> Result<Value, &'static str> {
    let message = json!({"jsonrpc":"2.0","id":id,"method":method,"params":params});
    let mut encoded = message.to_string().into_bytes();
    encoded.push(b'\n');
    stdin.write_all(&encoded).await.map_err(|_| NO_TIER)?;
    stdin.flush().await.map_err(|_| NO_TIER)?;

    let mut frame = Vec::new();
    stdout
        .take(MAX_FRAME + 1)
        .read_until(b'\n', &mut frame)
        .await
        .map_err(|_| NO_TIER)?;
    if frame.len() as u64 > MAX_FRAME || frame.last() != Some(&b'\n') {
        return Err(NO_TIER);
    }
    let mut reply: Value = serde_json::from_slice(&frame).map_err(|_| NO_TIER)?;
    // Accept only our own reply. Requests for consent, URLs, and provider
    // error descriptions are never shown, answered, or passed to the caller.
    if reply["jsonrpc"] != "2.0"
        || reply["id"].as_u64() != Some(id)
        || reply.get("method").is_some()
        || reply.get("error").is_some()
        || !reply["result"].is_object()
    {
        return Err(NO_TIER);
    }
    Ok(reply["result"].take())
}

async fn handshake(
    stdin: &mut (impl AsyncWrite + Unpin),
    stdout: &mut (impl AsyncBufRead + Unpin),
) -> Result<String, &'static str> {
    let ready = request(
        stdin,
        stdout,
        1,
        "initialize",
        json!({
            "protocolVersion":1,
            "clientCapabilities":{},
            "clientInfo":{"name":"qhud","version":env!("CARGO_PKG_VERSION")}
        }),
    )
    .await?;
    if ready["protocolVersion"].as_u64() != Some(1)
        || ready["agentCapabilities"]["_meta"]["antigravity"]["tier"].as_bool() != Some(true)
        || !ready["authMethods"]
            .as_array()
            .is_some_and(|methods| methods.iter().any(|method| method["id"] == PERSONAL))
    {
        return Err(NO_TIER);
    }

    let auth = request(
        stdin,
        stdout,
        2,
        "authenticate",
        json!({"methodId": PERSONAL}),
    )
    .await?;
    let tier = &auth["_meta"]["antigravity"]["tier"];
    let name = tier["name"].as_str().ok_or(NO_TIER)?.trim();
    if tier["id"].as_str().is_none_or(|id| id.trim().is_empty())
        || !name.chars().any(char::is_alphanumeric)
        || name.chars().count() > 80
        || !name
            .chars()
            .all(|c| c.is_alphanumeric() || matches!(c, ' ' | '-' | '+' | '(' | ')' | '.'))
    {
        return Err(NO_TIER);
    }
    Ok(name.to_owned())
}

pub async fn read(binary: &Path) -> Result<String, String> {
    let probe = async {
        let mut child = crate::agy_cli::command(binary)
            .arg("acp")
            .stdin(Stdio::piped())
            .spawn()
            .map_err(|_| NO_TIER)?;
        let mut stdin = child.stdin.take().ok_or(NO_TIER)?;
        let mut stdout = BufReader::new(child.stdout.take().ok_or(NO_TIER)?);
        let tier = handshake(&mut stdin, &mut stdout).await?;
        drop(stdin);
        if !child.wait().await.map_err(|_| NO_TIER)?.success() {
            return Err(NO_TIER);
        }
        Ok(tier)
    };
    tokio::time::timeout(Duration::from_secs(15), probe)
        .await
        .map_err(|_| "Antigravity CLI tier request timed out".to_owned())?
        .map_err(str::to_owned)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ready() -> Value {
        json!({"protocolVersion":1, "agentCapabilities":{"_meta":{"antigravity":{"tier":true}}},
               "authMethods":[{"id":PERSONAL}]})
    }

    fn response(id: u64, result: Value) -> Value {
        json!({"jsonrpc":"2.0","id":id,"result":result})
    }

    fn probe(replies: &[Value]) -> (Result<String, &'static str>, Vec<Value>) {
        let mut input = String::new();
        for reply in replies {
            input.push_str(&reply.to_string());
            input.push('\n');
        }
        let mut written = Vec::new();
        let result = tokio::runtime::Builder::new_current_thread()
            .build()
            .unwrap()
            .block_on(handshake(&mut written, &mut input.as_bytes()));
        let requests = written
            .split(|b| *b == b'\n')
            .filter(|line| !line.is_empty())
            .map(|line| serde_json::from_slice(line).unwrap())
            .collect();
        (result, requests)
    }

    #[test]
    fn returns_only_the_display_tier_from_the_personal_handshake() {
        let tier = json!({"id":"example-tier","name":"Google AI Pro","upgradeUri":"https://example.invalid/"});
        let (result, requests) = probe(&[
            response(1, ready()),
            response(2, json!({"_meta":{"antigravity":{"tier":tier}}})),
        ]);
        assert_eq!(result.as_deref(), Ok("Google AI Pro"));
        assert_eq!(requests.len(), 2);
        assert_eq!(requests[0]["params"]["clientInfo"]["name"], "qhud");
        assert_eq!(requests[0]["method"], "initialize");
        assert_eq!(requests[1]["method"], "authenticate");
        assert_eq!(requests[1]["params"], json!({"methodId":PERSONAL}));
    }

    #[test]
    fn stops_on_other_methods_entitlements_unsolicited_requests_and_mismatched_ids() {
        let mut unsupported = ready();
        unsupported["authMethods"] = json!([{"id":"oauth-business"}]);
        let mut missing_tier = ready();
        missing_tier["agentCapabilities"] = json!({});
        for first in [
            response(3, ready()),
            response(1, unsupported),
            response(1, missing_tier),
            json!({"jsonrpc":"2.0","id":1,"method":"session/request_permission","result":ready()}),
            response(1, json!({"extra":"x".repeat(MAX_FRAME as usize)})),
        ] {
            let (result, requests) = probe(&[first]);
            assert_eq!(result, Err(NO_TIER));
            assert_eq!(requests.len(), 1);
        }
        for second in [
            response(1, json!({})),
            json!({"jsonrpc":"2.0","id":2,"error":{"message":"sensitive-provider-detail"}}),
            response(
                2,
                json!({"_meta":{"antigravity":{"tier":{"id":"id","name":"link\ntext"}}}}),
            ),
        ] {
            let (result, requests) = probe(&[response(1, ready()), second]);
            assert_eq!(result, Err(NO_TIER));
            assert_eq!(requests.len(), 2);
        }
    }
}
