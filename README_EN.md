<div align="center">

# AIController

> Local AI Service Manager · 本地 AI 服务管理中心

![Home](./docs/assets/home.png)

![Version](https://img.shields.io/badge/Version-0.1.0-blue?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-macOS-green?style=flat-square)
![Stack](https://img.shields.io/badge/Stack-Tauri%202%20%2B%20React-orange?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square)

[Features](#features) · [Quick Start](#quick-start) · [Architecture](#architecture)

[简体中文](./README.md) | __English__

</div>

---

## Introduction

AIController is a native desktop app for managing local AI services, built on Tauri 2. Start, stop, and monitor Ollama, OpenClaw, CSGClaw, CSGHub Lite, and Hermes from one window — and manage Claude CLI shell aliases at the same time.

| Traditional Way | AIController |
|----------------|-------------|
| Multiple terminals to start services | One native window for everything |
| Manually check each service log | Real-time log streaming, one click to switch |
| Remember ports and URLs manually | Auto-detect, one-click to open Web UI |
| Manually configure Claude CLI aliases | Visual management, auto-generate zsh config |

---

## Features

### 1. Service Management
- Auto-detect locally installed AI services (Ollama, OpenClaw, CSGClaw, CSGHub Lite, Hermes)
- One-click start / stop, with port-based fallback to clean stale processes
- Real-time status (green pulse = running)
- Compact list view, expandable to show full command, args, and env vars

### 2. Live Logs
- stdout / stderr / system log streaming via Tauri IPC events
- Click any service name to switch log view
- Search, pause auto-scroll, copy any line

### 3. Configuration
- Visual editor for command, args, working dir, env vars, and web URL
- Stored in `tools-config.json` under the OS app-data directory
- First launch migrates legacy `tools-config.json` from the repo root if present

### 4. Claude Alias Management
- Manage Claude CLI shell aliases
- Custom env vars (`ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_MODEL`, …)
- Auto-generates `~/.claude/ai-manager/claude-aliases.zsh` with a copy-ready source line

---

## Quick Start

### Requirements

- macOS (Linux / Windows generally work via Tauri 2 but are not actively tested)
- Node.js 18+ and pnpm
- Rust toolchain (latest stable via `rustup`)

### Install

```bash
git clone https://github.com/frankfika/aicontroller.git
cd aicontroller
pnpm install
```

### Develop

```bash
pnpm dev
```

Starts Vite (http://localhost:5173) and launches the Tauri window.

### Type-check & Rust check

```bash
pnpm check
```

Runs `tsc --noEmit && cd src-tauri && cargo check`.

### Build

```bash
pnpm build
```

Bundle output lands in `src-tauri/target/release/bundle/`.

---

## Architecture

```
┌──────────────────────────────┐
│  React + Vite (src/)         │   UI / state / log view
│  └─ src/lib/ipc.ts           │   invoke + listen wrappers
└──────────────┬───────────────┘
               │ Tauri IPC (commands + events)
┌──────────────▼───────────────┐
│  Rust core (src-tauri/src/)  │
│  ├─ tools/   process lifecycle│  spawn / kill / port probe / health
│  ├─ aliases/ Claude aliases   │  reads & writes claude-aliases.{json,zsh}
│  └─ paths.rs app-data paths   │  tools-config.json persistence
└──────────────────────────────┘
```

### IPC Commands

| Command | Purpose |
|---------|---------|
| `get_tool_configs` / `update_tool_config` / `delete_tool_config` | Tool config CRUD |
| `get_tool_statuses` / `refresh_tool_statuses` | Query / refresh statuses |
| `start_tool` / `stop_tool` | Start / stop services |
| `list_aliases` / `upsert_alias` / `remove_alias` / `sync_aliases` | Claude alias management |
| `get_zsh_source_line` | Returns the zsh source line |
| `platform_info` | Platform info |

### Events

| Event | Meaning |
|-------|---------|
| `tool:initial-statuses` | One-shot status snapshot at startup |
| `tool:status` | Status change for a single service |
| `tool:log` | Live log line (stdout / stderr / system) |
| `tool:configs-changed` | Config list changed |

---

## Tech Stack

**Frontend**
- React 18 + TypeScript
- Vite 6
- Tailwind CSS
- Zustand (state)
- `@tauri-apps/api` (IPC bindings)

**Native core**
- Tauri 2
- Rust: tokio, sysinfo, netstat2, reqwest, serde

---

## License

MIT
