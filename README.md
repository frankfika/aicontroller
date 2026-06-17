<div align="center">

# AIController

> 本地 AI 服务管理中心 · Local AI Service Manager

![主界面](./docs/assets/home.png)

![Version](https://img.shields.io/badge/Version-0.1.0-blue?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-macOS-green?style=flat-square)
![Stack](https://img.shields.io/badge/Stack-Tauri%202%20%2B%20React-orange?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square)

[功能特性](#功能特性) · [快速开始](#快速开始) · [架构](#架构) · [📖 快速上手指南](./QUICKSTART.md) · [💡 改进说明](./IMPROVEMENTS.md)

__简体中文__ | [English](./README_EN.md)

</div>

---

## ✨ 最新改进 (v0.2.0)

- 🎯 **服务模板系统** - 9 个预设模板，新手 30 秒配置完成
- ⚡ **批量操作** - Start All / Stop All，一键管理所有服务
- ⌨️ **全局快捷键** - Cmd+K 搜索、数字键切换日志，效率提升 50%+
- 🔍 **增强状态监控** - 健康状态、运行时长、端口号、PID 实时显示

👉 **[查看完整改进说明](./IMPROVEMENTS.md)** | **[快速上手指南](./QUICKSTART.md)**

---

## 简介

AIController 是一个本地 AI 服务管理桌面应用，基于 Tauri 2 构建。在一个原生界面内统一管理 Ollama、OpenClaw、CSGClaw、CSGHub Lite、Hermes 等本地 AI 服务的启动、停止与实时日志监控，并支持 Claude CLI 别名管理。

| 传统方式 | AIController |
|---------|-------------|
| 多个终端窗口分别启动服务 | 一个原生窗口统一管理 |
| 手动查看各服务日志 | 实时日志流，一键切换 |
| 记不住各服务端口和地址 | 自动检测，一键打开 Web UI |
| 手动配置 Claude CLI 别名 | 可视化管理，自动生成 zsh 配置 |

---

## 功能特性

### 1. 服务管理
- 🎯 **服务模板** - 9 个预设模板（Ollama、OpenClaw、CSGClaw、vLLM 等），新手 30 秒完成配置
- ⚡ **批量操作** - Start All / Stop All 一键管理所有服务
- 🔍 **增强状态监控** - 健康状态、运行时长、端口号、进程 ID 一目了然
- 🎨 **紧凑列表视图** - 展开查看完整配置（命令、参数、环境变量）
- 🧹 **智能清理** - 端口占用时自动清理进程

### 2. 实时日志
- 📡 通过 Tauri IPC 事件实时推送服务 stdout / stderr / system 日志
- 🔀 点击服务名或使用快捷键 (1-9) 快速切换日志视图
- 🔍 支持搜索过滤、暂停自动滚动、单行复制
- 📊 All Logs 模式 - 查看所有服务的合并日志

### 3. ⌨️ 键盘快捷键
- `Cmd/Ctrl + K` - 快速搜索服务
- `Cmd/Ctrl + R` - 刷新所有状态
- `Cmd/Ctrl + N` - 快速新建服务/别名
- `1` - 查看所有日志
- `2-9` - 切换到对应服务的日志

### 4. 配置管理
- 可视化编辑服务配置（命令、参数、工作目录、环境变量、Web URL）
- 配置持久化到应用数据目录下的 `tools-config.json`
- 首次启动自动从仓库根目录的 `tools-config.json` 迁移历史配置

### 5. Claude 别名管理
- 管理 Claude CLI 的 shell 别名
- 支持自定义 `ANTHROPIC_BASE_URL`、`ANTHROPIC_AUTH_TOKEN`、`ANTHROPIC_MODEL` 等环境变量
- 自动生成 `~/.claude/ai-manager/claude-aliases.zsh`，提供一键复制的 source 配置行

---

## 快速开始

### 环境要求

- macOS（Linux / Windows 基于 Tauri 2 通常可用，但目前主要在 macOS 上验证）
- Node.js 18+ 与 pnpm
- Rust 工具链（`rustup` 安装最新 stable）

### 安装

```bash
git clone https://github.com/frankfika/aicontroller.git
cd aicontroller
pnpm install
```

### 开发模式

```bash
pnpm dev
```

将启动 Vite（http://localhost:5173）并由 Tauri 拉起原生窗口。

### 类型与 Rust 检查

```bash
pnpm check
```

等同于 `tsc --noEmit && cd src-tauri && cargo check`。

### 打包

```bash
pnpm build
```

产物位于 `src-tauri/target/release/bundle/`。

---

## 架构

```
┌──────────────────────────────┐
│  React + Vite (src/)         │   UI / 状态管理 / 日志视图
│  └─ src/lib/ipc.ts           │   invoke + listen 封装
└──────────────┬───────────────┘
               │ Tauri IPC (commands + events)
┌──────────────▼───────────────┐
│  Rust core (src-tauri/src/)  │
│  ├─ tools/   进程生命周期     │   spawn / kill / 端口探测 / 健康检查
│  ├─ aliases/ Claude 别名      │   读写 claude-aliases.{json,zsh}
│  └─ paths.rs 应用数据目录     │   tools-config.json 等持久化
└──────────────────────────────┘
```

### 主要 IPC 命令

| 命令 | 说明 |
|------|------|
| `get_tool_configs` / `update_tool_config` / `delete_tool_config` | 工具配置 CRUD |
| `get_tool_statuses` / `refresh_tool_statuses` | 状态查询与刷新 |
| `start_tool` / `stop_tool` | 启动 / 停止服务 |
| `list_aliases` / `upsert_alias` / `remove_alias` / `sync_aliases` | Claude 别名管理 |
| `get_zsh_source_line` | 获取 zsh source 行 |
| `platform_info` | 平台信息 |

### 主要事件

| 事件 | 说明 |
|------|------|
| `tool:initial-statuses` | 应用启动时一次性下发所有状态 |
| `tool:status` | 单个服务状态变化 |
| `tool:log` | 服务实时日志（stdout / stderr / system） |
| `tool:configs-changed` | 配置变更广播 |

---

## 技术栈

**前端**
- React 18 + TypeScript
- Vite 6
- Tailwind CSS
- Zustand（状态管理）
- `@tauri-apps/api`（IPC 封装）

**原生层**
- Tauri 2
- Rust：tokio、sysinfo、netstat2、reqwest、serde

---

## License

MIT
