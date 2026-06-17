import { Play, Square, Settings, ExternalLink, ChevronDown, ChevronUp, Copy, Loader2, Clock, Activity } from 'lucide-react';
import { useStore, ToolConfig } from '../lib/store';
import { clsx } from 'clsx';
import { useState } from 'react';
import { copyText } from '../lib/copy';
import { toastSuccess, toastError } from '../lib/toast';
import { api, ipcErrorMessage } from '../lib/ipc';
import { diagnoseError, type ErrorDiagnosis } from '../lib/error-diagnosis';
import ErrorDialog from './ErrorDialog';

interface Props {
  config: ToolConfig;
  onEdit: () => void;
  onSelectLog: () => void;
  isSelectedLog: boolean;
}

function formatUptime(startedAt: number | undefined): string {
  if (!startedAt) return '';
  const now = Date.now();
  const seconds = Math.floor((now - startedAt * 1000) / 1000);

  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

export default function ServiceCard({ config, onEdit, onSelectLog, isSelectedLog }: Props) {
  const statusInfo = useStore(state => state.statuses[config.id]);
  const status = statusInfo?.status || 'stopped';
  const isRunning = status === 'running';
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [errorDiagnosis, setErrorDiagnosis] = useState<ErrorDiagnosis | null>(null);

  const handleStart = async () => {
    setLoading(true);
    try {
      await api.startTool(config.id);
      toastSuccess(`${config.name} started`);
      await api.refreshStatuses().catch(() => null);
    } catch (e) {
      const errorMsg = ipcErrorMessage(e, 'Start failed');
      toastError(errorMsg);
      const diagnosis = diagnoseError(errorMsg, config.name);
      setErrorDiagnosis(diagnosis);
    }
    setLoading(false);
  };

  const handleStop = async () => {
    setLoading(true);
    try {
      await api.stopTool(config.id);
      toastSuccess(`${config.name} stopped`);
      await api.refreshStatuses().catch(() => null);
    } catch (e) {
      const errorMsg = ipcErrorMessage(e, 'Stop failed');
      toastError(errorMsg);
      const diagnosis = diagnoseError(errorMsg, config.name);
      setErrorDiagnosis(diagnosis);
    }
    setLoading(false);
  };

  return (
    <>
      <div
        className={clsx(
          "bg-white border transition-all duration-200",
          isSelectedLog ? "border-indigo-500 bg-indigo-50/30" : "border-zinc-200 hover:border-zinc-300"
        )}
      >
      <div className="px-3 py-2 flex items-center gap-2">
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

        <div
          className="min-w-0 flex-shrink-0 w-32 cursor-pointer"
          onClick={onSelectLog}
        >
          <div className="font-medium text-sm text-zinc-900 truncate" title={config.name}>
            {config.name}
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-zinc-500 uppercase tracking-wide">
              {status}
            </span>
            {isRunning && statusInfo?.healthy !== undefined && (
              <span className={clsx(
                "w-1.5 h-1.5 rounded-full",
                statusInfo.healthy ? "bg-emerald-500" : "bg-amber-500"
              )} title={statusInfo.healthy ? "Healthy" : "Unhealthy"} />
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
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
          {isRunning && statusInfo && (
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              {statusInfo.startedAt && (
                <span className="flex items-center gap-1" title="Uptime">
                  <Clock size={10} />
                  {formatUptime(statusInfo.startedAt)}
                </span>
              )}
              {statusInfo.port && (
                <span className="flex items-center gap-1" title="Port">
                  <Activity size={10} />
                  :{statusInfo.port}
                </span>
              )}
              {statusInfo.pid && (
                <span className="font-mono" title="Process ID">
                  PID {statusInfo.pid}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {!isRunning ? (
            <button
              onClick={handleStart}
              disabled={loading}
              className="bg-zinc-900 hover:bg-zinc-800 text-white px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors disabled:opacity-50 min-w-[60px] justify-center"
              title="Start service"
            >
              {loading ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
              {loading ? '...' : 'Start'}
            </button>
          ) : (
            <button
              onClick={handleStop}
              disabled={loading}
              className="bg-red-50 hover:bg-red-100 text-red-600 px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors disabled:opacity-50 min-w-[60px] justify-center"
              title="Stop service"
            >
              {loading ? <Loader2 size={12} className="animate-spin" /> : <Square size={12} />}
              {loading ? '...' : 'Stop'}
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

      {expanded && (
        <div className="px-3 pb-2 pt-1 border-t border-zinc-100 bg-zinc-50/50 space-y-2">
          <div>
            <div className="text-xs font-medium text-zinc-600 mb-1">Command</div>
            <div className="text-xs text-zinc-700 font-mono bg-white border border-zinc-200 rounded px-2 py-1.5 break-all">
              {config.command} {config.args.join(' ')}
            </div>
          </div>

          {config.cwd && (
            <div>
              <div className="text-xs font-medium text-zinc-600 mb-1">Working Directory</div>
              <div className="text-xs text-zinc-700 font-mono bg-white border border-zinc-200 rounded px-2 py-1.5 break-all">
                {config.cwd}
              </div>
            </div>
          )}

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

      {errorDiagnosis && (
        <ErrorDialog
          diagnosis={errorDiagnosis}
          onClose={() => setErrorDiagnosis(null)}
        />
      )}
    </>
  );
}
