"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/login/actions";
import { LayoutGrid, Moon, Sun } from "lucide-react";
import { NAV, ALL_NAV, MOBILE_TABS } from "@/lib/nav";
import { Modal } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Phone navigation: four primary tabs + a "More" sheet holding every module, grouped like the sidebar. */
export function MobileNav() {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  useEffect(() => { setMore(false); }, [path]);
  const tabs = MOBILE_TABS.map((h) => ALL_NAV.find((i) => i.href === h)!);
  const inMore = !tabs.some((t) => path.startsWith(t.href));

  return (
    <>
      <nav aria-label="Primary" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md md:hidden">
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
          {tabs.map((t) => {
            const active = path.startsWith(t.href);
            return (
              <li key={t.href}>
                <Link href={t.href} aria-current={active ? "page" : undefined}
                  className={cn("flex h-full flex-col items-center justify-center gap-1 text-2xs font-medium", active ? "text-primary-ink" : "text-muted")}>
                  <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-primary-soft")}>
                    <t.icon className="size-[18px]" aria-hidden />
                  </span>
                  {t.label === "Products & Inventory" ? "Products" : t.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setMore(true)} aria-expanded={more}
              className={cn("flex h-full w-full flex-col items-center justify-center gap-1 text-2xs font-medium", inMore ? "text-primary-ink" : "text-muted")}>
              <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", inMore && "bg-primary-soft")}><LayoutGrid className="size-[18px]" aria-hidden /></span>
              More
            </button>
          </li>
        </ul>
      </nav>
      <Modal open={more} onClose={() => setMore(false)} title="All modules">
        <div className="-mx-1 flex flex-col gap-5">
          {NAV.map((s) => (
            <div key={s.label}>
              <p className="eyebrow mb-2 px-1">{s.label}</p>
              <div className="grid grid-cols-3 gap-2">
                {s.items.map((i) => {
                  const active = path.startsWith(i.href);
                  return (
                    <Link key={i.href} href={i.href}
                      className={cn("flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-md border p-2 text-center text-xs font-medium",
                        active ? "border-primary/30 bg-primary-soft text-primary-ink" : "border-border bg-surface text-ink-2")}>
                      <i.icon className="size-5" aria-hidden />
                      <span className="leading-tight">{i.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
          <button type="button" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-sm font-medium text-ink-2">
            {resolvedTheme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            {resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
          </button>
          <button type="button" onClick={() => { void logoutAction(); }}
            className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-sm font-medium text-ink-2">
            <LogOut className="size-4" />Sign out
          </button>
        </div>
      </Modal>
    </>
  );
}
