import { cn } from "@/lib/utils";
import { AlertTriangle, Info, CheckCircle2, XCircle } from "lucide-react";

export const Skeleton = ({ className }: { className?: string }) => (
  <div className={cn("relative overflow-hidden rounded-xs bg-sunken before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer before:bg-gradient-to-r before:from-transparent before:via-surface/70 before:to-transparent", className)} aria-hidden />
);

export function EmptyState({ icon, title, description, action, className }: {
  icon: React.ReactNode; title: string; description?: string; action?: React.ReactNode; className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-10 text-center", className)}>
      <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-border bg-subtle text-muted [&_svg]:size-5">{icon}</div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

const calloutTone = {
  info: { cls: "border-plum/20 bg-plum-soft text-plum-ink", Icon: Info },
  success: { cls: "border-success/20 bg-success-soft text-success-ink", Icon: CheckCircle2 },
  warning: { cls: "border-warning/25 bg-warning-soft text-warning-ink", Icon: AlertTriangle },
  danger: { cls: "border-danger/20 bg-danger-soft text-danger-ink", Icon: XCircle },
};

export function Callout({ tone = "info", title, children, action }: { tone?: keyof typeof calloutTone; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  const { cls, Icon } = calloutTone[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex flex-col gap-3 rounded-md border px-3.5 py-3 sm:flex-row sm:items-start", cls)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium">{title}</p>
        {children && <div className="mt-0.5 opacity-90">{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Progress({ value, tone = "primary", label }: { value: number; tone?: "primary" | "warning" | "danger"; label: string }) {
  const bar = { primary: "bg-primary", warning: "bg-warning", danger: "bg-danger" }[tone];
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-full overflow-hidden rounded-full bg-sunken">
      <div className={cn("h-full rounded-full transition-[width] duration-slow ease-out", bar)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
