use crate::aliases::{safe_alias_name, ClaudeAlias};
use crate::error::AppResult;
use crate::paths;

pub fn load() -> AppResult<Vec<ClaudeAlias>> {
    let path = paths::alias_json_path()?;
    if !path.exists() {
        return Ok(Vec::new());
    }
    let bytes = std::fs::read(&path)?;
    if bytes.is_empty() {
        return Ok(Vec::new());
    }
    let raw: serde_json::Value = serde_json::from_slice(&bytes).unwrap_or(serde_json::Value::Null);
    let arr = match raw {
        serde_json::Value::Array(a) => a,
        _ => return Ok(Vec::new()),
    };

    let mut out = Vec::with_capacity(arr.len());
    for item in arr {
        let Some(obj) = item.as_object() else { continue };
        let name = match obj.get("name").and_then(|v| v.as_str()) {
            Some(s) if !s.is_empty() => safe_alias_name(s),
            _ => continue,
        };
        let command = obj
            .get("command")
            .and_then(|v| v.as_str())
            .unwrap_or("claude")
            .to_string();
        let updated_at = obj
            .get("updatedAt")
            .and_then(|v| v.as_i64())
            .unwrap_or_else(crate::aliases::now_ms);
        let mut env = std::collections::BTreeMap::new();
        if let Some(e) = obj.get("env").and_then(|v| v.as_object()) {
            for (k, v) in e {
                if let Some(s) = v.as_str() {
                    env.insert(k.clone(), s.to_string());
                }
            }
        }
        out.push(ClaudeAlias {
            name,
            command,
            env,
            updated_at,
        });
    }
    Ok(out)
}

pub fn save(aliases: &[ClaudeAlias]) -> AppResult<()> {
    let path = paths::alias_json_path()?;
    let bytes = serde_json::to_vec_pretty(aliases)?;
    paths::write_atomic(&path, &bytes)?;
    paths::chmod_secure(&path)?;
    Ok(())
}
