import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * KPI tile. `value` null means "no data source yet": it shows an em dash and the reason, never a made-up number.
 * `goodWhen` decides whether a rise is good (revenue) or bad (overdue payments).
 */
export function Stat({ label, value, delta, deltaLabel = "vs last period", goodWhen = "up", icon, note }: {
  label: string; value: string | null; delta?: number | null; deltaLabel?: string; goodWhen?: "up" | "down"; icon?: React.ReactNode; note?: string;
}) {
  const dir = delta == null ? null : delta > 0 ? "up" : delta < 0 ? "down" : "flat";
  const good = dir === "flat" || dir === null ? null : dir === goodWhen;
  const Arrow = dir === "up" ? ArrowUpRight : dir === "down" ? ArrowDownRight : Minus;
  return (
    <div className="flex min-w-0 flex-col rounded-lg border border-border bg-surface p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm leading-tight text-muted sm:truncate">{label}</span>
        {icon && <span className="hidden text-faint sm:inline [&_svg]:size-4">{icon}</span>}
      </div>
      <span className={cn("num mt-2 truncate text-2xl font-semibold tracking-[-0.02em]", value == null ? "text-faint" : "text-ink")}>{value ?? "—"}</span>
      <div className="mt-1.5 flex min-h-[18px] items-center gap-1.5 text-xs">
        {dir && delta != null ? (
          <>
            <span className={cn("num inline-flex items-center gap-0.5 font-medium", good === true && "text-success-ink", good === false && "text-danger-ink", good === null && "text-muted")}>
              <Arrow className="size-3.5" aria-hidden />{Math.abs(delta).toFixed(1)}%
            </span>
            <span className="truncate text-muted">{deltaLabel}</span>
          </>
        ) : note ? <span className="truncate text-muted">{note}</span> : null}
      </div>
    </div>
  );
}
