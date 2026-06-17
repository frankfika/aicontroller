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
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden hover:border-zinc-300 transition-colors">
      <div className="px-3 py-2.5">
        <div className="flex justify-between items-start">
          <div className="min-w-0 flex-1">
            <h3 className="font-medium text-sm text-zinc-900 truncate">{alias.name}</h3>
            <div className="text-xs text-zinc-500 mt-0.5 flex flex-wrap gap-1.5">
              <span className={clsx(
                "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium",
                tokenSet ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
              )}>
                <KeyRound size={10} />
                {tokenSet ? 'token set' : 'token missing'}
              </span>
              {model && (
                <span className="inline-flex items-center gap-1 bg-zinc-100 text-zinc-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
                  <Cpu size={10} />
                  {model}
                </span>
              )}
              {baseUrl && (
                <span className="inline-flex items-center gap-1 bg-zinc-100 text-zinc-700 px-1.5 py-0.5 rounded text-[10px] font-medium max-w-[200px]">
                  <Globe size={10} />
                  <span className="truncate" title={baseUrl}>{baseUrl}</span>
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-0.5 flex-shrink-0 ml-2">
            <button
              onClick={onEdit}
              className="p-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-50 rounded transition-colors"
              aria-label="Edit alias"
            >
              <Settings size={14} />
            </button>
            <button
              onClick={onDelete}
              className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
              aria-label="Delete alias"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className="text-xs text-zinc-500 font-mono truncate bg-zinc-50 px-2 py-1 rounded mt-2">
          {alias.command}
        </div>
      </div>
    </div>
  );
}
