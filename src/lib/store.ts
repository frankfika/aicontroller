import { create } from 'zustand';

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

export interface LogEntry {
  id: string;
  timestamp: number;
  text: string;
  type: 'stdout' | 'stderr' | 'system';
}

interface AppState {
  configs: ToolConfig[];
  statuses: Record<string, ProcessStatus>;
  logs: Record<string, LogEntry[]>;
  setConfigs: (configs: ToolConfig[]) => void;
  setStatus: (id: string, status: ProcessStatus) => void;
  setStatuses: (statuses: ProcessStatus[]) => void;
  addLog: (log: Omit<LogEntry, 'timestamp'>) => void;
  clearLogs: (id: string) => void;
}

export const useStore = create<AppState>((set) => ({
  configs: [],
  statuses: {},
  logs: {},
  setConfigs: (configs) => set(() => ({ configs })),
  setStatus: (id, status) => set((state) => ({
    statuses: { ...state.statuses, [id]: status }
  })),
  setStatuses: (statuses) => set(() => {
    const newStatuses: Record<string, ProcessStatus> = {};
    statuses.forEach(s => {
      newStatuses[s.id] = s;
    });
    return { statuses: newStatuses };
  }),
  addLog: (log) => set((state) => {
    const entry: LogEntry = { ...log, timestamp: Date.now() };
    const prevLogs = state.logs[log.id] || [];
    // Keep only last 1000 logs to prevent memory leak
    const newLogs = [...prevLogs, entry].slice(-1000);
    return {
      logs: { ...state.logs, [log.id]: newLogs }
    };
  }),
  clearLogs: (id) => set((state) => ({
    logs: { ...state.logs, [id]: [] }
  }))
}));
