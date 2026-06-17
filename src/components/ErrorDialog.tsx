import { X, AlertCircle, Lightbulb, ExternalLink, Copy, Terminal } from 'lucide-react';
import { type ErrorDiagnosis } from '../lib/error-diagnosis';
import { copyText } from '../lib/copy';

interface Props {
  diagnosis: ErrorDiagnosis;
  onClose: () => void;
}

export default function ErrorDialog({ diagnosis, onClose }: Props) {
  const handleAction = (action: NonNullable<ErrorDiagnosis['actions']>[0]) => {
    switch (action.type) {
      case 'copy':
        copyText(action.payload);
        break;
      case 'open_url':
        window.open(action.payload, '_blank');
        break;
      case 'execute':
        // Future: execute command
        console.log('Execute:', action.payload);
        break;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="text-red-500" size={20} />
            <h2 className="text-lg font-semibold text-zinc-900">{diagnosis.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-600 transition-colors"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-4">
          {/* Error Message */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-800">{diagnosis.message}</p>
          </div>

          {/* Suggestions */}
          {diagnosis.suggestions.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="text-amber-500" size={16} />
                <h3 className="text-sm font-semibold text-zinc-900">Suggestions</h3>
              </div>
              <ul className="space-y-2">
                {diagnosis.suggestions.map((suggestion, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-zinc-700">
                    <span className="text-amber-500 mt-0.5">•</span>
                    <span>{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Actions */}
          {diagnosis.actions && diagnosis.actions.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 mb-2">Quick Actions</h3>
              <div className="space-y-2">
                {diagnosis.actions.map((action, index) => (
                  <button
                    key={index}
                    onClick={() => handleAction(action)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg text-sm transition-colors text-left"
                  >
                    <span className="font-medium text-zinc-800">{action.label}</span>
                    {action.type === 'copy' && <Copy size={14} className="text-zinc-500 flex-shrink-0" />}
                    {action.type === 'open_url' && <ExternalLink size={14} className="text-zinc-500 flex-shrink-0" />}
                    {action.type === 'execute' && <Terminal size={14} className="text-zinc-500 flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
