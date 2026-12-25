"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type MenuItem = { label: string; icon?: React.ReactNode; hint?: string; onSelect: () => void; danger?: boolean } | "separator";

/** Dropdown menu with outside-click, Esc and arrow-key navigation. */
export function Menu({ trigger, items, align = "end", label, width = 220 }: {
  trigger: (props: { onClick: () => void; "aria-expanded": boolean; "aria-haspopup": "menu" }) => React.ReactNode;
  items: MenuItem[]; align?: "start" | "end"; label: string; width?: number;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      const btns = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
      const i = btns.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowDown") { e.preventDefault(); btns[(i + 1) % btns.length]?.focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length]?.focus(); }
    };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", key);
    requestAnimationFrame(() => list.current?.querySelector("button")?.focus());
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={root} className="relative inline-flex">
      {trigger({ onClick: () => setOpen((o) => !o), "aria-expanded": open, "aria-haspopup": "menu" })}
      {open && (
        <div ref={list} role="menu" aria-label={label} style={{ width }}
          className={cn("absolute top-full z-50 mt-1.5 animate-pop-in rounded-md border border-border bg-surface p-1 shadow-md", align === "end" ? "right-0" : "left-0")}>
          {items.map((it, i) => it === "separator" ? <div key={i} className="my-1 h-px bg-border" role="separator" /> : (
            <button key={it.label} role="menuitem" type="button" onClick={() => { setOpen(false); it.onSelect(); }}
              className={cn("flex h-10 w-full items-center gap-2.5 rounded-xs px-2 text-left text-sm outline-none hover:bg-subtle focus-visible:bg-subtle focus-visible:shadow-none sm:h-8 [&_svg]:size-4 [&_svg]:text-muted",
                it.danger ? "text-danger-ink [&_svg]:text-danger-ink" : "text-ink")}>
              {it.icon}<span className="flex-1 truncate">{it.label}</span>
              {it.hint && <span className="text-2xs text-faint">{it.hint}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
