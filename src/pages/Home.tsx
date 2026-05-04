import { useEffect, useMemo, useState } from 'react';
import { useStore, ToolConfig } from '../lib/store';
import ServiceCard from '../components/ServiceCard';
import LogViewer from '../components/LogViewer';
import ConfigEditor from '../components/ConfigEditor';
import AliasCard, { type ClaudeAlias } from '../components/AliasCard';
import AliasEditor from '../components/AliasEditor';
import { Plus, RefreshCcw, Search, Copy } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || window.location.origin;

export default function Home() {
  const configs = useStore(state => state.configs);
  const setConfigs = useStore(state => state.setConfigs);
  const [aliases, setAliases] = useState<ClaudeAlias[]>([]);
  const [zshSourceLine, setZshSourceLine] = useState<string>('');
  const [leftTab, setLeftTab] = useState<'services' | 'aliases'>('services');
  const [serviceQuery, setServiceQuery] = useState('');
  const [aliasQuery, setAliasQuery] = useState('');
  
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [editorConfig, setEditorConfig] = useState<{ isOpen: boolean; config?: ToolConfig | null }>({
    isOpen: false,
    config: null
  });
  const [aliasEditor, setAliasEditor] = useState<{ isOpen: boolean; alias?: ClaudeAlias | null }>({
    isOpen: false,
    alias: null
  });

  const fetchConfigs = async () => {
    try {
      const res = await fetch(`${API_URL}/api/tools/configs`);
      const data = await res.json();
      if (data.success) {
        setConfigs(data.data);
        if (data.data.length > 0 && !selectedLogId) {
          setSelectedLogId(data.data[0].id);
        }
      }
      await fetch(`${API_URL}/api/tools/refresh`, { method: 'POST' }).catch(() => null);
    } catch (e) {
      console.error('Failed to fetch configs', e);
    }
  };

  const fetchAliases = async () => {
    try {
      const res = await fetch(`${API_URL}/api/aliases`);
      const data = await res.json();
      if (data.success) {
        setAliases(data.data || []);
        setZshSourceLine(data.zshSourceLine || '');
      }
    } catch (e) {
      console.error('Failed to fetch aliases', e);
    }
  };

  const refreshAll = async () => {
    await Promise.all([
      fetchConfigs(),
      fetchAliases(),
      fetch(`${API_URL}/api/tools/refresh`, { method: 'POST' }).catch(() => null),
    ]);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      alert('Copy failed');
    }
  };

  useEffect(() => {
    fetchConfigs();
    fetchAliases();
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
      a.name.toLowerCase().includes(q) || a.command.toLowerCase().includes(q) || (a.env.ANTHROPIC_BASE_URL || '').toLowerCase().includes(q),
    );
  }, [aliases, aliasQuery]);

  const handleSaveConfig = async (config: ToolConfig) => {
    try {
      await fetch(`${API_URL}/api/tools/configs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      await fetchConfigs();
      setEditorConfig({ isOpen: false });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteConfig = async (id: string) => {
    try {
      await fetch(`${API_URL}/api/tools/configs/${id}`, {
        method: 'DELETE'
      });
      await fetchConfigs();
      setEditorConfig({ isOpen: false });
      if (selectedLogId === id) {
        setSelectedLogId(configs.find(c => c.id !== id)?.id || null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveAlias = async (payload: { name: string; command: string; env: Record<string, string | null> }) => {
    try {
      const res = await fetch(`${API_URL}/api/aliases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.message || 'Save alias failed');
        return;
      }
      await fetchAliases();
      setAliasEditor({ isOpen: false });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteAlias = async (name: string) => {
    try {
      const res = await fetch(`${API_URL}/api/aliases/${encodeURIComponent(name)}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.message || 'Delete alias failed');
        return;
      }
      await fetchAliases();
    } catch (e) {
      console.error(e);
    }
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
              <button
                onClick={() => setEditorConfig({ isOpen: true, config: null })}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded transition-colors"
              >
                <Plus size={14} />
                Add
              </button>
            </div>

            <div className="flex items-center gap-2 bg-white border border-zinc-200 rounded px-2 py-1.5 mb-2">
              <Search size={14} className="text-zinc-400" />
              <input
                value={serviceQuery}
                onChange={(e) => setServiceQuery(e.target.value)}
                placeholder="Search services"
                className="flex-1 outline-none text-xs"
              />
            </div>

            <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
              {filteredConfigs.map(config => (
                <ServiceCard
                  key={config.id}
                  config={config}
                  onEdit={() => setEditorConfig({ isOpen: true, config })}
                  onSelectLog={() => setSelectedLogId(config.id)}
                  isSelectedLog={selectedLogId === config.id}
                />
              ))}
              {filteredConfigs.length === 0 && (
                <div className="text-center py-8 text-zinc-500 text-sm">
                  No services matched.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex justify-between items-center mt-2 mb-2">
              <h2 className="text-lg font-semibold text-zinc-900">Claude Aliases</h2>
              <button
                onClick={() => setAliasEditor({ isOpen: true, alias: null })}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors"
              >
                <Plus size={16} />
                Add
              </button>
            </div>

            <div className="flex items-center gap-2 bg-white border border-zinc-200 rounded-lg px-3 py-2 mb-4">
              <Search size={16} className="text-zinc-400" />
              <input
                value={aliasQuery}
                onChange={(e) => setAliasQuery(e.target.value)}
                placeholder="Search aliases"
                className="flex-1 outline-none text-sm"
              />
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-4 mb-4">
              <div className="text-sm font-semibold text-zinc-900">Enable in shell</div>
              <div className="text-xs text-zinc-600 mt-1">Add this line to `~/.zprofile` or `~/.zshrc`.</div>
              <div className="mt-3 flex items-center gap-2">
                <div className="flex-1 font-mono text-xs bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 break-all">{zshSourceLine || 'Loading...'}</div>
                <button
                  type="button"
                  onClick={() => copyText(zshSourceLine)}
                  className="p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-50 rounded-lg transition-colors border border-zinc-200"
                  title="Copy"
                  disabled={!zshSourceLine}
                >
                  <Copy size={16} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4">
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
                <div className="text-center py-10 bg-white rounded-xl border border-zinc-200 border-dashed text-zinc-500">
                  No aliases matched.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="lg:col-span-7">
        <h2 className="text-sm font-semibold text-zinc-900 mb-2">Live Logs</h2>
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
    </div>
  );
}
