import { useState, useEffect } from 'react';
import { X, Sparkles, Rocket, Zap, Keyboard } from 'lucide-react';

interface Props {
  onClose: () => void;
}

const WELCOME_SEEN_KEY = 'aicontroller_welcome_seen';

export function hasSeenWelcome(): boolean {
  return localStorage.getItem(WELCOME_SEEN_KEY) === 'true';
}

export function markWelcomeSeen(): void {
  localStorage.setItem(WELCOME_SEEN_KEY, 'true');
}

export default function WelcomeGuide({ onClose }: Props) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: <Sparkles className="text-indigo-500" size={32} />,
      title: 'Welcome to AIController!',
      description: 'Manage all your local AI services in one place. Let\'s get you started in 30 seconds.',
      actions: [
        { label: 'Get Started', onClick: () => setStep(1), primary: true },
        { label: 'Skip', onClick: handleSkip, primary: false },
      ],
    },
    {
      icon: <Rocket className="text-emerald-500" size={32} />,
      title: 'Quick Setup with Templates',
      description: 'Click "Add" and choose a template like Ollama or vLLM. We\'ve pre-configured everything for you!',
      tip: 'Pro tip: Templates include installation guides and common configurations.',
      actions: [
        { label: 'Next', onClick: () => setStep(2), primary: true },
        { label: 'Back', onClick: () => setStep(0), primary: false },
      ],
    },
    {
      icon: <Zap className="text-amber-500" size={32} />,
      title: 'Batch Operations',
      description: 'Use "Start All" and "Stop All" to manage multiple services at once. Save time when switching environments!',
      tip: 'Buttons show how many services will be affected.',
      actions: [
        { label: 'Next', onClick: () => setStep(3), primary: true },
        { label: 'Back', onClick: () => setStep(1), primary: false },
      ],
    },
    {
      icon: <Keyboard className="text-blue-500" size={32} />,
      title: 'Keyboard Shortcuts',
      description: 'Work faster with shortcuts:\n• Cmd/Ctrl+K to search\n• Cmd/Ctrl+R to refresh\n• 1-9 to switch logs',
      tip: 'All shortcuts work when you\'re not typing in an input field.',
      actions: [
        { label: 'Start Using AIController', onClick: handleClose, primary: true },
        { label: 'Back', onClick: () => setStep(2), primary: false },
      ],
    },
  ];

  const currentStep = steps[step];

  function handleSkip() {
    markWelcomeSeen();
    onClose();
  }

  function handleClose() {
    markWelcomeSeen();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative">
        {/* Close button */}
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 transition-colors"
          title="Close"
        >
          <X size={20} />
        </button>

        {/* Content */}
        <div className="px-8 py-10 text-center">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            {currentStep.icon}
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-zinc-900 mb-3">
            {currentStep.title}
          </h2>

          {/* Description */}
          <p className="text-zinc-600 leading-relaxed whitespace-pre-line mb-4">
            {currentStep.description}
          </p>

          {/* Tip */}
          {currentStep.tip && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-3 mb-6">
              <p className="text-sm text-indigo-800">
                💡 <span className="font-medium">Tip:</span> {currentStep.tip}
              </p>
            </div>
          )}

          {/* Progress dots */}
          <div className="flex justify-center gap-2 mb-6">
            {steps.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all ${
                  index === step
                    ? 'w-8 bg-indigo-600'
                    : 'w-2 bg-zinc-300'
                }`}
              />
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-center">
            {currentStep.actions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
                  action.primary
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                }`}
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
