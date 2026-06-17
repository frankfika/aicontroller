use std::time::Duration;

use once_cell::sync::Lazy;
use reqwest::Client;

use crate::tools::ToolConfig;

static HTTP: Lazy<Client> = Lazy::new(|| {
    Client::builder()
        .timeout(Duration::from_millis(1500))
        .connect_timeout(Duration::from_millis(800))
        .danger_accept_invalid_certs(true)
        .redirect(reqwest::redirect::Policy::limited(3))
        .build()
        .expect("build reqwest client")
});

fn health_url(config: &ToolConfig) -> Option<String> {
    let raw = config.web_url.as_deref()?;
    let parsed = parse_url(raw)?;

    let path = match config.id.as_str() {
        "openclaw" => "/health",
        "csgclaw" => "/healthz",
        "ollama" => "/api/version",
        _ => "/",
    };

    Some(format!("{}://{}{}", parsed.scheme, parsed.authority, path))
}

pub async fn is_healthy(config: &ToolConfig) -> bool {
    let Some(url) = health_url(config) else {
        return false;
    };
    match HTTP.get(&url).send().await {
        Ok(res) => res.status().is_success(),
        Err(_) => false,
    }
}

pub fn extract_port(config: &ToolConfig) -> Option<u16> {
    let raw = config.web_url.as_deref()?;
    let parsed = parse_url(raw)?;
    parsed
        .authority
        .rsplit(':')
        .next()
        .and_then(|p| p.parse::<u16>().ok())
}

struct Parsed<'a> {
    scheme: &'a str,
    authority: &'a str,
}

fn parse_url(input: &str) -> Option<Parsed<'_>> {
    let (scheme, rest) = input.split_once("://")?;
    let authority_path = rest.split('?').next().unwrap_or(rest);
    let authority = authority_path.split('/').next().unwrap_or(authority_path);
    Some(Parsed { scheme, authority })
}
