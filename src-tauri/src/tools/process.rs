use std::collections::HashSet;
use std::process::Stdio;
use std::time::Duration;

use serde::Serialize;
use sysinfo::{Pid, ProcessRefreshKind, RefreshKind, Signal, System};
use tauri::{AppHandle, Emitter};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

use crate::error::{AppError, AppResult};
use crate::tools::health;
use crate::tools::{ManagedChild, ProcessStatus, SharedState, Status, ToolConfig};

#[derive(Debug, Clone, Serialize)]
pub struct LogEvent {
    pub id: String,
    pub text: String,
    #[serde(rename = "type")]
    pub log_type: LogType,
}

#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum LogType {
    Stdout,
    Stderr,
    System,
}

#[derive(Debug, Clone, Serialize)]
pub struct StatusEvent {
    pub id: String,
    pub status: Status,
}

pub async fn start(app: &AppHandle, state: &SharedState, id: &str) -> AppResult<()> {
    let config = {
        let st = state.lock().await;
        if st.processes.contains_key(id) {
            return Err(AppError::AlreadyRunning);
        }
        st.configs
            .iter()
            .find(|c| c.id == id)
            .cloned()
            .ok_or_else(|| AppError::NotFound(format!("config {id} not found")))?
    };

    let mut cmd = Command::new(&config.command);
    cmd.args(&config.args);
    cmd.stdout(Stdio::piped());
    cmd.stderr(Stdio::piped());
    cmd.kill_on_drop(false);

    if let Some(cwd) = &config.cwd {
        if !cwd.trim().is_empty() {
            cmd.current_dir(cwd);
        }
    }

    if let Some(env) = &config.env {
        let mut env = env.clone();
        if id == "ollama" {
            if let Some(models) = env.get("OLLAMA_MODELS").cloned() {
                if !std::path::Path::new(&models).exists()
                    && std::fs::create_dir_all(&models).is_err()
                {
                    env.remove("OLLAMA_MODELS");
                }
            }
        }
        cmd.envs(env);
    }

    let mut child = cmd.spawn().map_err(|e| {
        AppError::Other(format!("spawn {} failed: {e}", config.command))
    })?;

    let pid = child.id();
    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    let started_at = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs() as i64;

    state.lock().await.processes.insert(
        id.to_string(),
        ManagedChild {
            child,
            pid,
            started_at,
        },
    );
    emit_status(app, id, Status::Running);

    if let Some(out) = stdout {
        spawn_log_pump(app.clone(), id.to_string(), out, LogType::Stdout);
    }
    if let Some(err) = stderr {
        spawn_log_pump(app.clone(), id.to_string(), err, LogType::Stderr);
    }

    spawn_exit_watcher(app.clone(), state.clone(), id.to_string());

    Ok(())
}

fn spawn_log_pump<R>(app: AppHandle, id: String, reader: R, log_type: LogType)
where
    R: tokio::io::AsyncRead + Unpin + Send + 'static,
{
    tokio::spawn(async move {
        let mut lines = BufReader::new(reader).lines();
        loop {
            match lines.next_line().await {
                Ok(Some(line)) => {
                    let _ = app.emit(
                        "tool:log",
                        LogEvent {
                            id: id.clone(),
                            text: format!("{line}\n"),
                            log_type,
                        },
                    );
                }
                Ok(None) => break,
                Err(_) => break,
            }
        }
    });
}

