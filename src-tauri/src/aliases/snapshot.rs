use crate::aliases::{now_ms, safe_alias_name, ClaudeAlias};
use crate::error::AppResult;
use crate::paths;
use std::collections::BTreeMap;
use std::path::PathBuf;

pub fn latest_snapshot_path() -> AppResult<Option<PathBuf>> {
    let dir = paths::shell_snapshots_dir()?;
    if !dir.exists() {
        return Ok(None);
    }
    let mut newest: Option<(PathBuf, std::time::SystemTime)> = None;
    for entry in std::fs::read_dir(&dir)? {
        let Ok(entry) = entry else { continue };
        let name = entry.file_name();
        let name = name.to_string_lossy();
        if !name.starts_with("snapshot-zsh-") || !name.ends_with(".sh") {
            continue;
        }
        let Ok(meta) = entry.metadata() else { continue };
        let Ok(mt) = meta.modified() else { continue };
        let path = entry.path();
        match &newest {
            Some((_, prev)) if *prev >= mt => {}
            _ => newest = Some((path, mt)),
        }
    }
    Ok(newest.map(|(p, _)| p))
}

pub fn parse_snapshot(snapshot_path: &std::path::Path) -> AppResult<Vec<ClaudeAlias>> {
    let content = std::fs::read_to_string(snapshot_path)?;
    let lines: Vec<&str> = content.lines().collect();
    let header_re = regex::Regex::new(r"^([a-zA-Z0-9_-]+) \(\) \{$").unwrap();
    let env_re = regex::Regex::new(r#"([A-Z0-9_]+)="([^"]*)""#).unwrap();

    let mut out = Vec::new();
    let mut i = 0;
    while i < lines.len() {
        let header = lines[i].trim_end();
        let Some(caps) = header_re.captures(header) else {
            i += 1;
            continue;
        };
        let name = safe_alias_name(&caps[1]);

        let mut body = String::new();
        let mut j = i + 1;
        while j < lines.len() {
            let l = lines[j].trim_end();
            if l == "}" {
                break;
            }
            if !body.is_empty() {
                body.push(' ');
            }
            body.push_str(l.trim());
            j += 1;
        }
        i = j + 1;

        if !body.contains("command claude") {
            continue;
        }
        let Some(idx) = body.find(" command claude") else {
            continue;
        };
        let env_part = body[..idx].trim().to_string();
        let cmd_part = body[idx..].trim().to_string();

        let mut env = BTreeMap::new();
        for c in env_re.captures_iter(&env_part) {
            env.insert(c[1].to_string(), c[2].to_string());
        }

        let mut command = cmd_part
            .strip_prefix("command")
            .map(|s| s.trim().to_string())
            .unwrap_or(cmd_part);
        if let Some(stripped) = command.strip_suffix(r#""$@""#) {
            command = stripped.trim_end().to_string();
        }
        if !command.starts_with("claude") {
            continue;
        }

        out.push(ClaudeAlias {
            name,
            command,
            env,
            updated_at: now_ms(),
        });
    }
    Ok(out)
}
