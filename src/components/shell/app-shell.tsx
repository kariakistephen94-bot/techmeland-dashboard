"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { MobileNav } from "./mobile-nav";
import { CommandMenu } from "./command-menu";
import { AssistantLauncher } from "./assistant-launcher";
import { ToastProvider } from "@/components/ui";
import { AssistantProvider } from "@/components/assistant/assistant-provider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const path = usePathname();
  useEffect(() => { setDrawer(false); }, [path]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDrawer(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  useEffect(() => { setCollapsed(localStorage.getItem("tm.sidebar") === "1"); }, []);
  const toggle = () => setCollapsed((c) => { localStorage.setItem("tm.sidebar", c ? "0" : "1"); return !c; });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch((s) => !s); }
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") { e.preventDefault(); toggle(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <ToastProvider>
      <AssistantProvider>
      <div className="flex min-h-dvh">
        <Sidebar variant="docked" collapsed={collapsed} onToggle={toggle} className="hidden lg:flex" />
        <Sidebar variant="rail" collapsed onToggle={() => setDrawer(true)} className="hidden md:flex lg:hidden" />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onSearch={() => setSearch(true)} onMenu={() => setDrawer(true)} />
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-12 lg:px-8 lg:pt-7">{children}</main>
        </div>
      </div>
      {drawer && (
        <div className="fixed inset-0 z-[58] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 animate-fade-in bg-ink/30" onClick={() => setDrawer(false)} aria-hidden />
          <div className="absolute inset-y-0 left-0 animate-[slide-in-left_240ms_cubic-bezier(0.2,0.8,0.2,1)] shadow-lg">
            <Sidebar variant="drawer" collapsed={false} onToggle={() => setDrawer(false)} />
          </div>
        </div>
      )}
      <MobileNav />
      <AssistantLauncher />
      <CommandMenu open={search} onClose={() => setSearch(false)} />
      </AssistantProvider>
    </ToastProvider>
  );
}
