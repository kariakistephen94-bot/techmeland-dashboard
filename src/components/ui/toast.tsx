"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Toast = { id: number; tone: "success" | "danger" | "info"; title: string; description?: string };
const Ctx = createContext<(t: Omit<Toast, "id">) => void>(() => {});
export const useToast = () => useContext(Ctx);

const icon = { success: <CheckCircle2 className="size-4 text-success" />, danger: <XCircle className="size-4 text-danger" />, info: <Info className="size-4 text-plum" /> };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const dismiss = (id: number) => setItems((l) => l.filter((t) => t.id !== id));
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l.slice(-3), { ...t, id }]);
    setTimeout(() => dismiss(id), t.tone === "danger" ? 8000 : 4500);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-20 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:items-end md:bottom-5">
        {items.map((t) => (
          <div key={t.id} role={t.tone === "danger" ? "alert" : "status"}
            className={cn("pointer-events-auto flex w-full max-w-sm animate-pop-in items-start gap-3 rounded-md border border-border bg-surface px-3.5 py-3 shadow-lg")}>
            <span className="mt-0.5">{icon[t.tone]}</span>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium text-ink">{t.title}</p>
              {t.description && <p className="mt-0.5 text-muted">{t.description}</p>}
            </div>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="-mr-1 rounded-xs p-1 text-faint hover:text-ink"><X className="size-3.5" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
