import { useEffect, useMemo, useState } from 'react';
import { X, Save, Plus, Trash2 } from 'lucide-react';
import type { ClaudeAlias } from './AliasCard';

interface EnvRow {
  key: string;
  value: string;
  isSecret: boolean;
}

function looksSecret(key: string) {
  return /(key|token|secret|password)/i.test(key);
}

interface Props {
  alias?: ClaudeAlias | null;
  zshSourceLine: string;
  onClose: () => void;
  onSave: (payload: { name: string; command: string; env: Record<string, string | null> }) => void;
}

export default function AliasEditor({ alias, zshSourceLine, onClose, onSave }: Props) {
  const [name, setName] = useState('');
  const [command, setCommand] = useState('claude --dangerously-skip-permissions');
  const [rows, setRows] = useState<EnvRow[]>([]);

  const secretKeySet = useMemo(() => new Set(alias?.secretKeys || []), [alias?.secretKeys]);

  useEffect(() => {
    if (alias) {
      setName(alias.name);
      setCommand(alias.command);
      setRows(
        Object.entries(alias.env || {}).map(([k, v]) => ({
          key: k,
          value: secretKeySet.has(k) ? '' : String(v ?? ''),
          isSecret: secretKeySet.has(k),
        })),
      );
    } else {
      setName(`alias-${Date.now()}`);
      setCommand('claude --dangerously-skip-permissions');
      setRows([
        { key: 'ANTHROPIC_BASE_URL', value: '', isSecret: false },
        { key: 'ANTHROPIC_AUTH_TOKEN', value: '', isSecret: true },
        { key: 'ANTHROPIC_MODEL', value: '', isSecret: false },
      ]);
    }
  }, [alias, secretKeySet]);

  const handleSave = () => {
    const env: Record<string, string | null> = {};
    for (const r of rows) {
      const k = r.key.trim();
      if (!k) continue;
      if (r.isSecret) {
        if (alias && secretKeySet.has(k) && r.value.trim() === '') {
          env[k] = null;
        } else {
          env[k] = r.value;
        }
      } else {
        env[k] = r.value;
      }
    }
    onSave({ name, command, env });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
          <h2 className="text-lg font-semibold text-zinc-900">{alias ? 'Edit Alias' : 'Add Alias'}</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-700">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Alias Name</label>
              <input
                type="text"
                required
                disabled={!!alias}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-zinc-100 disabled:text-zinc-500 outline-none font-mono text-sm"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Command</label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-sm font-semibold text-zinc-900">Environment</h3>
              <button
                type="button"
                onClick={() => setRows((prev) => [...prev, { key: '', value: '', isSecret: false }])}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                <Plus size={16} />
                Add
              </button>
            </div>
            <div className="space-y-2">
              {rows.map((r, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-4">
                    <input
                      type="text"
                      placeholder="ENV_KEY"
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
                      value={r.key}
                      onChange={(e) => {
                        const nextKey = e.target.value;
                        setRows((prev) => prev.map((x, i) => {
                          if (i !== idx) return x;
                          return { ...x, key: nextKey, isSecret: looksSecret(nextKey) };
                        }));
                      }}
                    />
                  </div>
                  <div className="col-span-7">
                    <input
                      type={r.isSecret ? 'password' : 'text'}
                      placeholder={r.isSecret && alias && secretKeySet.has(r.key) ? 'Leave empty to keep current' : 'value'}
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
                      value={r.value}
                      onChange={(e) => {
                        const nextValue = e.target.value;
                        setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, value: nextValue } : x)));
                      }}
                    />
                  </div>
                  <div className="col-span-1 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                      aria-label="Remove env"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4">
            <div className="text-sm font-medium text-zinc-900 mb-1">Enable in your shell</div>
            <div className="text-xs text-zinc-600 mb-2">Add this line to your zsh init file (e.g. `~/.zprofile` or `~/.zshrc`).</div>
            <div className="font-mono text-xs bg-white border border-zinc-200 rounded-lg px-3 py-2 break-all">{zshSourceLine}</div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-zinc-700 font-medium hover:bg-zinc-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <Save size={18} />
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
