mod aliases;
mod error;
mod paths;
mod tools;

use std::sync::Arc;
use std::time::Duration;

use tauri::{Emitter, Manager, RunEvent};
use tokio::sync::Mutex;

use crate::tools::{commands as tool_cmds, config as tool_config, process, SharedState, ToolsState};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| tracing_subscriber::EnvFilter::new("info")),
        )
        .try_init()
        .ok();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            tool_cmds::get_tool_configs,
            tool_cmds::update_tool_config,
            tool_cmds::delete_tool_config,
            tool_cmds::get_tool_statuses,
            tool_cmds::refresh_tool_statuses,
            tool_cmds::start_tool,
            tool_cmds::stop_tool,
            tool_cmds::platform_info,
            aliases::commands::list_aliases,
            aliases::commands::upsert_alias,
            aliases::commands::remove_alias,
            aliases::commands::get_zsh_source_line,
            aliases::commands::sync_aliases,
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            let configs = match tool_config::load_or_init(&handle) {
                Ok(c) => c,
                Err(e) => {
                    tracing::error!(?e, "failed to load tool configs");
                    Vec::new()
                }
            };
            let state: SharedState = Arc::new(Mutex::new(ToolsState::new(configs)));
            app.manage(state.clone());

            let initial_handle = handle.clone();
            let initial_state = state.clone();
            tauri::async_runtime::spawn(async move {
                let statuses = process::compute_statuses(&initial_state).await;
                {
                    let mut st = initial_state.lock().await;
                    for s in &statuses {
                        st.last_statuses.insert(s.id.clone(), s.status);
                    }
                }
                let _ = initial_handle.emit("tool:initial-statuses", &statuses);
            });

            let loop_handle = handle.clone();
            let loop_state = state.clone();
            tauri::async_runtime::spawn(async move {
                let mut interval = tokio::time::interval(Duration::from_secs(5));
                interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
                interval.tick().await;
                loop {
                    interval.tick().await;
                    let _ = process::refresh_and_broadcast(&loop_handle, &loop_state).await;
                }
            });

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while running tauri application")
        .run(|app, event| {
            if let RunEvent::ExitRequested { .. } | RunEvent::Exit = event {
                if let Some(state) = app.try_state::<SharedState>() {
                    let state = state.inner().clone();
                    tauri::async_runtime::block_on(async move {
                        process::stop_all(&state).await;
                    });
                }
            }
        });
}
