import { Rocket, Plus } from 'lucide-react';

interface Props {
  onAddClick: () => void;
}

export default function EmptyState({ onAddClick }: Props) {
  return (
    <div className="bg-white border-2 border-dashed border-zinc-300 rounded-lg p-12 text-center">
      <div className="flex justify-center mb-4">
        <Rocket className="text-zinc-400" size={64} />
      </div>

      <h3 className="text-xl font-semibold text-zinc-900 mb-2">
        No Services Yet
      </h3>

      <p className="text-zinc-600 mb-6 max-w-md mx-auto">
        Get started by adding your first AI service. Choose from our templates or create a custom configuration.
      </p>

      <button
        onClick={onAddClick}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
      >
        <Plus size={18} />
        Add Your First Service
      </button>

      <div className="mt-8 pt-8 border-t border-zinc-200">
        <p className="text-sm text-zinc-500 mb-3">Popular choices:</p>
        <div className="flex justify-center gap-2 flex-wrap">
          {['🦙 Ollama', '🚀 vLLM', '🎨 LM Studio', '🔨 llama.cpp'].map((service) => (
            <span
              key={service}
              className="px-3 py-1 bg-zinc-100 text-zinc-700 text-xs font-medium rounded-full"
            >
              {service}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
