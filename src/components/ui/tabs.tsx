"use client";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Underline tabs. Pass `href` per tab for URL-driven tabs, or `onSelect` for local state. */
export function Tabs<T extends string>({ tabs, value, onSelect, className }: {
  tabs: { value: T; label: string; count?: number; href?: string }[]; value: T; onSelect?: (v: T) => void; className?: string;
}) {
  return (
    <div role="tablist" className={cn("-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4 [scrollbar-width:none] sm:mx-0 sm:px-0", className)}>
      {tabs.map((t) => {
        const active = t.value === value;
        const cls = cn("relative flex h-10 shrink-0 items-center gap-1.5 px-3 text-sm font-medium transition-colors",
          active ? "text-ink after:absolute after:inset-x-2 after:bottom-[-1px] after:h-0.5 after:rounded-full after:bg-primary" : "text-muted hover:text-ink");
        const inner = <>{t.label}{t.count != null && <span className={cn("num rounded-full px-1.5 text-2xs", active ? "bg-primary-soft text-primary-ink" : "bg-sunken text-muted")}>{t.count}</span>}</>;
        return t.href
          ? <Link key={t.value} href={t.href} role="tab" aria-selected={active} className={cls} scroll={false}>{inner}</Link>
          : <button key={t.value} type="button" role="tab" aria-selected={active} className={cls} onClick={() => onSelect?.(t.value)}>{inner}</button>;
      })}
    </div>
  );
}
