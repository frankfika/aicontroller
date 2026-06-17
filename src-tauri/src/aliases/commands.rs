use std::collections::BTreeMap;

use serde::Deserialize;
use tauri::{AppHandle, Emitter};

use crate::aliases::{now_ms, safe_alias_name, snapshot, store, to_public, zsh, ClaudeAlias, ClaudeAliasPublic};
use crate::error::{AppError, AppResult};

#[derive(Debug, Deserialize)]
pub struct AliasInput {
    pub name: String,
    #[serde(default)]
    pub command: String,
    #[serde(default)]
    pub env: BTreeMap<String, serde_json::Value>,
}

fn ensure_initialized() -> AppResult<Vec<ClaudeAlias>> {
    let existing = store::load()?;
    if !existing.is_empty() {
        return Ok(existing);
    }
    let Some(snap) = snapshot::latest_snapshot_path()? else {
        return Ok(Vec::new());
    };
    let parsed = snapshot::parse_snapshot(&snap)?;
    if !parsed.is_empty() {
        store::save(&parsed)?;
        if cfg!(unix) {
            zsh::write_zsh(&parsed)?;
        }
    }
    Ok(parsed)
}

#[tauri::command]
pub async fn list_aliases() -> AppResult<Vec<ClaudeAliasPublic>> {
    let aliases = ensure_initialized()?;
    Ok(aliases.iter().map(to_public).collect())
}

#[tauri::command]
pub async fn upsert_alias(app: AppHandle, input: AliasInput) -> AppResult<ClaudeAlias> {
    let name = safe_alias_name(&input.name);
    if name.is_empty() {
        return Err(AppError::Invalid("alias name is required".into()));
    }
    if name.len() > 64 {
        return Err(AppError::Invalid("alias name too long".into()));
    }

    let mut aliases = ensure_initialized()?;
    let prev = aliases.iter().find(|a| a.name == name).cloned();

    let mut command = input.command.trim().to_string();
    if command.is_empty() {
        command = "claude".into();
    }
    if !command.starts_with("claude") {
        command = format!("claude {command}");
    }
    if command.len() > 4096 {
        return Err(AppError::Invalid("command too long".into()));
    }

    let mut env = prev.as_ref().map(|p| p.env.clone()).unwrap_or_default();
    for (k, v) in input.env.iter() {
        match v {
            serde_json::Value::Null => {
                env.remove(k);
            }
            serde_json::Value::String(s) => {
                env.insert(k.clone(), s.clone());
            }
            _ => {
                env.insert(k.clone(), v.to_string());
            }
        }
    }

    let next = ClaudeAlias {
        name: name.clone(),
        command,
        env,
        updated_at: now_ms(),
    };

    if let Some(idx) = aliases.iter().position(|a| a.name == name) {
        aliases[idx] = next.clone();
    } else {
        aliases.push(next.clone());
    }
    store::save(&aliases)?;
    if cfg!(unix) {
        zsh::write_zsh(&aliases)?;
    }
    let _ = app.emit("alias:changed", &name);
    Ok(next)
}

#[tauri::command]
pub async fn remove_alias(app: AppHandle, name: String) -> AppResult<()> {
    let safe = safe_alias_name(&name);
    let mut aliases = ensure_initialized()?;
    let before = aliases.len();
    aliases.retain(|a| a.name != safe);
    if aliases.len() == before {
        return Err(AppError::NotFound(format!("alias {safe} not found")));
    }
    store::save(&aliases)?;
    if cfg!(unix) {
        zsh::write_zsh(&aliases)?;
    }
    let _ = app.emit("alias:changed", &safe);
    Ok(())
}

#[tauri::command]
pub async fn get_zsh_source_line() -> AppResult<String> {
    zsh::source_line()
}

#[tauri::command]
pub async fn sync_aliases(app: AppHandle) -> AppResult<Vec<ClaudeAliasPublic>> {
    let Some(snap) = snapshot::latest_snapshot_path()? else {
        return list_aliases().await;
    };
    let parsed = snapshot::parse_snapshot(&snap)?;
    let mut current = store::load()?;
    let known: std::collections::HashSet<String> = current.iter().map(|a| a.name.clone()).collect();
    let mut added = 0;
    for a in parsed {
        if !known.contains(&a.name) {
            current.push(a);
            added += 1;
        }
    }
    if added > 0 {
        store::save(&current)?;
        if cfg!(unix) {
            zsh::write_zsh(&current)?;
        }
    }
    let _ = app.emit("alias:changed", added);
    Ok(current.iter().map(to_public).collect())
}
