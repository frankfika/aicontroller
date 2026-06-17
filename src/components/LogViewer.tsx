import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useStore, type ToolConfig } from '../lib/store';
import { Terminal, Trash2, ScrollText, Search, X, Copy, Pause, Download } from 'lucide-react';
import { clsx } from 'clsx';
import { copyText } from '../lib/copy';
import { toastSuccess } from '../lib/toast';

interface Props {
  configId: string;
}

const EMPTY_ARRAY: { timestamp: number; text: string; type: 'stdout' | 'stderr' | 'system' }[] = [];

function stripAnsi(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\x1b\[[0-9;]*m/g, '');
}

function detectLogLevel(text: string): 'error' | 'warning' | 'info' {
  const lower = text.toLowerCase();
  if (
    lower.includes('error') ||
    lower.includes('fatal') ||
    lower.includes('exception') ||
    lower.includes('failed') ||
    lower.includes('panic')
  ) {
    return 'error';
  }
  if (
    lower.includes('warn') ||
    lower.includes('warning') ||
    lower.includes('deprecated')
  ) {
    return 'warning';
  }
  return 'info';
}

export default function LogViewer({ configId }: Props) {
  const allLogs = useStore(state => state.logs);
  const clearLogs = useStore(state => state.clearLogs);
  const configs = useStore(state => state.configs);

  const logs = useMemo(() => {
    if (configId === '__all__') {
      const entries: { timestamp: number; text: string; type: 'stdout' | 'stderr' | 'system'; source: string }[] = [];
      Object.entries(allLogs).forEach(([id, arr]) => {
        const name = configs.find(c => c.id === id)?.name || id;
        arr.forEach(log => entries.push({ ...log, source: name }));
      });
      return entries.sort((a, b) => a.timestamp - b.timestamp);
    }
    return (allLogs[configId] || EMPTY_ARRAY) as { timestamp: number; text: string; type: 'stdout' | 'stderr' | 'system'; source?: string }[];
  }, [allLogs, configId, configs]);

  const config = configId === '__all__'
    ? ({ id: '__all__', name: 'All Services' } as ToolConfig)
    : configs.find(c => c.id === configId);
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const lastLogCount = useRef(logs.length);

  // Smart auto-scroll: only scroll if user is near bottom
  useEffect(() => {
    if (!autoScroll || logs.length === lastLogCount.current) return;
    lastLogCount.current = logs.length;

    const container = containerRef.current;
    if (container) {
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;
      if (isNearBottom) {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [logs, autoScroll]);

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;
    if (!isNearBottom && autoScroll) {
      setAutoScroll(false);
    } else if (isNearBottom && !autoScroll) {
      setAutoScroll(true);
    }
  }, [autoScroll]);

  const filteredLogs = searchQuery.trim()
    ? logs.filter((log) => stripAnsi(log.text).toLowerCase().includes(searchQuery.toLowerCase()))
    : logs;

  const handleExportLogs = () => {
    const serviceName = config?.name || 'logs';
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filename = `${serviceName}_${timestamp}.log`;

    const content = filteredLogs
      .map((log) => {
        const time = new Date(log.timestamp).toISOString();
        const source = log.source ? `[${log.source}] ` : '';
        return `[${time}] ${source}${stripAnsi(log.text)}`;
      })
      .join('');

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toastSuccess(`Exported ${filteredLogs.length} log entries`);
  };

  if (!config) {
    return (
      <div className="bg-zinc-900 rounded-xl border border-zinc-800 h-[calc(100vh-180px)] flex items-center justify-center text-zinc-500">
        Select a tool to view logs
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 rounded-xl border border-zinc-800 h-[calc(100vh-180px)] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-950">
        <div className="flex items-center gap-2 text-zinc-400">
          <Terminal size={16} />
          <span className="text-sm font-medium">{config.name} Logs</span>
          <span className="text-xs text-zinc-600 ml-1">({logs.length})</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowSearch(!showSearch)}
            className={clsx(
              "p-1.5 rounded transition-colors",
              showSearch ? "text-indigo-400 bg-indigo-400/10" : "text-zinc-500 hover:text-zinc-300"
            )}
            title="Search logs"
          >
            <Search size={16} />
          </button>
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={clsx(
              "p-1.5 rounded transition-colors",
              autoScroll ? "text-emerald-400 bg-emerald-400/10" : "text-zinc-500 hover:text-zinc-300"
            )}
            title={autoScroll ? "Auto-scroll on" : "Auto-scroll off"}
          >
            {autoScroll ? <ScrollText size={16} /> : <Pause size={16} />}
          </button>
          <button
            onClick={handleExportLogs}
            disabled={filteredLogs.length === 0}
            className="text-zinc-500 hover:text-zinc-300 transition-colors p-1.5 rounded hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Export logs"
          >
            <Download size={16} />
          </button>
          <button
            onClick={() => {
              if (configId === '__all__') {
                Object.keys(allLogs).forEach(id => clearLogs(id));
              } else {
                clearLogs(configId);
              }
            }}
            className="text-zinc-500 hover:text-zinc-300 transition-colors p-1.5 rounded hover:bg-zinc-800"
            title="Clear Logs"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {showSearch && (
        <div className="px-4 py-2 border-b border-zinc-800 bg-zinc-950 flex items-center gap-2">
          <Search size={14} className="text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter logs..."
            className="flex-1 bg-transparent text-sm text-zinc-300 outline-none placeholder-zinc-600"
            autoFocus
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="text-zinc-500 hover:text-zinc-300">
              <X size={14} />
            </button>
          )}
          <span className="text-xs text-zinc-600">
            {filteredLogs.length}/{logs.length}
          </span>
        </div>
      )}

      {!autoScroll && logs.length > 0 && (
        <button
          onClick={() => {
            setAutoScroll(true);
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="absolute bottom-4 right-4 z-10 bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 transition-colors"
        >
          <Play size={12} />
          Resume auto-scroll
        </button>
      )}

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 font-mono text-sm relative"
      >
        {filteredLogs.length === 0 ? (
          <div className="text-zinc-600 text-center mt-10 italic">
            {searchQuery ? 'No matching logs.' : 'No logs available...'}
          </div>
        ) : (
          filteredLogs.map((log, i) => {
            const logLevel = log.type === 'stderr' ? 'error' : log.type === 'system' ? 'info' : detectLogLevel(log.text);
            return (
              <div
                key={`${log.timestamp}-${i}`}
                className={clsx(
                  "group flex gap-2 hover:bg-zinc-800/50 rounded px-1 -mx-1",
                  logLevel === 'error' && "bg-red-900/20",
                  logLevel === 'warning' && "bg-amber-900/20"
                )}
              >
                <span className="text-zinc-600 select-none flex-shrink-0 tabular-nums">
                  [{new Date(log.timestamp).toLocaleTimeString()}]
                </span>
                {log.source && (
                  <span className="text-xs text-zinc-500 bg-zinc-800 px-1 rounded flex-shrink-0 mt-0.5">
                    {log.source}
                  </span>
                )}
                <span
                  className={clsx(
                    "whitespace-pre-wrap break-all flex-1",
                    log.type === 'stderr' || logLevel === 'error' ? 'text-red-400 font-medium' :
                    logLevel === 'warning' ? 'text-amber-400' :
                    log.type === 'system' ? 'text-blue-400 italic' :
                    'text-zinc-300'
                  )}
                >
                  {stripAnsi(log.text)}
                </span>
                <button
                  onClick={() => copyText(log.text, 'Log line')}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-zinc-500 hover:text-zinc-300 flex-shrink-0 self-start mt-0.5"
                  title="Copy log line"
                >
                  <Copy size={12} />
                </button>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
