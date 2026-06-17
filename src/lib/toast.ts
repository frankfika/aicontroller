import { useState, useCallback } from 'react';
import type { ToastItem, ToastType } from '../components/Toast';

let globalAddToast: ((message: string, type: ToastType) => void) | null = null;

export function setGlobalAddToast(fn: (message: string, type: ToastType) => void) {
  globalAddToast = fn;
}

export function toast(message: string, type: ToastType = 'info') {
  if (globalAddToast) {
    globalAddToast(message, type);
  } else {
    console.log(`[${type}] ${message}`);
  }
}

export function toastSuccess(message: string) {
  toast(message, 'success');
}

export function toastError(message: string) {
  toast(message, 'error');
}

export function toastWarning(message: string) {
  toast(message, 'warning');
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, addToast, removeToast };
}
