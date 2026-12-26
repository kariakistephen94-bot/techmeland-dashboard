import { cn } from "@/lib/utils";
import { MARK, WORD } from "./paths";

/** The lime Techmel mark on its own. `size` is its height. */
export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg height={size} width={(size * 140) / 232} viewBox="0 0 140 232" className={cn("shrink-0", className)} aria-hidden>
      <path fill="#7ADA3C" fillRule="evenodd" d={MARK} />
    </svg>
  );
}

/** The full Techmel logo. The word is black in light and white in dark. */
export function Logo({ collapsed, size = 38, className }: { collapsed?: boolean; size?: number; className?: string }) {
  if (collapsed) return <LogoMark className={className} />;
  return (
    <svg height={size} width={(size * 568) / 232} viewBox="0 0 568 232" className={cn("shrink-0 text-ink", className)} aria-hidden>
      <path fill="#7ADA3C" fillRule="evenodd" d={MARK} />
      <path fill="currentColor" fillRule="evenodd" d={WORD} />
    </svg>
  );
}
