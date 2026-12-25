import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-sunken text-ink-2",
  primary: "bg-primary-soft text-primary-ink",
  plum: "bg-plum-soft text-plum-ink",
  success: "bg-success-soft text-success-ink",
  warning: "bg-warning-soft text-warning-ink",
  danger: "bg-danger-soft text-danger-ink",
  outline: "border border-border text-ink-2",
} as const;
const dots: Record<keyof typeof tones, string> = {
  neutral: "bg-faint", primary: "bg-primary", plum: "bg-plum", success: "bg-success",
  warning: "bg-warning", danger: "bg-danger", outline: "bg-faint",
};
export type Tone = keyof typeof tones;

export function Badge({ tone = "neutral", dot, className, children }: { tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded-xs px-1.5 text-2xs font-medium", tones[tone], className)}>
      {dot && <span className={cn("size-1.5 rounded-full", dots[tone])} aria-hidden />}
      {children}
    </span>
  );
}

/** Small live-state dot, e.g. for connection status. `pulse` only when the state is live and confirmed. */
export function StatusDot({ tone = "neutral", pulse, label }: { tone?: Tone; pulse?: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink-2">
      <span className="relative flex size-2">
        {pulse && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-60", dots[tone])} />}
        <span className={cn("relative size-2 rounded-full", dots[tone])} />
      </span>
      {label}
    </span>
  );
}