fn spawn_exit_watcher(app: AppHandle, state: SharedState, id: String) {
    tokio::spawn(async move {
        loop {
            tokio::time::sleep(Duration::from_millis(500)).await;
            let mut st = state.lock().await;
            let mc = match st.processes.get_mut(&id) {
                Some(mc) => mc,
                None => return,
            };
            match mc.child.try_wait() {
                Ok(Some(status)) => {
                    let code = status.code().unwrap_or(-1);
                    let _ = app.emit(
                        "tool:log",
                        LogEvent {
                            id: id.clone(),
                            text: format!("\n[Process exited with code {code}]\n"),
                            log_type: LogType::System,
                        },
                    );
                    st.processes.remove(&id);
                    drop(st);
                    emit_status(&app, &id, Status::Stopped);
                    return;
                }
                Ok(None) => continue,
                Err(_) => {
                    st.processes.remove(&id);
                    drop(st);
                    emit_status(&app, &id, Status::Stopped);
                    return;
                }
            }
        }
    });
}

fn emit_status(app: &AppHandle, id: &str, status: Status) {
    let _ = app.emit(
        "tool:status",
        StatusEvent {
            id: id.to_string(),
            status,
        },
    );
}

pub async fn stop(app: &AppHandle, state: &SharedState, id: &str) -> AppResult<()> {
    let (managed_pid, config) = {
        let st = state.lock().await;
        let pid = st.processes.get(id).and_then(|mc| mc.pid);
        let config = st.configs.iter().find(|c| c.id == id).cloned();
        (pid, config)
    };
    let config = config.ok_or_else(|| AppError::NotFound(format!("config {id} not found")))?;

    let mut killed_any = false;

    if let Some(pid) = managed_pid {
        kill_pid(pid);
        killed_any = true;
    }

    let port = health::extract_port(&config);
    let mut external_pids = pids_listening_on(port);
    if let Some(pid) = managed_pid {
        external_pids.retain(|p| *p != pid);
    }
    for pid in &external_pids {
        kill_pid(*pid);
        killed_any = true;
    }

    if !killed_any {
        if !health::is_healthy(&config).await {
            return Err(AppError::NotRunning);
        }
        return Err(AppError::Other("Could not find process to stop".into()));
    }

    tokio::time::sleep(Duration::from_millis(800)).await;

    let mut still_alive = Vec::new();
    if let Some(pid) = managed_pid {
        if pid_alive(pid) {
            still_alive.push(pid);
        }
    }
    for pid in &external_pids {
        if pid_alive(*pid) {
            still_alive.push(*pid);
        }
    }
    if !still_alive.is_empty() {
        tokio::time::sleep(Duration::from_millis(2200)).await;
        for pid in still_alive {
            force_kill_pid(pid);
        }
    }

    {
        let mut st = state.lock().await;
        st.processes.remove(id);
        st.last_statuses.insert(id.to_string(), Status::Stopped);
    }
    emit_status(app, id, Status::Stopped);
    Ok(())
}

pub fn kill_pid(pid: u32) {
    let mut sys = System::new_with_specifics(
        RefreshKind::new().with_processes(ProcessRefreshKind::new()),
    );
    sys.refresh_processes(sysinfo::ProcessesToUpdate::All, true);
    if let Some(proc_) = sys.process(Pid::from_u32(pid)) {
        #[cfg(unix)]
        {
            proc_.kill_with(Signal::Term);
        }
        #[cfg(not(unix))]
        {
            let _ = proc_.kill();
        }
    }
}

pub fn force_kill_pid(pid: u32) {
    let mut sys = System::new_with_specifics(
        RefreshKind::new().with_processes(ProcessRefreshKind::new()),
    );
    sys.refresh_processes(sysinfo::ProcessesToUpdate::All, true);
    if let Some(proc_) = sys.process(Pid::from_u32(pid)) {
        #[cfg(unix)]
        {
            proc_.kill_with(Signal::Kill);
        }
        #[cfg(not(unix))]
        {
            let _ = proc_.kill();
        }
    }
}

pub fn pid_alive(pid: u32) -> bool {
    let mut sys = System::new_with_specifics(
        RefreshKind::new().with_processes(ProcessRefreshKind::new()),
    );
    sys.refresh_processes(sysinfo::ProcessesToUpdate::All, true);
    sys.process(Pid::from_u32(pid)).is_some()
}

