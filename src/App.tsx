import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import { useStore } from './lib/store';
import { Terminal, Cpu } from 'lucide-react';
import ToastContainer from './components/Toast';
import { useToast, setGlobalAddToast } from './lib/toast';
import { events } from './lib/ipc';

function App() {
  const setStatus = useStore(state => state.setStatus);
  const setStatuses = useStore(state => state.setStatuses);
  const setConfigs = useStore(state => state.setConfigs);
  const addLog = useStore(state => state.addLog);
  const { toasts, addToast, removeToast } = useToast();

  useEffect(() => {
    setGlobalAddToast(addToast);
    return () => { setGlobalAddToast(() => () => {}); };
  }, [addToast]);

  useEffect(() => {
    const unlisteners: Array<() => void> = [];
    let cancelled = false;

    (async () => {
      const subs = await Promise.all([
        events.onInitialStatuses((statuses) => setStatuses(statuses)),
        events.onStatus(({ id, status }) => {
          // Merge status update with existing status data
          const currentStatus = useStore.getState().statuses[id];
          setStatus(id, { ...currentStatus, id, status });
        }),
        events.onLog((log) => addLog(log)),
        events.onConfigsChanged((configs) => setConfigs(configs)),
      ]);
      if (cancelled) {
        subs.forEach((u: () => void) => u());
      } else {
        unlisteners.push(...subs);
      }
    })();

    return () => {
      cancelled = true;
      unlisteners.forEach((u) => u());
    };
  }, [setStatus, setStatuses, addLog, setConfigs]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans">
        <header className="bg-white border-b border-zinc-200 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
            <div className="flex items-center gap-2 text-indigo-600">
              <Terminal size={24} />
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900">AIController</h1>
            </div>
            <div className="ml-auto flex items-center gap-2 text-xs font-medium">
              <span className="flex items-center gap-1.5 px-2 py-1 rounded-full border text-emerald-700 bg-emerald-50 border-emerald-200">
                <Cpu size={12} />
                native
              </span>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/" element={<Home />} />
          </Routes>
        </main>
      </div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </BrowserRouter>
  );
}

export default App;
