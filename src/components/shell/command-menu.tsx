"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Search, CornerDownLeft } from "lucide-react";
import { ALL_NAV } from "@/lib/nav";
import { Kbd } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * Global search (⌘K). Today it jumps between modules; record search (leads, customers, products,
 * orders, campaigns) plugs in here once those APIs exist, via a `/api/search?q=` call.
 */
export function CommandMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return ALL_NAV;
    const rank = (i: (typeof ALL_NAV)[number]) => {
      const label = i.label.toLowerCase();
      return label.startsWith(s) ? 0 : label.includes(s) ? 1 : (i.keywords ?? "").toLowerCase().includes(s) ? 2 : i.blurb.toLowerCase().includes(s) ? 3 : 9;
    };
    return ALL_NAV.map((i) => [rank(i), i] as const).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  }, [q]);

  useEffect(() => { if (open) { setQ(""); setIdx(0); requestAnimationFrame(() => input.current?.focus()); } }, [open]);
  useEffect(() => { setIdx(0); }, [q]);
  if (!open || typeof document === "undefined") return null;

  const go = (href: string) => { onClose(); router.push(href); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
    if (e.key === "Enter" && results[idx]) go(results[idx].href);
    if (e.key === "Escape") onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[65] flex items-start justify-center p-3 pt-[12vh] sm:p-6 sm:pt-[14vh]">
      <div className="absolute inset-0 animate-fade-in bg-ink/30" onClick={onClose} aria-hidden />
      <div role="dialog" aria-modal="true" aria-label="Search" className="relative w-full max-w-xl animate-pop-in overflow-hidden rounded-xl border border-border bg-surface shadow-lg" onKeyDown={onKey}>
        <div className="flex items-center gap-2.5 border-b border-border px-4 transition-colors focus-within:bg-subtle/40">
          <Search className="size-4 text-faint" aria-hidden />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search modules…" aria-label="Search"
            role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-activedescendant={results[idx] ? `cmd-${idx}` : undefined}
            className="h-12 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-faint focus-visible:shadow-none sm:text-base" />
          <Kbd>Esc</Kbd>
        </div>
        <ul id="cmd-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-1.5">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">No modules match “{q}”.</li>}
          {results.map((r, i) => (
            <li key={r.href} id={`cmd-${i}`} role="option" aria-selected={i === idx}>
              <button type="button" onMouseEnter={() => setIdx(i)} onClick={() => go(r.href)}
                className={cn("flex w-full items-center gap-3 rounded-sm px-2.5 py-2 text-left", i === idx && "bg-subtle")}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-muted"><r.icon className="size-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{r.label}</span>
                  <span className="block truncate text-xs text-muted">{r.blurb}</span>
                </span>
                {i === idx && <CornerDownLeft className="size-3.5 text-faint" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-border bg-subtle px-4 py-2 text-2xs text-muted">
          <span>Finds pages. Search records on their own page.</span>
          <span className="hidden gap-1 sm:flex"><Kbd>↑</Kbd><Kbd>↓</Kbd> to move</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
