import { Settings, Trash2, KeyRound, Globe, Cpu } from 'lucide-react';
import { clsx } from 'clsx';

export interface ClaudeAlias {
  name: string;
  command: string;
  env: Record<string, string>;
  secretKeys: string[];
  updatedAt: number;
}

interface Props {
  alias: ClaudeAlias;
  onEdit: () => void;
  onDelete: () => void;
}

export default function AliasCard({ alias, onEdit, onDelete }: Props) {
  const baseUrl = alias.env.ANTHROPIC_BASE_URL || alias.env.OPENAI_BASE_URL || '';
  const model = alias.env.ANTHROPIC_MODEL || alias.env.OPENAI_MODEL || '';
  const tokenSet = alias.secretKeys.length > 0;

  return (
    <div className={clsx('bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden')}>
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <div>
            <h3 className="font-medium text-zinc-900">{alias.name}</h3>
            <div className="text-xs text-zinc-500 mt-0.5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-full">
                <KeyRound size={12} />
                {tokenSet ? 'token set' : 'token missing'}
              </span>
              {model && (
                <span className="inline-flex items-center gap-1 bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-full">
                  <Cpu size={12} />
                  {model}
                </span>
              )}
              {baseUrl && (
                <span className="inline-flex items-center gap-1 bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-full max-w-[260px]">
                  <Globe size={12} />
                  <span className="truncate" title={baseUrl}>{baseUrl}</span>
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onEdit}
              className="p-2 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-50 rounded-md transition-colors"
              aria-label="Edit alias"
            >
              <Settings size={18} />
            </button>
            <button
              onClick={onDelete}
              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
              aria-label="Delete alias"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>

        <div className="text-xs text-zinc-500 font-mono truncate bg-zinc-50 p-2 rounded">
          {alias.command}
        </div>
      </div>
    </div>
  );
}
