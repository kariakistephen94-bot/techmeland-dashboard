"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Bell, Plus, Search, Menu as MenuIcon, ChevronsUpDown, Moon, Sun, Users, LogOut, Building2, UserRoundSearch, Package, Megaphone, FileText, BellOff } from "lucide-react";
import { Button, Menu, Kbd, EmptyState } from "@/components/ui";
import { logoutAction } from "@/app/login/actions";
import { LogoMark } from "@/components/brand/logo";

export function Topbar({ onSearch, onMenu }: { onSearch: () => void; onMenu: () => void }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-border bg-canvas/85 px-3 backdrop-blur-md sm:px-6 lg:px-8">
      {/* Phone: logo + page title. Desktop: workspace switcher. */}
      <div className="flex min-w-0 items-center gap-1.5 lg:hidden">
        <button type="button" onClick={onMenu} aria-label="Open sidebar"
          className="-ml-1 flex size-10 items-center justify-center rounded-sm text-ink-2 hover:bg-subtle hover:text-ink md:hidden">
          <MenuIcon className="size-5" />
        </button>
        <LogoMark size={26} className="md:hidden" />
        <span className="text-md font-semibold tracking-[-0.02em] text-ink md:hidden">Techmeland</span>
      </div>
      <Menu label="Workspace" align="start" width={240}
        trigger={(p) => (
          <button type="button" {...p} className="hidden h-8 items-center gap-2 rounded-sm px-2 text-sm font-medium text-ink hover:bg-subtle lg:flex">
            <span className="flex size-5 items-center justify-center rounded-xs bg-ink text-2xs font-semibold text-canvas">T</span>
            Techmeland<ChevronsUpDown className="size-3.5 text-faint" />
          </button>
        )}
        items={[{ label: "Team", icon: <Users />, onSelect: () => router.push("/team") }, "separator", { label: "Sign out", icon: <LogOut />, onSelect: () => { void logoutAction(); } }]}
      />

      <button type="button" onClick={onSearch}
        className="ml-auto flex h-8 items-center gap-2 rounded-sm border border-border bg-surface px-2.5 text-sm text-faint shadow-xs transition-colors hover:border-border-strong max-sm:size-10 max-sm:justify-center max-sm:border-0 max-sm:bg-transparent max-sm:shadow-none md:w-72 lg:ml-6"
        aria-label="Search">
        <Search className="size-4 max-sm:text-ink-2" />
        <span className="hidden flex-1 truncate whitespace-nowrap text-left md:inline">Go to a page…</span>
        <span className="hidden gap-0.5 md:flex"><Kbd>⌘</Kbd><Kbd>K</Kbd></span>
      </button>

      <div className="flex items-center gap-1 md:ml-auto">
        <div className="relative">
          <Button variant="ghost" size="icon" aria-label="Notifications" aria-expanded={notifOpen} onClick={() => setNotifOpen((o) => !o)}>
            <Bell />
          </Button>
          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} aria-hidden />
              <div role="dialog" aria-label="Notifications" className="fixed inset-x-3 top-16 z-50 animate-pop-in rounded-lg border border-border bg-surface shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-1.5 sm:w-[360px]">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <h2 className="text-base font-semibold">Notifications</h2>
                </div>
                <EmptyState icon={<BellOff />} title="No notifications yet"
                  description="Alerts aren't built yet. The Overview page lists overdue invoices, low stock and follow-ups." />
              </div>
            </>
          )}
        </div>
        <Button variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label={resolvedTheme === "dark" ? "Use light theme" : "Use dark theme"}
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          {resolvedTheme === "dark" ? <Sun /> : <Moon />}
        </Button>
        <Menu label="Create" width={230}
          trigger={(p) => (
            <Button variant="primary" {...p} className="max-sm:size-10 max-sm:px-0" aria-label="Create new">
              <Plus /><span className="hidden sm:inline">New</span>
            </Button>
          )}
          items={[
            { label: "Customer", icon: <Building2 />, onSelect: () => router.push("/customers") },
            { label: "Lead", icon: <UserRoundSearch />, onSelect: () => router.push("/leads") },
            { label: "Product", icon: <Package />, onSelect: () => router.push("/products") },
            { label: "Quotation", icon: <FileText />, onSelect: () => router.push("/sales") },
            "separator",
            { label: "Campaign", icon: <Megaphone />, onSelect: () => router.push("/campaigns") },
          ]}
        />
      </div>
    </header>
  );
}
