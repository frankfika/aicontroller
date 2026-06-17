import { useEffect, useMemo, useState, useRef } from 'react';
import { useStore, ToolConfig } from '../lib/store';
import ServiceCard from '../components/ServiceCard';
import LogViewer from '../components/LogViewer';
import ConfigEditor from '../components/ConfigEditor';
import AliasCard, { type ClaudeAlias } from '../components/AliasCard';
import AliasEditor from '../components/AliasEditor';
import TemplateSelector from '../components/TemplateSelector';
import WelcomeGuide, { hasSeenWelcome } from '../components/WelcomeGuide';
import EmptyState from '../components/EmptyState';
import { Plus, RefreshCcw, Search, Copy, Play, Square } from 'lucide-react';
import { clsx } from 'clsx';
import { copyText } from '../lib/copy';
import { toastSuccess, toastError } from '../lib/toast';
import { api, ipcErrorMessage } from '../lib/ipc';
import { generateUniqueId, type ServiceTemplate } from '../lib/service-templates';
import { useKeyboardShortcuts } from '../lib/keyboard';

export default function Home() {
  const configs = useStore(state => state.configs);
  const statuses = useStore(state => state.statuses);
  const setConfigs = useStore(state => state.setConfigs);
  const [aliases, setAliases] = useState<ClaudeAlias[]>([]);
  const [zshSourceLine, setZshSourceLine] = useState<string>('');
  const [leftTab, setLeftTab] = useState<'services' | 'aliases'>('services');
  const [serviceQuery, setServiceQuery] = useState('');
  const [aliasQuery, setAliasQuery] = useState('');
  const [batchLoading, setBatchLoading] = useState(false);

  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [editorConfig, setEditorConfig] = useState<{ isOpen: boolean; config?: ToolConfig | null }>({
    isOpen: false,
    config: null
  });
  const [aliasEditor, setAliasEditor] = useState<{ isOpen: boolean; alias?: ClaudeAlias | null }>({
    isOpen: false,
    alias: null
  });
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showWelcome, setShowWelcome] = useState(!hasSeenWelcome());

  // Keyboard shortcuts
  useKeyboardShortcuts([
    {
      key: 'k',
      ctrlOrCmd: true,
      description: 'Focus search',
      handler: () => {
        searchInputRef.current?.focus();
      },
    },
    {
      key: 'r',
      ctrlOrCmd: true,
      description: 'Refresh all',
      handler: () => {
        refreshAll();
      },
    },
    {
      key: 'n',
      ctrlOrCmd: true,
      description: 'New service',
      handler: () => {
        if (leftTab === 'services') {
          setShowTemplateSelector(true);
        } else {
          setAliasEditor({ isOpen: true, alias: null });
        }
      },
    },
    {
      key: '1',
      description: 'View all logs',
      handler: () => {
        setSelectedLogId('__all__');
      },
    },
    ...configs.slice(0, 9).map((config, index) => ({
      key: String(index + 2),
      description: `View ${config.name} logs`,
      handler: () => {
        setSelectedLogId(config.id);
      },
    })),
  ]);

  const fetchConfigs = async () => {
    try {
      const data = await api.getConfigs();
      setConfigs(data);
      if (data.length > 0 && !selectedLogId) {
        setSelectedLogId(data[0].id);
      }
      await api.refreshStatuses().catch(() => null);
    } catch (e) {
      console.error('Failed to fetch configs', e);
    }
  };

  const fetchAliases = async () => {
    try {
      const [list, sourceLine] = await Promise.all([
        api.listAliases(),
        api.getZshSourceLine().catch(() => ''),
      ]);
      setAliases(list);
      setZshSourceLine(sourceLine);
    } catch (e) {
      console.error('Failed to fetch aliases', e);
    }
  };

  const refreshAll = async () => {
    try {
      await Promise.all([
        fetchConfigs(),
        fetchAliases(),
        api.refreshStatuses().catch(() => null),
      ]);
      toastSuccess('Refreshed successfully');
    } catch {
      toastError('Refresh failed');
    }
  };

  useEffect(() => {
    fetchConfigs();
    fetchAliases();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredConfigs = useMemo(() => {
    const q = serviceQuery.trim().toLowerCase();
    if (!q) return configs;
    return configs.filter((c) =>
      c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || c.command.toLowerCase().includes(q),
    );
  }, [configs, serviceQuery]);

  const filteredAliases = useMemo(() => {
    const q = aliasQuery.trim().toLowerCase();
    if (!q) return aliases;
    return aliases.filter((a) =>
      a.name.toLowerCase().includes(q) ||
      a.command.toLowerCase().includes(q) ||
      Object.entries(a.env).some(([k, v]) => k.toLowerCase().includes(q) || String(v).toLowerCase().includes(q)),
    );
  }, [aliases, aliasQuery]);

  const handleSaveConfig = async (config: ToolConfig) => {
    try {
      await api.updateConfig(config);
      await fetchConfigs();
      setEditorConfig({ isOpen: false });
      toastSuccess('Service saved');
    } catch (e) {
      toastError(ipcErrorMessage(e, 'Save failed'));
    }
  };

  const handleDeleteConfig = async (id: string) => {
    try {
      await api.deleteConfig(id);
      const remaining = configs.filter(c => c.id !== id);
      const nextId = remaining.length > 0 ? remaining[0].id : null;
      await fetchConfigs();
      setEditorConfig({ isOpen: false });
      if (selectedLogId === id) {
        setSelectedLogId(nextId);
      }
      toastSuccess('Service removed');
    } catch (e) {
      toastError(ipcErrorMessage(e, 'Failed to remove service'));
    }
  };

  const handleSaveAlias = async (payload: { name: string; command: string; env: Record<string, string | null> }) => {
    try {
      await api.upsertAlias(payload);
      await fetchAliases();
      setAliasEditor({ isOpen: false });
      toastSuccess('Alias saved');
    } catch (e) {
      toastError(ipcErrorMessage(e, 'Save alias failed'));
    }
  };

  const handleDeleteAlias = async (name: string) => {
    try {
      await api.removeAlias(name);
      await fetchAliases();
      toastSuccess('Alias removed');
    } catch (e) {
      toastError(ipcErrorMessage(e, 'Delete alias failed'));
    }
  };

  const handleStartAll = async () => {
    setBatchLoading(true);
    const stoppedServices = configs.filter(c => statuses[c.id]?.status !== 'running');
    if (stoppedServices.length === 0) {
      toastError('All services are already running');
      setBatchLoading(false);
      return;
    }

    let successCount = 0;
    let failCount = 0;

    for (const config of stoppedServices) {
      try {
        await api.startTool(config.id);
        successCount++;
      } catch (e) {
        failCount++;
        console.error(`Failed to start ${config.name}:`, e);
      }
    }

    await api.refreshStatuses().catch(() => null);
    setBatchLoading(false);

    if (failCount === 0) {
      toastSuccess(`Started ${successCount} service${successCount > 1 ? 's' : ''}`);
    } else {
      toastError(`Started ${successCount}, failed ${failCount}`);
    }
  };

  const handleStopAll = async () => {
    setBatchLoading(true);
    const runningServices = configs.filter(c => statuses[c.id]?.status === 'running');
    if (runningServices.length === 0) {
      toastError('No services are running');
      setBatchLoading(false);
      return;
    }

    let successCount = 0;
    let failCount = 0;

    for (const config of runningServices) {
      try {
        await api.stopTool(config.id);
        successCount++;
      } catch (e) {
        failCount++;
        console.error(`Failed to stop ${config.name}:`, e);
      }
    }

    await api.refreshStatuses().catch(() => null);
    setBatchLoading(false);

    if (failCount === 0) {
      toastSuccess(`Stopped ${successCount} service${successCount > 1 ? 's' : ''}`);
    } else {
      toastError(`Stopped ${successCount}, failed ${failCount}`);
    }
  };

  const runningCount = configs.filter(c => statuses[c.id]?.status === 'running').length;
  const stoppedCount = configs.filter(c => statuses[c.id]?.status !== 'running').length;

  const handleTemplateSelect = (template: ServiceTemplate) => {
    const existingIds = configs.map(c => c.id);
    const newConfig: ToolConfig = {
      id: generateUniqueId(template.config.name, existingIds),
      ...template.config,
    };
    setShowTemplateSelector(false);
    setEditorConfig({ isOpen: true, config: newConfig });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLeftTab('services')}
            className={
              leftTab === 'services'
                ? 'px-2.5 py-1 rounded text-xs font-medium bg-zinc-900 text-white'
                : 'px-2.5 py-1 rounded text-xs font-medium bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
            }
          >
            Services ({configs.length})
          </button>
          <button
            onClick={() => setLeftTab('aliases')}
            className={
              leftTab === 'aliases'
                ? 'px-2.5 py-1 rounded text-xs font-medium bg-zinc-900 text-white'
                : 'px-2.5 py-1 rounded text-xs font-medium bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
            }
          >
            Aliases ({aliases.length})
          </button>
          <button
            onClick={refreshAll}
            className="ml-auto p-1.5 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-50 rounded transition-colors border border-zinc-200"
            title="Refresh"
          >
            <RefreshCcw size={14} />
          </button>
        </div>

        {leftTab === 'services' ? (
          <div>
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-semibold text-zinc-900">AI Services</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleStartAll}
                  disabled={batchLoading || stoppedCount === 0}
                  className="text-xs font-medium text-emerald-600 hover:text-emerald-700 flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title={`Start ${stoppedCount} stopped service${stoppedCount !== 1 ? 's' : ''}`}
                >
                  <Play size={12} />
                  Start All
                </button>
                <button
                  onClick={handleStopAll}
                  disabled={batchLoading || runningCount === 0}
                  className="text-xs font-medium text-red-600 hover:text-red-700 flex items-center gap-1 bg-red-50 hover:bg-red-100 px-2 py-1 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title={`Stop ${runningCount} running service${runningCount !== 1 ? 's' : ''}`}
                >
                  <Square size={12} />
                  Stop All
                </button>
                <button
                  onClick={() => setShowTemplateSelector(true)}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded transition-colors"
                >
                  <Plus size={14} />
                  Add
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white border border-zinc-200 rounded px-2 py-1.5 mb-2">
              <Search size={14} className="text-zinc-400" />
              <input
                ref={searchInputRef}
                value={serviceQuery}
                onChange={(e) => setServiceQuery(e.target.value)}
                placeholder="Search services (Ctrl/Cmd+K)"
                className="flex-1 outline-none text-xs"
              />
            </div>

            <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
              {filteredConfigs.length === 0 && configs.length === 0 ? (
                <div className="p-4">
                  <EmptyState onAddClick={() => setShowTemplateSelector(true)} />
                </div>
              ) : filteredConfigs.length === 0 ? (
                <div className="text-center py-8 text-zinc-500 text-sm">
                  No services matched.
                </div>
              ) : (
                filteredConfigs.map(config => (
                  <ServiceCard
                    key={config.id}
                    config={config}
                    onEdit={() => setEditorConfig({ isOpen: true, config })}
                    onSelectLog={() => setSelectedLogId(config.id)}
                    isSelectedLog={selectedLogId === config.id}
                  />
                ))
              )}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-semibold text-zinc-900">Claude Aliases</h2>
              <button
                onClick={() => setAliasEditor({ isOpen: true, alias: null })}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded transition-colors"
              >
                <Plus size={14} />
                Add
              </button>
            </div>

            <div className="flex items-center gap-2 bg-white border border-zinc-200 rounded px-2 py-1.5 mb-2">
              <Search size={14} className="text-zinc-400" />
              <input
                value={aliasQuery}
                onChange={(e) => setAliasQuery(e.target.value)}
                placeholder="Search aliases"
                className="flex-1 outline-none text-xs"
              />
            </div>

            <div className="bg-white border border-zinc-200 rounded-lg p-3 mb-2">
              <div className="text-xs font-semibold text-zinc-900">Enable in shell</div>
              <div className="text-xs text-zinc-600 mt-0.5">Add this line to ~/.zprofile or ~/.zshrc</div>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 font-mono text-xs bg-zinc-50 border border-zinc-200 rounded px-2 py-1.5 break-all">{zshSourceLine || 'Loading...'}</div>
                <button
                  type="button"
                  onClick={() => copyText(zshSourceLine)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-50 rounded transition-colors border border-zinc-200"
                  title="Copy"
                  disabled={!zshSourceLine}
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {filteredAliases.map((a) => (
                <AliasCard
                  key={a.name}
                  alias={a}
                  onEdit={() => setAliasEditor({ isOpen: true, alias: a })}
                  onDelete={() => {
                    if (confirm(`Delete alias ${a.name}?`)) {
                      handleDeleteAlias(a.name);
                    }
                  }}
                />
              ))}
              {filteredAliases.length === 0 && (
                <div className="text-center py-8 bg-white rounded-lg border border-zinc-200 border-dashed text-zinc-500 text-sm">
                  No aliases matched.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="lg:col-span-7">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-zinc-900">Live Logs</h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setSelectedLogId('__all__')}
              className={clsx(
                "px-2 py-0.5 rounded text-xs font-medium transition-colors",
                selectedLogId === '__all__'
                  ? "bg-zinc-900 text-white"
                  : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
              )}
            >
              All
            </button>
            {configs.map(c => (
              <button
                key={c.id}
                onClick={() => setSelectedLogId(c.id)}
                className={clsx(
                  "px-2 py-0.5 rounded text-xs font-medium transition-colors truncate max-w-[100px]",
                  selectedLogId === c.id
                    ? "bg-zinc-900 text-white"
                    : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                )}
                title={c.name}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
        {selectedLogId ? (
          <LogViewer configId={selectedLogId} />
        ) : (
          <div className="bg-zinc-900 rounded-lg border border-zinc-800 h-[calc(100vh-180px)] flex items-center justify-center text-zinc-500 text-sm">
            Select a service to view logs
          </div>
        )}
      </div>

      {editorConfig.isOpen && (
        <ConfigEditor
          config={editorConfig.config}
          onClose={() => setEditorConfig({ isOpen: false })}
          onSave={handleSaveConfig}
          onDelete={handleDeleteConfig}
        />
      )}

      {aliasEditor.isOpen && (
        <AliasEditor
          alias={aliasEditor.alias}
          zshSourceLine={zshSourceLine}
          onClose={() => setAliasEditor({ isOpen: false })}
          onSave={handleSaveAlias}
        />
      )}

      {showTemplateSelector && (
        <TemplateSelector
          onSelect={handleTemplateSelect}
          onClose={() => setShowTemplateSelector(false)}
        />
      )}

      {showWelcome && (
        <WelcomeGuide onClose={() => setShowWelcome(false)} />
      )}
    </div>
  );
}
