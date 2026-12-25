"use client";
import { useId } from "react";
import { Area, ComposedChart, Line, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { nairaShort, naira } from "@/lib/format";

type P = { label: string; revenue: number; orders: number };

export function RevenueChart({ data }: { data: P[] }) {
  const id = `rev-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  // The last month is still in progress: draw it as a dashed segment so a part-month never reads as a collapse.
  const last = data.length - 1;
  const series = data.map((d, i) => ({ ...d, done: i < last ? d.revenue : null, partial: i >= last - 1 ? d.revenue : null, label: i === last ? `${d.label} (so far)` : d.label }));
  const summary = data.map((d) => `${d.label} ${nairaShort(d.revenue)}`).join(", ");
  return (
    <div className="px-2 pb-3 pt-1 sm:px-4">
      <div className="h-56 sm:h-64" role="img" aria-label={`Monthly order revenue: ${summary}`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--series-1))" stopOpacity={0.22} /><stop offset="100%" stopColor="hsl(var(--series-1))" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted))" }} interval={0} tickFormatter={(v: string) => v.replace(" (so far)", "*")} />
            <YAxis tickLine={false} axisLine={false} width={52} tick={{ fontSize: 11, fill: "hsl(var(--muted))" }} tickFormatter={(v: number) => nairaShort(v)} />
            <Tooltip cursor={{ stroke: "hsl(var(--border-strong))" }} content={({ active, payload }) => active && payload?.[0] ? (
              <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-md"><p className="font-medium text-ink">{payload[0].payload.label}</p><p className="num text-ink-2">{naira(payload[0].payload.revenue)}</p><p className="text-muted">{payload[0].payload.orders} orders</p></div>) : null} />
            <Area isAnimationActive={false} type="monotone" dataKey="done" stroke="hsl(var(--series-1))" strokeWidth={2} fill={`url(#${id})`} connectNulls={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "hsl(var(--surface))" }} />
            <Line isAnimationActive={false} type="monotone" dataKey="partial" stroke="hsl(var(--series-1))" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3, fill: "hsl(var(--surface))", strokeWidth: 2 }} activeDot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
