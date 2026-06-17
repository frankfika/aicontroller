pub mod store;
pub mod snapshot;
pub mod zsh;
pub mod commands;

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ClaudeAlias {
    pub name: String,
    pub command: String,
    #[serde(default)]
    pub env: BTreeMap<String, String>,
    #[serde(rename = "updatedAt", default)]
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct ClaudeAliasPublic {
    pub name: String,
    pub command: String,
    pub env: BTreeMap<String, String>,
    #[serde(rename = "secretKeys")]
    pub secret_keys: Vec<String>,
    #[serde(rename = "updatedAt")]
    pub updated_at: i64,
}

pub fn now_ms() -> i64 {
    use std::time::{SystemTime, UNIX_EPOCH};
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

pub fn safe_alias_name(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for c in input.chars() {
        if c.is_ascii_alphanumeric() || c == '_' || c == '-' {
            out.push(c);
        } else {
            out.push('_');
        }
    }
    out.chars().take(64).collect()
}

pub fn is_secret_key(key: &str) -> bool {
    let lc = key.to_ascii_lowercase();
    lc.contains("key") || lc.contains("token") || lc.contains("secret") || lc.contains("password")
}

pub fn mask_secret(value: &str) -> String {
    if value.is_empty() {
        return String::new();
    }
    if value.chars().count() <= 8 {
        return "********".to_string();
    }
    let head: String = value.chars().take(3).collect();
    let tail: String = value
        .chars()
        .rev()
        .take(3)
        .collect::<String>()
        .chars()
        .rev()
        .collect();
    format!("{head}********{tail}")
}

pub fn shell_quote(value: &str) -> String {
    let escaped = value.replace('\'', "'\"'\"'");
    format!("'{escaped}'")
}

pub fn to_public(alias: &ClaudeAlias) -> ClaudeAliasPublic {
    let mut env_masked = BTreeMap::new();
    let mut secret_keys = Vec::new();
    for (k, v) in &alias.env {
        if is_secret_key(k) {
            env_masked.insert(k.clone(), mask_secret(v));
            secret_keys.push(k.clone());
        } else {
            env_masked.insert(k.clone(), v.clone());
        }
    }
    ClaudeAliasPublic {
        name: alias.name.clone(),
        command: alias.command.clone(),
        env: env_masked,
        secret_keys,
        updated_at: alias.updated_at,
    }
}
