import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AnimatedAlertCircleIcon,
  AnimatedCheckCircleIcon,
  AnimatedCloseIcon,
  AnimatedInfoIcon,
} from '../components/AnimatedIcons';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastMessage['type']) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const prefersReduced = useReducedMotion();

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismiss = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              role="status"
              layout={!prefersReduced}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 border text-sm shadow-sm ${
                t.type === 'error'
                  ? 'bg-[#2C1615] text-[#FAF7F2] border-[#7F2E2A]'
                  : t.type === 'info'
                    ? 'bg-[#26201B] text-[#F5F0E8] border-[#26201B]'
                    : 'bg-[#3B2E26] text-[#F5F0E8] border-[#26201B]'
              }`}
            >
              {t.type === 'error' ? (
                <AnimatedAlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5 text-[#F4B4B0]" />
              ) : t.type === 'info' ? (
                <AnimatedInfoIcon className="w-4 h-4 shrink-0 mt-0.5 text-[#C8AE8C]" />
              ) : (
                <AnimatedCheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5 text-[#DFCCB1]" />
              )}
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100 transition-opacity p-0.5"
              >
                <AnimatedCloseIcon className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
