use crate::aliases::{shell_quote, ClaudeAlias};
use crate::error::AppResult;
use crate::paths;

pub fn write_zsh(aliases: &[ClaudeAlias]) -> AppResult<()> {
    let path = paths::alias_zsh_path()?;
    let mut lines: Vec<String> = Vec::new();
    lines.push("export AI_MANAGER_CLAUDE_ALIASES=1".to_string());
    for a in aliases {
        if a.name.is_empty() {
            continue;
        }
        let env_parts: Vec<String> = a
            .env
            .iter()
            .filter(|(k, _)| !k.is_empty())
            .map(|(k, v)| format!("{k}={}", shell_quote(v)))
            .collect();

        let command = a.command.trim();
        let cmd_with_args = if command.ends_with(r#""$@""#) || command.ends_with("$@") {
            command.to_string()
        } else {
            format!(r#"{command} "$@""#)
        };

        let mut parts = env_parts.clone();
        parts.push("command".to_string());
        parts.push(cmd_with_args);

        lines.push(String::new());
        lines.push(format!("{} () {{", a.name));
        lines.push(format!("\t{}", parts.join(" ")));
        lines.push("}".to_string());
    }

    let mut body = lines.join("\n");
    body.push('\n');
    paths::write_atomic(&path, body.as_bytes())?;
    paths::chmod_secure(&path)?;
    Ok(())
}

pub fn source_line() -> AppResult<String> {
    let path = paths::alias_zsh_path()?;
    Ok(format!("source {}", path.display()))
}
