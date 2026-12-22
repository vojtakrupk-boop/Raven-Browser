export type ToastKind = 'info' | 'success' | 'download' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  kind: ToastKind;
  progress?: number; // 0..100 for download animation
  done?: boolean;
  createdAt: number;
  durationMs: number;
}

type ToastListener = (toasts: ToastItem[]) => void;

let currentToasts: ToastItem[] = [];
const listeners = new Set<ToastListener>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function emit() {
  for (const listener of listeners) {
    listener([...currentToasts]);
  }
}

export function subscribeToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  listener([...currentToasts]);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissToast(id: string): void {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
  currentToasts = currentToasts.filter((t) => t.id !== id);
  emit();
}

export function pushToast(options: {
  id?: string;
  title: string;
  description?: string;
  kind?: ToastKind;
  progress?: number;
  done?: boolean;
  durationMs?: number;
}): string {
  const id = options.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const durationMs = options.durationMs ?? (options.kind === 'download' && !options.done ? 0 : 3600);
  const existing = currentToasts.find((t) => t.id === id);
  const item: ToastItem = {
    id,
    title: options.title,
    description: options.description,
    kind: options.kind || 'info',
    progress: options.progress,
    done: options.done,
    createdAt: existing?.createdAt || Date.now(),
    durationMs,
  };

  if (existing) {
    currentToasts = currentToasts.map((t) => (t.id === id ? item : t));
  } else {
    currentToasts = [item, ...currentToasts].slice(0, 4);
  }
  emit();

  const oldTimer = timers.get(id);
  if (oldTimer) {
    clearTimeout(oldTimer);
    timers.delete(id);
  }
  if (durationMs > 0) {
    timers.set(
      id,
      setTimeout(() => {
        dismissToast(id);
      }, durationMs)
    );
  }
  return id;
}

/**
 * Animates a realistic download toast progression for instant client-generated blobs (AI images, QR SVGs, backups)
 * or installer downloads.
 */
export function triggerAnimatedDownloadToast(filename: string, sizeLabel?: string): void {
  const id = pushToast({
    title: `Stahuji ${filename}`,
    description: sizeLabel || 'Připravuji soubor…',
    kind: 'download',
    progress: 14,
    done: false,
    durationMs: 0,
  });
  setTimeout(() => {
    pushToast({
      id,
      title: `Stahuji ${filename}`,
      description: sizeLabel ? `Ukládám (${sizeLabel})…` : 'Ukládám do stažených souborů…',
      kind: 'download',
      progress: 68,
      done: false,
      durationMs: 0,
    });
  }, 240);
  setTimeout(() => {
    pushToast({
      id,
      title: `Staženo: ${filename}`,
      description: sizeLabel ? `Hotovo · ${sizeLabel}` : 'Soubor byl úspěšně uložen.',
      kind: 'download',
      progress: 100,
      done: true,
      durationMs: 3200,
    });
  }, 560);
}
