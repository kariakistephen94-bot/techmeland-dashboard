"use client";
import { useId } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import type { ChartSpec } from "@/modules/assistant/topics";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

const fmt = (unit: string, v: number) => unit === "naira-m" ? `₦${v}M` : unit === "percent" ? `${v}%` : `${v}`;
const barTone = { primary: "bg-series-1", plum: "bg-series-5", warning: "bg-warning", danger: "bg-danger" };

/** Compact chart for assistant answers. Every chart ships with a text reading so it can be heard as well as seen. */
export function ChartAnswer({ chart, title }: { chart: ChartSpec; title?: string }) {
  const grad = `ans-area-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <figure className="mt-2.5 overflow-hidden rounded-md border border-border bg-surface">
      {title && <figcaption className="border-b border-border px-3 py-2 text-xs font-medium text-ink-2">{title}</figcaption>}
      <div className="px-3 py-3">
        {chart.kind === "area" && (
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart.points} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--series-1))" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="hsl(var(--series-1))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="hsl(var(--grid))" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted))", fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} width={44} tick={{ fill: "hsl(var(--muted))", fontSize: 11 }} tickFormatter={(v) => fmt(chart.unit, v)} />
                <Tooltip cursor={{ stroke: "hsl(var(--border-strong))" }} formatter={(v: number) => [fmt(chart.unit, v), ""]} separator=""
                  contentStyle={{ background: "hsl(var(--surface))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: "hsl(var(--muted))" }} itemStyle={{ color: "hsl(var(--ink))" }} />
                <Area type="monotone" dataKey="value" stroke="hsl(var(--series-1))" strokeWidth={2} fill={`url(#${grad})`}
                  dot={{ r: 2.5, fill: "hsl(var(--series-1))", strokeWidth: 0 }} activeDot={{ r: 4, stroke: "hsl(var(--surface))", strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {chart.kind === "bars" && (() => {
          const top = Math.max(...chart.items.map((i) => i.max ?? i.value));
          return (
            <ul className="flex flex-col gap-2.5">
              {chart.items.map((i) => (
                <li key={i.label}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                    <span className="truncate text-ink-2">{i.label}</span>
                    <span className="num shrink-0 font-medium text-ink">{fmt(chart.unit, i.value)}{i.max != null && <span className="font-normal text-muted"> / {i.max}</span>}</span>
                  </div>
                  <div className="relative h-2 overflow-hidden rounded-full bg-sunken">
                    <div className={cn("h-full rounded-full", barTone[i.tone ?? "primary"])} style={{ width: `${(i.value / top) * 100}%` }} />
                    {i.max != null && <span className="absolute inset-y-0 w-px bg-ink/40" style={{ left: `${(i.max / top) * 100}%` }} title="Minimum" />}
                  </div>
                </li>
              ))}
            </ul>
          );
        })()}

        {chart.kind === "list" && (
          <ul className="-my-1 divide-y divide-border">
            {chart.rows.map((r) => (
              <li key={r.primary} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{r.primary}</p>
                  <p className="truncate text-xs text-muted">{r.secondary}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="num text-sm font-semibold text-ink">{r.value}</span>
                  {r.badge && <Badge tone={r.tone ?? "neutral"}>{r.badge}</Badge>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </figure>
  );
}
