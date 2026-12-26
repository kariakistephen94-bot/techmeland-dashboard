"use client";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Switches between the two ways to find facilities. Both stay mounted, so switching doesn't lose what's on screen. */
export function Sources({ google, open, start }: { google: ReactNode; open: ReactNode; start: "google" | "open" }) {
  const [on, setOn] = useState(start);
  return (<>
    <div role="group" aria-label="Where to search" className="mb-5 flex flex-wrap gap-2">
      {([["google", "Google"], ["open", "OpenStreetMap"]] as const).map(([v, l]) => (
        <button key={v} type="button" aria-pressed={on === v} onClick={() => setOn(v)} className={cn("h-10 rounded-full border px-4 text-sm font-medium sm:h-9", on === v ? "border-primary/40 bg-primary-soft text-primary-ink" : "border-border bg-surface text-ink-2 hover:bg-subtle")}>{l}</button>))}
    </div>
    <div hidden={on !== "google"}>{google}</div><div hidden={on !== "open"}>{open}</div>
  </>);
}
