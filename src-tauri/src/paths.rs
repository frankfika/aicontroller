use std::path::PathBuf;
use tauri::{AppHandle, Manager};

use crate::error::{AppError, AppResult};

pub fn app_data_dir(app: &AppHandle) -> AppResult<PathBuf> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| AppError::Other(format!("app_data_dir: {e}")))?;
    std::fs::create_dir_all(&dir)?;
    Ok(dir)
}

pub fn tools_config_path(app: &AppHandle) -> AppResult<PathBuf> {
    Ok(app_data_dir(app)?.join("tools-config.json"))
}

pub fn legacy_tools_config_path() -> Option<PathBuf> {
    std::env::current_dir()
        .ok()
        .map(|d| d.join("tools-config.json"))
        .filter(|p| p.exists())
}

pub fn home_dir() -> AppResult<PathBuf> {
    dirs::home_dir().ok_or_else(|| AppError::Other("home dir not available".into()))
}

pub fn alias_base_dir() -> AppResult<PathBuf> {
    let dir = home_dir()?.join(".claude").join("ai-manager");
    std::fs::create_dir_all(&dir)?;
    Ok(dir)
}

pub fn alias_json_path() -> AppResult<PathBuf> {
    Ok(alias_base_dir()?.join("claude-aliases.json"))
}

pub fn alias_zsh_path() -> AppResult<PathBuf> {
    Ok(alias_base_dir()?.join("claude-aliases.zsh"))
}

pub fn shell_snapshots_dir() -> AppResult<PathBuf> {
    Ok(home_dir()?.join(".claude").join("shell-snapshots"))
}

pub fn write_atomic(path: &std::path::Path, contents: &[u8]) -> AppResult<()> {
    let parent = path
        .parent()
        .ok_or_else(|| AppError::Other(format!("no parent for {}", path.display())))?;
    std::fs::create_dir_all(parent)?;
    let mut tmp = tempfile::NamedTempFile::new_in(parent)?;
    use std::io::Write;
    tmp.write_all(contents)?;
    tmp.flush()?;
    tmp.persist(path)
        .map_err(|e| AppError::Other(format!("persist tmp: {e}")))?;
    Ok(())
}

#[cfg(unix)]
pub fn chmod_secure(path: &std::path::Path) -> AppResult<()> {
    use std::os::unix::fs::PermissionsExt;
    let perms = std::fs::Permissions::from_mode(0o600);
    std::fs::set_permissions(path, perms)?;
    Ok(())
}

#[cfg(not(unix))]
pub fn chmod_secure(_path: &std::path::Path) -> AppResult<()> {
    Ok(())
}
