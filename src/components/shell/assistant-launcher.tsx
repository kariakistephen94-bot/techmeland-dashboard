"use client";
import { useEffect } from "react";
import { useAssistant } from "@/components/assistant/assistant-provider";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { Mascot } from "@/components/assistant/mascot";
import { cn } from "@/lib/utils";

/** Medi floats in the corner; it mirrors the assistant's live state even while the panel is closed. */
export function AssistantLauncher() {
  const a = useAssistant();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && a.setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [a]);

  return (
    <>
      <button type="button" onClick={() => a.setOpen(!a.open)} aria-label={a.open ? "Close Medi" : "Ask Medi, your AI assistant"} aria-expanded={a.open}
        className={cn("group fixed bottom-[calc(72px+env(safe-area-inset-bottom))] right-3 z-50 flex size-[72px] items-center justify-center rounded-full md:bottom-5 md:right-5",
          a.open && "max-sm:hidden")}>
        <Mascot state={a.mascot} size={68} level={a.level} className="drop-shadow-[0_6px_10px_rgb(19_32_27/0.22)]" />
        {!a.open && (
          <span className="pointer-events-none absolute right-[76px] top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-sm bg-ink px-2 py-1 text-xs font-medium text-canvas opacity-0 shadow-md transition-opacity duration-fast group-hover:opacity-100 lg:block">
            Ask Medi
          </span>
        )}
      </button>
      <AssistantPanel />
    </>
  );
}
