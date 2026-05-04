<div align="center">

# AIController

> Local AI Service Manager · 本地 AI 服务管理中心

![Home](./docs/assets/home.png)

![Version](https://img.shields.io/badge/Version-0.0.0-blue?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-macOS-green?style=flat-square)
![Stack](https://img.shields.io/badge/Stack-React%20%2B%20Express-orange?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square)

[Features](#-features) · [Screenshots](#-screenshots) · [Quick Start](#-quick-start) · [API](#-api)

[简体中文](./README.md) | __English__

</div>

---

## Introduction

AIController is a local AI service management dashboard. Manage Ollama, OpenClaw, CSGClaw, Hermes and other local AI services — start, stop, and monitor real-time logs — all from one interface. Also supports Claude CLI alias management.

| Traditional Way | AIController |
|----------------|-------------|
| Multiple terminals to start services | One dashboard for everything |
| Manually check each service log | Real-time log streaming, one click to switch |
| Remember ports and URLs manually | Auto-detect, one-click to open Web UI |
| Manually configure Claude CLI aliases | Visual management, auto-generate zsh config |

---

## Features

### 1. Service Management
- Auto-detect locally installed AI services (Ollama, OpenClaw, CSGClaw, CSGHub Lite, Hermes)
- One-click start / stop
- Real-time status monitoring (green pulse = running)
- Compact list view — all services visible on one screen
- Expand to view full config (command, args, env vars)

### 2. Live Logs
- Real-time log streaming via Socket.IO
- Supports stdout / stderr / system log types
- Click any service name to switch log view

![Logs](./docs/assets/logs.png)

### 3. Config Editor
- Visual editor for service config (command, args, cwd, env vars, Web URL)
- Add / edit / delete services
- Config persisted to local `tools-config.json`

![Config](./docs/assets/config.png)

### 4. Claude Alias Management
- Manage Claude CLI shell aliases
- Custom `ANTHROPIC_BASE_URL` and other env vars per alias
- Auto-generate zsh source line, one-click copy

---

## Screenshots

| Expanded Service Details | Config Editor |
|---|---|
| ![Details](./docs/assets/details.png) | ![Config](./docs/assets/config.png) |

---

## Quick Start

### Requirements

- Node.js 18+
- npm

### Install

```bash
git clone https://github.com/frankfika/aicontroller.git
cd aicontroller
npm install
```

### Development

```bash
npm run dev
```

Frontend: http://localhost:5173
Backend API: http://localhost:3001

### Production

```bash
npm run build
npm run pm2:start
# or
npm run start:prod
```

---

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/tools/configs` | List all service configs |
| POST | `/api/tools/configs` | Create/update service config |
| DELETE | `/api/tools/configs/:id` | Delete service config |
| GET | `/api/tools/statuses` | Get all service statuses |
| POST | `/api/tools/start/:id` | Start a service |
| POST | `/api/tools/stop/:id` | Stop a service |
| POST | `/api/tools/refresh` | Refresh service statuses |
| GET | `/api/aliases` | List Claude aliases |
| POST | `/api/aliases` | Create/update alias |
| DELETE | `/api/aliases/:name` | Delete alias |

---

## Tech Stack

**Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS, Zustand, Socket.IO Client

**Backend:** Express 4, Socket.IO 4, Node.js child_process

---

## License

MIT
