import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { io } from 'socket.io-client';
import Home from './pages/Home';
import { useStore } from './lib/store';
import { Terminal } from 'lucide-react';

const SOCKET_URL = import.meta.env.VITE_API_URL || window.location.origin;

function App() {
  const setStatus = useStore(state => state.setStatus);
  const setStatuses = useStore(state => state.setStatuses);
  const addLog = useStore(state => state.addLog);
  const [socketState, setSocketState] = useState<'connected' | 'connecting' | 'disconnected'>('connecting');

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      timeout: 5000,
    });

    setSocketState('connecting');

    socket.on('connect', () => {
      setSocketState('connected');
    });

    socket.on('disconnect', () => {
      setSocketState('disconnected');
    });

    socket.on('connect_error', () => {
      setSocketState('disconnected');
    });

    socket.on('initial_statuses', (statuses) => {
      setStatuses(statuses);
    });

    socket.on('status', ({ id, status }) => {
      setStatus(id, status);
    });

    socket.on('log', (log) => {
      addLog(log);
    });

    return () => {
      socket.disconnect();
    };
  }, [setStatus, setStatuses, addLog]);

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
              <span
                className={
                  socketState === 'connected'
                    ? 'text-emerald-600'
                    : socketState === 'connecting'
                      ? 'text-amber-600'
                      : 'text-red-600'
                }
              >
                {socketState}
              </span>
              <span
                className={
                  socketState === 'connected'
                    ? 'w-2 h-2 rounded-full bg-emerald-500'
                    : socketState === 'connecting'
                      ? 'w-2 h-2 rounded-full bg-amber-500'
                      : 'w-2 h-2 rounded-full bg-red-500'
                }
              />
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/" element={<Home />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