pub fn pids_listening_on(port: Option<u16>) -> Vec<u32> {
    use netstat2::{
        get_sockets_info, AddressFamilyFlags, ProtocolFlags, ProtocolSocketInfo,
    };

    let Some(port) = port else { return Vec::new() };

    let af = AddressFamilyFlags::IPV4 | AddressFamilyFlags::IPV6;
    let proto = ProtocolFlags::TCP;
    let infos = match get_sockets_info(af, proto) {
        Ok(v) => v,
        Err(_) => return Vec::new(),
    };

    let our_pid = std::process::id();
    let mut out: HashSet<u32> = HashSet::new();
    for info in infos {
        let ProtocolSocketInfo::Tcp(tcp) = info.protocol_socket_info else {
            continue;
        };
        if tcp.local_port != port {
            continue;
        }
        for pid in info.associated_pids {
            if pid != our_pid {
                out.insert(pid);
            }
        }
    }
    out.into_iter().collect()
}

pub async fn compute_statuses(state: &SharedState) -> Vec<ProcessStatus> {
    let st = state.lock().await;
    let configs: Vec<ToolConfig> = st.configs.clone();
    let managed_info: std::collections::HashMap<String, (Option<u32>, i64)> = st
        .processes
        .iter()
        .map(|(id, mc)| (id.clone(), (mc.pid, mc.started_at)))
        .collect();
    drop(st);

    let mut tasks = Vec::with_capacity(configs.len());
    for c in configs {
        let managed = managed_info.get(&c.id).cloned();
        tasks.push(async move {
            let port = health::extract_port(&c);
            if let Some((pid, started_at)) = managed {
                ProcessStatus {
                    id: c.id.clone(),
                    status: Status::Running,
                    pid,
                    port,
                    started_at: Some(started_at),
                    healthy: Some(health::is_healthy(&c).await),
                }
            } else {
                let healthy = health::is_healthy(&c).await;
                ProcessStatus {
                    id: c.id,
                    status: if healthy { Status::Running } else { Status::Stopped },
                    pid: None,
                    port,
                    started_at: None,
                    healthy: Some(healthy),
                }
            }
        });
    }
    futures_join(tasks).await
}

async fn futures_join<F, T>(futs: Vec<F>) -> Vec<T>
where
    F: std::future::Future<Output = T> + Send + 'static,
    T: Send + 'static,
{
    let mut out = Vec::with_capacity(futs.len());
    let mut handles = Vec::with_capacity(futs.len());
    for f in futs {
        handles.push(tokio::spawn(async move { f.await }));
    }
    for h in handles {
        match h.await {
            Ok(v) => out.push(v),
            Err(_) => continue,
        }
    }
    out
}

pub async fn refresh_and_broadcast(app: &AppHandle, state: &SharedState) -> Vec<ProcessStatus> {
    let statuses = compute_statuses(state).await;
    let mut st = state.lock().await;
    for s in &statuses {
        let prev = st.last_statuses.get(&s.id).copied();
        if prev != Some(s.status) {
            st.last_statuses.insert(s.id.clone(), s.status);
            let _ = app.emit(
                "tool:status",
                StatusEvent {
                    id: s.id.clone(),
                    status: s.status,
                },
            );
        }
    }
    statuses
}

pub async fn stop_all(state: &SharedState) {
    let pids: Vec<u32> = {
        let st = state.lock().await;
        st.processes.values().filter_map(|mc| mc.pid).collect()
    };
    for pid in pids {
        kill_pid(pid);
    }
    tokio::time::sleep(Duration::from_millis(500)).await;
    let pids: Vec<u32> = {
        let st = state.lock().await;
        st.processes.values().filter_map(|mc| mc.pid).collect()
    };
    for pid in pids {
        if pid_alive(pid) {
            force_kill_pid(pid);
        }
    }
    state.lock().await.processes.clear();
}
