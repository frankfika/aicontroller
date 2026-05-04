import { useEffect, useRef } from 'react';
import { useStore } from '../lib/store';
import { Terminal, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';

interface Props {
  configId: string;
}

const EMPTY_ARRAY: any[] = [];

export default function LogViewer({ configId }: Props) {
  const logs = useStore(state => state.logs[configId]) || EMPTY_ARRAY;
  const clearLogs = useStore(state => state.clearLogs);
  const config = useStore(state => state.configs.find(c => c.id === configId));
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  if (!config) {
    return (
      <div className="bg-zinc-900 rounded-xl border border-zinc-800 h-[600px] flex items-center justify-center text-zinc-500">
        Select a tool to view logs
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 rounded-xl border border-zinc-800 h-[600px] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-950">
        <div className="flex items-center gap-2 text-zinc-400">
          <Terminal size={16} />
          <span className="text-sm font-medium">{config.name} Logs</span>
        </div>
        <button 
          onClick={() => clearLogs(configId)}
          className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
          title="Clear Logs"
        >
          <Trash2 size={16} />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 font-mono text-sm">
        {logs.length === 0 ? (
          <div className="text-zinc-600 text-center mt-10 italic">
            No logs available...
          </div>
        ) : (
          logs.map((log, i) => (
            <div 
              key={i} 
              className={clsx(
                "whitespace-pre-wrap break-all mb-1",
                log.type === 'stderr' ? 'text-red-400' :
                log.type === 'system' ? 'text-blue-400 italic' :
                'text-zinc-300'
              )}
            >
              <span className="text-zinc-600 select-none mr-2">
                [{new Date(log.timestamp).toLocaleTimeString()}]
              </span>
              {log.text}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}