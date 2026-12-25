"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, X, PanelLeftOpen } from "lucide-react";
import { NAV } from "@/lib/nav";
import { Logo } from "@/components/brand/logo";
import { Tooltip, Kbd } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * - `docked` (≥1024px): full sidebar that collapses to an icon rail. A round toggle sits on its edge, always visible.
 * - `rail` (768–1023px): icon rail; its expand button opens the full sidebar as a drawer.
 * - `drawer`: full sidebar sliding over the page (tablets and phones), with a close button.
 */
export function Sidebar({ variant, collapsed, onToggle, className }: {
  variant: "docked" | "rail" | "drawer"; collapsed: boolean; onToggle: () => void; className?: string;
}) {
  const path = usePathname();
  const rail = variant === "rail" || (variant === "docked" && collapsed);
  const expandLabel = variant === "rail" ? "Open sidebar" : "Expand sidebar";

  return (
    <aside className={cn("relative flex h-dvh shrink-0 flex-col border-r border-border bg-canvas transition-[width] duration-base ease-out",
      rail ? "w-[64px]" : variant === "drawer" ? "w-[284px] max-w-[85vw]" : "w-[244px]",
      variant !== "drawer" && "sticky top-0 z-[45]", className)}>

      {/* Edge toggle: always visible on the docked sidebar */}
      {variant === "docked" && (
        <button type="button" onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}
          title={`${collapsed ? "Expand" : "Collapse"} sidebar (Ctrl+\\)`}
          className="absolute -right-3 top-[18px] z-20 flex size-6 items-center justify-center rounded-full border border-border-strong bg-surface text-ink-2 shadow-sm transition-colors hover:border-primary hover:bg-primary hover:text-primary-fg">
          {collapsed ? <ChevronRight className="size-3.5" /> : <ChevronLeft className="size-3.5" />}
        </button>
      )}

      <div className={cn("flex h-14 shrink-0 items-center", rail ? "justify-center" : "justify-between px-4")}>
        <Link href="/overview" aria-label="Techmeland home"><Logo collapsed={rail} /></Link>
        {variant === "drawer" && (
          <button type="button" onClick={onToggle} aria-label="Close sidebar" className="flex size-9 items-center justify-center rounded-sm text-muted hover:bg-subtle hover:text-ink">
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* Rail: a clear expand button right under the logo */}
      {rail && (
        <div className="flex justify-center pb-1">
          <Tooltip label={expandLabel} side="right">
            <button type="button" onClick={onToggle} aria-label={expandLabel}
              className="flex size-10 items-center justify-center rounded-sm border border-border bg-surface text-ink-2 shadow-xs hover:border-primary hover:text-primary">
              <PanelLeftOpen className="size-4" />
            </button>
          </Tooltip>
        </div>
      )}

      <nav aria-label="Main" className={cn("flex-1 overflow-y-auto overflow-x-hidden pb-4", rail ? "px-3" : "px-2.5")}>
        {NAV.map((section) => (
          <div key={section.label} className="mt-4 first:mt-1">
            {rail ? <div className="mx-1 mb-2 h-px bg-border" /> : <p className="eyebrow mb-1 px-2.5">{section.label}</p>}
            <ul className="flex flex-col gap-px">
              {section.items.map((item) => {
                const active = path === item.href || path.startsWith(item.href + "/");
                const link = (
                  <Link href={item.href} aria-current={active ? "page" : undefined} aria-label={rail ? item.label : undefined}
                    className={cn("group relative flex items-center gap-2.5 rounded-sm text-sm transition-colors duration-fast",
                      rail ? "size-10 justify-center" : "h-9 px-2.5 lg:h-8",
                      active ? "bg-surface font-medium text-ink shadow-xs ring-1 ring-border" : "text-ink-2 hover:bg-subtle hover:text-ink")}>
                    {active && <span className={cn("absolute top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary", rail ? "-left-3" : "-left-2.5")} aria-hidden />}
                    <item.icon className={cn("size-4 shrink-0", active ? "text-primary" : "text-muted group-hover:text-ink-2")} />
                    {!rail && <span className="truncate">{item.label}</span>}
                  </Link>
                );
                return <li key={item.href}>{rail ? <Tooltip label={item.label} side="right">{link}</Tooltip> : link}</li>;
              })}
            </ul>
          </div>
        ))}
      </nav>

      {variant === "docked" && !collapsed && (
        <div className="border-t border-border px-4 py-2.5">
          <button type="button" onClick={onToggle} className="flex w-full items-center justify-between rounded-sm text-xs text-muted hover:text-ink">
            <span>Collapse sidebar</span><span className="flex gap-1"><Kbd>Ctrl</Kbd><Kbd>\</Kbd></span>
          </button>
        </div>
      )}
    </aside>
  );
}
