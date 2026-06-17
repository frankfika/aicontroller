import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';

export interface ToolConfig {
  id: string;
  name: string;
  command: string;
  args: string[];
  cwd?: string;
  env?: Record<string, string>;
  webUrl?: string;
}

export interface ProcessStatus {
  id: string;
  status: 'running' | 'stopped';
  pid?: number;
  port?: number;
  startedAt?: number;
  healthy?: boolean;
}

export interface AliasInput {
  name: string;
  command: string;
  env: Record<string, string | null>;
}

export interface ClaudeAlias {
  name: string;
  command: string;
  env: Record<string, string>;
  secretKeys: string[];
  updatedAt: number;
}

export interface PlatformInfo {
  os: 'macos' | 'linux' | 'windows' | 'unknown';
  supportsZshAliases: boolean;
}

export interface LogEvent {
  id: string;
  text: string;
  type: 'stdout' | 'stderr' | 'system';
}

export interface StatusEvent {
  id: string;
  status: 'running' | 'stopped';
}

export const api = {
  getConfigs: () => invoke<ToolConfig[]>('get_tool_configs'),
  updateConfig: (config: ToolConfig) => invoke<ToolConfig>('update_tool_config', { config }),
  deleteConfig: (id: string) => invoke<void>('delete_tool_config', { id }),
  getStatuses: () => invoke<ProcessStatus[]>('get_tool_statuses'),
  refreshStatuses: () => invoke<ProcessStatus[]>('refresh_tool_statuses'),
  startTool: (id: string) => invoke<void>('start_tool', { id }),
  stopTool: (id: string) => invoke<void>('stop_tool', { id }),
  listAliases: () => invoke<ClaudeAlias[]>('list_aliases'),
  upsertAlias: (input: AliasInput) => invoke<{ name: string }>('upsert_alias', { input }),
  removeAlias: (name: string) => invoke<void>('remove_alias', { name }),
  getZshSourceLine: () => invoke<string>('get_zsh_source_line'),
  syncAliases: () => invoke<ClaudeAlias[]>('sync_aliases'),
  platform: () => invoke<PlatformInfo>('platform_info'),
};

export const events = {
  onStatus: (cb: (e: StatusEvent) => void): Promise<UnlistenFn> =>
    listen<StatusEvent>('tool:status', (e) => cb(e.payload)),
  onLog: (cb: (e: LogEvent) => void): Promise<UnlistenFn> =>
    listen<LogEvent>('tool:log', (e) => cb(e.payload)),
  onInitialStatuses: (cb: (s: ProcessStatus[]) => void): Promise<UnlistenFn> =>
    listen<ProcessStatus[]>('tool:initial-statuses', (e) => cb(e.payload)),
  onConfigsChanged: (cb: (c: ToolConfig[]) => void): Promise<UnlistenFn> =>
    listen<ToolConfig[]>('tool:configs-changed', (e) => cb(e.payload)),
};

export function ipcErrorMessage(e: unknown, fallback = 'Operation failed'): string {
  if (typeof e === 'string') return e;
  if (e instanceof Error) return e.message;
  if (e && typeof e === 'object' && 'message' in e) {
    const m = (e as { message: unknown }).message;
    if (typeof m === 'string') return m;
  }
  return fallback;
}
