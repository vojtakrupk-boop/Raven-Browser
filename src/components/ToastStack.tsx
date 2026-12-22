import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Download,
  Info,
  X,
  AlertCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { dismissToast, subscribeToasts, type ToastItem } from '../core/toastBus';

export function ToastStack() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return subscribeToasts(setToasts);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2.5 w-[min(340px,calc(100vw-2rem))] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isDownload = toast.kind === 'download';
          const pct = typeof toast.progress === 'number' ? Math.max(0, Math.min(100, toast.progress)) : null;

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="pointer-events-auto relative overflow-hidden rounded-2xl bg-white/95 dark:bg-[#292A2D]/95 backdrop-blur-xl border border-[#DADCE0] dark:border-[#3C4043] shadow-xl px-4 py-3 text-[#202124] dark:text-[#E8EAED]"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  {isDownload ? (
                    toast.done ? (
                      <motion.div
                        initial={{ scale: 0.4, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                        className="w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </motion.div>
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-[#1A73E8]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center">
                        <Download className="w-4 h-4 animate-bounce" />
                      </div>
                    )
                  ) : toast.kind === 'success' ? (
                    <div className="w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  ) : toast.kind === 'error' ? (
                    <div className="w-7 h-7 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 inline-flex items-center justify-center">
                      <AlertCircle className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-[#1A73E8]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center">
                      <Info className="w-4 h-4" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold leading-snug truncate">
                    {toast.title}
                  </div>
                  {toast.description && (
                    <div className="mt-0.5 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                      {toast.description}
                    </div>
                  )}

                  {isDownload && pct !== null && (
                    <div className="mt-2 h-1.5 w-full rounded-full bg-[#E8EAED] dark:bg-[#3C4043] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                        className={`h-full rounded-full relative overflow-hidden ${
                          toast.done ? 'bg-emerald-500' : 'bg-[#1A73E8] dark:bg-[#8AB4F8]'
                        }`}
                      >
                        {!toast.done && (
                          <div className="absolute inset-0 raven-shimmer" />
                        )}
                      </motion.div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Zavřít oznámení"
                  className="p-1 -mr-1 -mt-0.5 rounded-full text-[#5F6368] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
