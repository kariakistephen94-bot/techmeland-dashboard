import { cn } from "@/lib/utils";

/** Techmeland mark: a "T" whose stem continues into a clinical cross. */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={cn("shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path d="M8 9.5h16v4.2h-5.9V24h-4.2V13.7H8z" fill="white" />
      <path d="M9.6 17.6h3.4v4.2H9.6zM19 17.6h3.4v4.2H19z" fill="white" opacity=".55" />
    </svg>
  );
}

export function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      {!collapsed && <span className="text-md font-semibold tracking-[-0.02em] text-ink">Techmeland</span>}
    </span>
  );
}
