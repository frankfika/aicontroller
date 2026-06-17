import { useState, useEffect } from 'react';
import { X, Save, Trash2, Plus, Trash2 as RemoveIcon } from 'lucide-react';
import { ToolConfig } from '../lib/store';

interface EnvRow {
  key: string;
  value: string;
}

interface Props {
  config?: ToolConfig | null;
  onClose: () => void;
  onSave: (config: ToolConfig) => void;
  onDelete: (id: string) => void;
}

function envToRows(env?: Record<string, string>): EnvRow[] {
  if (!env) return [];
  return Object.entries(env).map(([key, value]) => ({ key, value }));
}

function rowsToEnv(rows: EnvRow[]): Record<string, string> | undefined {
  const env: Record<string, string> = {};
  for (const r of rows) {
    const k = r.key.trim();
    if (k) env[k] = r.value;
  }
  return Object.keys(env).length > 0 ? env : undefined;
}

export default function ConfigEditor({ config, onClose, onSave, onDelete }: Props) {
  const [formData, setFormData] = useState<ToolConfig>({
    id: '',
    name: '',
    command: '',
    args: [],
    cwd: '',
    webUrl: ''
  });
  const [envRows, setEnvRows] = useState<EnvRow[]>([]);

  useEffect(() => {
    if (config) {
      setFormData(config);
      setEnvRows(envToRows(config.env));
    } else {
      setFormData({
        id: `tool-${Date.now()}`,
        name: '',
        command: '',
        args: [],
        cwd: '',
        webUrl: ''
      });
      setEnvRows([]);
    }
  }, [config]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...formData, env: rowsToEnv(envRows) });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
          <h2 className="text-lg font-semibold text-zinc-900">
            {config ? 'Edit Tool' : 'Add Tool'}
          </h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-700">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <form id="config-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">ID (Internal)</label>
              <input 
                type="text" 
                required
                disabled={!!config}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-zinc-100 disabled:text-zinc-500 outline-none"
                value={formData.id}
                onChange={e => setFormData({ ...formData, id: e.target.value })}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Display Name</label>
              <input 
                type="text" 
                required
                placeholder="e.g. OpenClaw"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Command / Executable Path</label>
              <input 
                type="text" 
                required
                placeholder="e.g. /usr/local/bin/ollama"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
                value={formData.command}
                onChange={e => setFormData({ ...formData, command: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Arguments (comma separated)</label>
              <input 
                type="text" 
                placeholder="e.g. serve, --port, 8080"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
                value={formData.args.join(', ')}
                onChange={e => {
                  const val = e.target.value;
                  setFormData({ 
                    ...formData, 
                    args: val ? val.split(',').map(s => s.trim()).filter(Boolean) : [] 
                  });
                }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Working Directory (Optional)</label>
              <input 
                type="text" 
                placeholder="e.g. /Users/fangchen/projects/ai"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
                value={formData.cwd || ''}
                onChange={e => setFormData({ ...formData, cwd: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Web UI URL (Optional)</label>
              <input
                type="url"
                placeholder="e.g. http://localhost:8080"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                value={formData.webUrl || ''}
                onChange={e => setFormData({ ...formData, webUrl: e.target.value })}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-zinc-700">Environment Variables (Optional)</label>
                <button
                  type="button"
                  onClick={() => setEnvRows(prev => [...prev, { key: '', value: '' }])}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                >
                  <Plus size={14} />
                  Add
                </button>
              </div>
              <div className="space-y-2">
                {envRows.map((r, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-4">
                      <input
                        type="text"
                        placeholder="ENV_KEY"
                        className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
                        value={r.key}
                        onChange={(e) => {
                          const nextKey = e.target.value;
                          setEnvRows(prev => prev.map((x, i) => i === idx ? { ...x, key: nextKey } : x));
                        }}
                      />
                    </div>
                    <div className="col-span-7">
                      <input
                        type="text"
                        placeholder="value"
                        className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
                        value={r.value}
                        onChange={(e) => {
                          const nextValue = e.target.value;
                          setEnvRows(prev => prev.map((x, i) => i === idx ? { ...x, value: nextValue } : x));
                        }}
                      />
                    </div>
                    <div className="col-span-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => setEnvRows(prev => prev.filter((_, i) => i !== idx))}
                        className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        aria-label="Remove env"
                      >
                        <RemoveIcon size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                {envRows.length === 0 && (
                  <div className="text-xs text-zinc-400 italic">No environment variables configured.</div>
                )}
              </div>
            </div>
          </form>
        </div>

        <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex justify-between">
          {config ? (
            <button 
              type="button"
              onClick={() => onDelete(config.id)}
              className="text-red-600 hover:text-red-700 hover:bg-red-50 px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <Trash2 size={18} />
              Delete
            </button>
          ) : <div></div>}
          
          <div className="flex gap-3">
            <button 
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-zinc-700 font-medium hover:bg-zinc-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button 
              form="config-form"
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <Save size={18} />
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}