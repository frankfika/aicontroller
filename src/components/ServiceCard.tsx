import { Play, Square, Settings, ExternalLink, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import { useStore, ToolConfig } from '../lib/store';
import { clsx } from 'clsx';
import { useState } from 'react';

interface Props {
  config: ToolConfig;
  onEdit: () => void;
  onSelectLog: () => void;
  isSelectedLog: boolean;
}

const API_URL = import.meta.env.VITE_API_URL || window.location.origin;

export default function ServiceCard({ config, onEdit, onSelectLog, isSelectedLog }: Props) {
  const status = useStore(state => state.statuses[config.id]) || 'stopped';
  const isRunning = status === 'running';
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleStart = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/tools/start/${config.id}`, { method: 'POST' });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message = data?.message || data?.error || 'Start failed';
        alert(message);
      }
      await fetch(`${API_URL}/api/tools/refresh`, { method: 'POST' }).catch(() => null);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      alert('Copy failed');
    }
  };

  const handleStop = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/tools/stop/${config.id}`, { method: 'POST' });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message = data?.message || data?.error || 'Stop failed';
        alert(message);
      }
      await fetch(`${API_URL}/api/tools/refresh`, { method: 'POST' }).catch(() => null);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <div
      className={clsx(
        "bg-white border transition-all duration-200",
        isSelectedLog ? "border-indigo-500 bg-indigo-50/30" : "border-zinc-200 hover:border-zinc-300"
      )}
    >
      {/* Compact Row */}
      <div className="px-3 py-2 flex items-center gap-2">
        {/* Status Indicator */}
        <div
          className="cursor-pointer flex items-center gap-2 flex-shrink-0"
          onClick={onSelectLog}
          title={`${config.name} - ${status}`}
        >
          <span className={clsx(
            "w-2 h-2 rounded-full flex-shrink-0",
            isRunning ? "bg-emerald-500 animate-pulse" : "bg-zinc-300"
          )} />
        </div>

        {/* Name */}
        <div
          className="min-w-0 flex-shrink-0 w-32 cursor-pointer"
          onClick={onSelectLog}
        >
          <div className="font-medium text-sm text-zinc-900 truncate" title={config.name}>
            {config.name}
          </div>
          <div className="text-xs text-zinc-500 uppercase tracking-wide">
            {status}
          </div>
        </div>

        {/* Web URL */}
        <div className="min-w-0 flex-1">
          {config.webUrl ? (
            <a
              href={config.webUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-indigo-600 hover:text-indigo-700 font-mono truncate block"
              title={config.webUrl}
            >
              {config.webUrl}
            </a>
          ) : (
            <span className="text-xs text-zinc-400">No web UI</span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {!isRunning ? (
            <button
              onClick={handleStart}
              disabled={loading}
              className="bg-zinc-900 hover:bg-zinc-800 text-white px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors disabled:opacity-50"
              title="Start service"
            >
              <Play size={12} />
              Start
            </button>
          ) : (
            <button
              onClick={handleStop}
              disabled={loading}
              className="bg-red-50 hover:bg-red-100 text-red-600 px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors disabled:opacity-50"
              title="Stop service"
            >
              <Square size={12} />
              Stop
            </button>
          )}

          {config.webUrl && (
            <a
              href={config.webUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100 rounded transition-colors"
              title="Open Web UI"
            >
              <ExternalLink size={14} />
            </a>
          )}

          <button
            onClick={onEdit}
            className="p-1 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded transition-colors"
            title="Edit configuration"
          >
            <Settings size={14} />
          </button>

          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded transition-colors"
            title={expanded ? "Hide details" : "Show details"}
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="px-3 pb-2 pt-1 border-t border-zinc-100 bg-zinc-50/50 space-y-2">
          {/* Command */}
          <div>
            <div className="text-xs font-medium text-zinc-600 mb-1">Command</div>
            <div className="text-xs text-zinc-700 font-mono bg-white border border-zinc-200 rounded px-2 py-1.5 break-all">
              {config.command} {config.args.join(' ')}
            </div>
          </div>

          {/* Working Directory */}
          {config.cwd && (
            <div>
              <div className="text-xs font-medium text-zinc-600 mb-1">Working Directory</div>
              <div className="text-xs text-zinc-700 font-mono bg-white border border-zinc-200 rounded px-2 py-1.5 break-all">
                {config.cwd}
              </div>
            </div>
          )}

          {/* Environment Variables */}
          {config.env && Object.keys(config.env).length > 0 && (
            <div>
              <div className="text-xs font-medium text-zinc-600 mb-1">Environment Variables</div>
              <div className="text-xs text-zinc-700 font-mono bg-white border border-zinc-200 rounded px-2 py-1.5 space-y-1">
                {Object.entries(config.env).map(([key, value]) => (
                  <div key={key} className="flex gap-2">
                    <span className="text-zinc-500">{key}=</span>
                    <span className="break-all">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Web URL with Copy */}
          {config.webUrl && (
            <div>
              <div className="text-xs font-medium text-zinc-600 mb-1">Web Interface</div>
              <div className="flex items-center gap-2">
                <a
                  href={config.webUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-xs text-indigo-600 hover:text-indigo-700 font-mono bg-white border border-zinc-200 rounded px-2 py-1.5 break-all"
                >
                  {config.webUrl}
                </a>
                <button
                  onClick={() => copyText(config.webUrl || '')}
                  className="p-1.5 text-zinc-500 hover:text-zinc-700 hover:bg-white border border-zinc-200 rounded transition-colors"
                  title="Copy URL"
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
