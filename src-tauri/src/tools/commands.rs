use tauri::{AppHandle, Emitter, State};

use crate::error::{AppError, AppResult};
use crate::paths;
use crate::tools::{config, process, ProcessStatus, SharedState, ToolConfig};

#[tauri::command]
pub async fn get_tool_configs(state: State<'_, SharedState>) -> AppResult<Vec<ToolConfig>> {
    let st = state.lock().await;
    Ok(st.configs.clone())
}

#[tauri::command]
pub async fn update_tool_config(
    app: AppHandle,
    state: State<'_, SharedState>,
    config: ToolConfig,
) -> AppResult<ToolConfig> {
    config::validate(&config)?;
    let mut st = state.lock().await;
    let saved = config::upsert(&mut st.configs, config);
    let path = paths::tools_config_path(&app)?;
    config::save(&path, &st.configs)?;
    let _ = app.emit("tool:configs-changed", &st.configs);
    Ok(saved)
}

#[tauri::command]
pub async fn delete_tool_config(
    app: AppHandle,
    state: State<'_, SharedState>,
    id: String,
) -> AppResult<()> {
    let mut st = state.lock().await;
    config::delete(&mut st.configs, &id)?;
    let path = paths::tools_config_path(&app)?;
    config::save(&path, &st.configs)?;
    let _ = app.emit("tool:configs-changed", &st.configs);
    Ok(())
}

#[tauri::command]
pub async fn get_tool_statuses(state: State<'_, SharedState>) -> AppResult<Vec<ProcessStatus>> {
    Ok(process::compute_statuses(&state.inner().clone()).await)
}

#[tauri::command]
pub async fn refresh_tool_statuses(
    app: AppHandle,
    state: State<'_, SharedState>,
) -> AppResult<Vec<ProcessStatus>> {
    Ok(process::refresh_and_broadcast(&app, &state.inner().clone()).await)
}

#[tauri::command]
pub async fn start_tool(
    app: AppHandle,
    state: State<'_, SharedState>,
    id: String,
) -> AppResult<()> {
    if id.trim().is_empty() {
        return Err(AppError::Invalid("id is required".into()));
    }
    let shared = state.inner().clone();
    process::start(&app, &shared, &id).await
}

#[tauri::command]
pub async fn stop_tool(
    app: AppHandle,
    state: State<'_, SharedState>,
    id: String,
) -> AppResult<()> {
    if id.trim().is_empty() {
        return Err(AppError::Invalid("id is required".into()));
    }
    let shared = state.inner().clone();
    process::stop(&app, &shared, &id).await
}

#[tauri::command]
pub async fn platform_info() -> AppResult<PlatformInfo> {
    let os = if cfg!(target_os = "macos") {
        "macos"
    } else if cfg!(target_os = "windows") {
        "windows"
    } else if cfg!(target_os = "linux") {
        "linux"
    } else {
        "unknown"
    };
    Ok(PlatformInfo {
        os: os.into(),
        supports_zsh_aliases: cfg!(unix),
    })
}

#[derive(serde::Serialize)]
pub struct PlatformInfo {
    pub os: String,
    #[serde(rename = "supportsZshAliases")]
    pub supports_zsh_aliases: bool,
}
