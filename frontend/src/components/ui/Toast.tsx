"use client";

import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

export type ToastTone = "info" | "positive" | "negative";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const DURATION_MS = 4_500;
const ICONS = { info: Info, positive: CheckCircle2, negative: TriangleAlert } as const;
const TONE_CLASSES: Record<ToastTone, string> = {
  info: "border-info/30 bg-info-soft text-info-ink",
  positive: "border-positive/30 bg-positive-soft text-positive",
  negative: "border-negative/30 bg-negative-soft text-negative",
};
const TONE_LABELS: Record<ToastTone, string> = { info: "Notice", positive: "Success", negative: "Error" };

/**
 * Mount once in the root layout. Call `useToast().toast("Saved", "positive")` anywhere below it.
 * Toasts stack at the top of the screen, green for success and red for errors, and go away on
 * their own. Showing the same message twice only restarts its timer.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      setToasts((current) => {
        const existing = current.find((item) => item.message === message && item.tone === tone);
        const id = existing?.id ?? nextId.current++;
        clearTimeout(timers.current.get(id));
        timers.current.set(id, setTimeout(() => dismiss(id), DURATION_MS));
        return existing ? current : [...current, { id, message, tone }];
      });
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map(({ id, message, tone }) => {
          const Icon = ICONS[tone];
          return (
            <div
              key={id}
              role={tone === "negative" ? "alert" : "status"}
              className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg animate-[toast-in_200ms_ease-out] ${TONE_CLASSES[tone]}`}
            >
              <Icon aria-hidden className="size-5 shrink-0" />
              <span className="flex-1">
                <span className="sr-only">{TONE_LABELS[tone]}: </span>
                {message}
              </span>
              <button type="button" aria-label="Dismiss" onClick={() => dismiss(id)} className="grid size-8 shrink-0 place-items-center rounded-lg opacity-70 hover:bg-black/5 hover:opacity-100">
                <X aria-hidden className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}
