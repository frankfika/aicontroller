use std::collections::HashMap;
use std::path::PathBuf;

use crate::tools::ToolConfig;

fn find_executable(name: &str) -> Option<String> {
    if let Ok(p) = which::which(name) {
        return Some(p.to_string_lossy().to_string());
    }
    let home = dirs::home_dir()?;
    let candidates = [
        home.join(".local/bin").join(name),
        home.join("bin").join(name),
        PathBuf::from(format!("/opt/homebrew/bin/{name}")),
        PathBuf::from(format!("/usr/local/bin/{name}")),
    ];
    for p in candidates {
        if p.exists() {
            return Some(p.to_string_lossy().to_string());
        }
    }
    None
}

fn parse_csgclaw_web_url() -> String {
    let default = "http://127.0.0.1:18080/".to_string();
    let Some(home) = dirs::home_dir() else {
        return default;
    };
    let cfg_path = home.join(".csgclaw/config.toml");
    let Ok(content) = std::fs::read_to_string(&cfg_path) else {
        return default;
    };

    let token_re = regex::Regex::new(r#"access_token\s*=\s*"([^"]+)""#).unwrap();
    let addr_re = regex::Regex::new(r#"listen_addr\s*=\s*"([^"]+)""#).unwrap();

    let mut host = "127.0.0.1:18080".to_string();
    if let Some(c) = addr_re.captures(&content) {
        if let Some(addr) = c.get(1) {
            if let Some(port) = addr.as_str().rsplit(':').next() {
                host = format!("127.0.0.1:{port}");
            }
        }
    }

    let token = token_re
        .captures(&content)
        .and_then(|c| c.get(1).map(|m| m.as_str().trim().to_string()));
    let real_token = token
        .as_deref()
        .filter(|t| !t.is_empty() && *t != "your_access_token" && !t.contains('*'));
    match real_token {
        Some(t) => format!("http://{host}/?token={t}"),
        None => format!("http://{host}/"),
    }
}

pub fn scan_local_tools() -> Vec<ToolConfig> {
    let mut configs = Vec::new();

    if let Some(p) = find_executable("openclaw") {
        configs.push(ToolConfig {
            id: "openclaw".into(),
            name: "OpenClaw".into(),
            command: p,
            args: vec!["gateway".into()],
            cwd: None,
            env: None,
            web_url: Some("http://127.0.0.1:18789/".into()),
        });
    }

    if let Some(p) = find_executable("csgclaw") {
        configs.push(ToolConfig {
            id: "csgclaw".into(),
            name: "CSG Claw".into(),
            command: p,
            args: vec!["serve".into()],
            cwd: None,
            env: None,
            web_url: Some(parse_csgclaw_web_url()),
        });
    }

    if let Some(p) = find_executable("csghub-lite") {
        configs.push(ToolConfig {
            id: "csghub-lite".into(),
            name: "CSGHub Lite".into(),
            command: p,
            args: vec!["serve".into()],
            cwd: None,
            env: None,
            web_url: Some("http://127.0.0.1:11435/".into()),
        });
    }

    if let Some(p) = find_executable("ollama") {
        configs.push(ToolConfig {
            id: "ollama".into(),
            name: "Ollama".into(),
            command: p,
            args: vec!["serve".into()],
            cwd: None,
            env: None,
            web_url: Some("http://127.0.0.1:11434/".into()),
        });
    }

    if let Some(p) = find_executable("hermes") {
        configs.push(ToolConfig {
            id: "hermes".into(),
            name: "Hermes Agent".into(),
            command: p,
            args: vec![
                "dashboard".into(),
                "--no-open".into(),
                "--host".into(),
                "127.0.0.1".into(),
                "--port".into(),
                "9119".into(),
            ],
            cwd: None,
            env: None,
            web_url: Some("http://127.0.0.1:9119/".into()),
        });
    }

    let _: HashMap<String, ()> = HashMap::new();
    configs
}
