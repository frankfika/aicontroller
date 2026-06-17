use std::path::Path;
use tauri::AppHandle;

use crate::error::{AppError, AppResult};
use crate::paths;
use crate::tools::ToolConfig;

pub fn load_or_init(app: &AppHandle) -> AppResult<Vec<ToolConfig>> {
    let target = paths::tools_config_path(app)?;

    if !target.exists() {
        if let Some(legacy) = paths::legacy_tools_config_path() {
            if let Ok(bytes) = std::fs::read(&legacy) {
                paths::write_atomic(&target, &bytes)?;
            }
        }
    }

    let mut configs: Vec<ToolConfig> = if target.exists() {
        let bytes = std::fs::read(&target)?;
        if bytes.is_empty() {
            Vec::new()
        } else {
            serde_json::from_slice(&bytes).unwrap_or_default()
        }
    } else {
        Vec::new()
    };

    sanitize_csgclaw_token(&mut configs);
    merge_in_detected(&mut configs);

    save(&target, &configs)?;
    Ok(configs)
}

pub fn save(path: &Path, configs: &[ToolConfig]) -> AppResult<()> {
    let bytes = serde_json::to_vec_pretty(configs)?;
    paths::write_atomic(path, &bytes)
}

pub fn upsert(configs: &mut Vec<ToolConfig>, config: ToolConfig) -> ToolConfig {
    if let Some(idx) = configs.iter().position(|c| c.id == config.id) {
        configs[idx] = config.clone();
    } else {
        configs.push(config.clone());
    }
    config
}

pub fn delete(configs: &mut Vec<ToolConfig>, id: &str) -> AppResult<()> {
    let before = configs.len();
    configs.retain(|c| c.id != id);
    if configs.len() == before {
        return Err(AppError::NotFound(format!("config {id} not found")));
    }
    Ok(())
}

pub fn validate(config: &ToolConfig) -> AppResult<()> {
    if config.id.trim().is_empty() {
        return Err(AppError::Invalid("id is required".into()));
    }
    if config.name.trim().is_empty() {
        return Err(AppError::Invalid("name is required".into()));
    }
    if config.command.trim().is_empty() {
        return Err(AppError::Invalid("command is required".into()));
    }
    if config.id.len() > 128 || config.name.len() > 256 || config.command.len() > 4096 {
        return Err(AppError::Invalid("field too long".into()));
    }
    Ok(())
}

fn sanitize_csgclaw_token(configs: &mut [ToolConfig]) {
    for c in configs.iter_mut() {
        if c.id != "csgclaw" {
            continue;
        }
        let Some(web_url) = &c.web_url else { continue };
        let Ok(mut url) = url_lite::Url::parse(web_url) else {
            continue;
        };
        if let Some(token) = url.token() {
            if token == "your_access_token" || token.contains('*') {
                url.remove_token();
                c.web_url = Some(url.to_string());
            }
        }
    }
}

fn merge_in_detected(configs: &mut Vec<ToolConfig>) {
    let detected = crate::tools::scan::scan_local_tools();
    let existing: std::collections::HashSet<String> = configs.iter().map(|c| c.id.clone()).collect();
    for d in detected {
        if !existing.contains(&d.id) {
            configs.push(d);
        }
    }
}

mod url_lite {
    pub struct Url {
        scheme: String,
        host: String,
        path: String,
        query: Vec<(String, String)>,
    }

    impl Url {
        pub fn parse(input: &str) -> Result<Self, ()> {
            let (scheme, rest) = input.split_once("://").ok_or(())?;
            let (authority_path, query) = match rest.split_once('?') {
                Some((a, q)) => (a, Some(q)),
                None => (rest, None),
            };
            let (host, path) = match authority_path.find('/') {
                Some(i) => (&authority_path[..i], &authority_path[i..]),
                None => (authority_path, ""),
            };
            let mut q = Vec::new();
            if let Some(qs) = query {
                if !qs.is_empty() {
                    for pair in qs.split('&') {
                        let (k, v) = pair.split_once('=').unwrap_or((pair, ""));
                        q.push((k.to_string(), v.to_string()));
                    }
                }
            }
            Ok(Self {
                scheme: scheme.to_string(),
                host: host.to_string(),
                path: path.to_string(),
                query: q,
            })
        }

        pub fn token(&self) -> Option<&str> {
            self.query.iter().find(|(k, _)| k == "token").map(|(_, v)| v.as_str())
        }

        pub fn remove_token(&mut self) {
            self.query.retain(|(k, _)| k != "token");
        }

        pub fn to_string(&self) -> String {
            let path = if self.path.is_empty() { "/" } else { &self.path };
            if self.query.is_empty() {
                format!("{}://{}{}", self.scheme, self.host, path)
            } else {
                let qs = self
                    .query
                    .iter()
                    .map(|(k, v)| format!("{k}={v}"))
                    .collect::<Vec<_>>()
                    .join("&");
                format!("{}://{}{}?{}", self.scheme, self.host, path, qs)
            }
        }
    }
}
