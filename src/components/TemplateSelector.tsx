import { useState } from 'react';
import { X, ExternalLink, Search } from 'lucide-react';
import { SERVICE_TEMPLATES, type ServiceTemplate } from '../lib/service-templates';
import { clsx } from 'clsx';

interface Props {
  onSelect: (template: ServiceTemplate) => void;
  onClose: () => void;
}

export default function TemplateSelector({ onSelect, onClose }: Props) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTemplates = searchQuery.trim()
    ? SERVICE_TEMPLATES.filter(t =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : SERVICE_TEMPLATES;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200">
          <h2 className="text-lg font-semibold text-zinc-900">Choose a Service Template</h2>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-600 transition-colors"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-zinc-200">
          <div className="flex items-center gap-2 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2">
            <Search size={16} className="text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates..."
              className="flex-1 bg-transparent outline-none text-sm text-zinc-900 placeholder-zinc-400"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredTemplates.map((template) => (
              <button
                key={template.id}
                onClick={() => onSelect(template)}
                className={clsx(
                  "text-left p-4 rounded-lg border-2 transition-all",
                  "hover:border-indigo-400 hover:bg-indigo-50/50",
                  "focus:outline-none focus:ring-2 focus:ring-indigo-500",
                  template.id === 'custom'
                    ? "border-dashed border-zinc-300 bg-zinc-50/50"
                    : "border-zinc-200 bg-white"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="text-3xl flex-shrink-0">{template.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-zinc-900 mb-1 flex items-center gap-2">
                      {template.name}
                      {template.installGuide && (
                        <a
                          href={template.installGuide}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-indigo-500 hover:text-indigo-600"
                          title="Installation guide"
                        >
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                    <p className="text-sm text-zinc-600 leading-snug">
                      {template.description}
                    </p>
                    {template.config.webUrl && (
                      <div className="mt-2 text-xs font-mono text-zinc-500">
                        {template.config.webUrl}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {filteredTemplates.length === 0 && (
            <div className="text-center py-12 text-zinc-500">
              <p className="text-sm">No templates found matching "{searchQuery}"</p>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between">
          <p className="text-xs text-zinc-600">
            Select a template to get started quickly, or choose Custom to configure from scratch.
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-zinc-700 hover:text-zinc-900 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
