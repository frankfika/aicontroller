pub mod config;
pub mod scan;
pub mod health;
pub mod process;
pub mod commands;

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::process::Child;
use tokio::sync::Mutex;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ToolConfig {
    pub id: String,
    pub name: String,
    pub command: String,
    pub args: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub cwd: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub env: Option<HashMap<String, String>>,
    #[serde(rename = "webUrl", skip_serializing_if = "Option::is_none", default)]
    pub web_url: Option<String>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    Running,
    Stopped,
}

#[derive(Debug, Clone, Serialize)]
pub struct ProcessStatus {
    pub id: String,
    pub status: Status,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pid: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub port: Option<u16>,
    #[serde(rename = "startedAt", skip_serializing_if = "Option::is_none")]
    pub started_at: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub healthy: Option<bool>,
}

pub struct ManagedChild {
    pub child: Child,
    pub pid: Option<u32>,
    pub started_at: i64,
}

pub struct ToolsState {
    pub configs: Vec<ToolConfig>,
    pub processes: HashMap<String, ManagedChild>,
    pub last_statuses: HashMap<String, Status>,
}

impl ToolsState {
    pub fn new(configs: Vec<ToolConfig>) -> Self {
        Self {
            configs,
            processes: HashMap::new(),
            last_statuses: HashMap::new(),
        }
    }
}

pub type SharedState = Arc<Mutex<ToolsState>>;
