import tokens from "@/styles/tokens.json";
import { cn } from "@/lib/utils";

type Key = keyof typeof tokens.light;

export function Swatch({ name, role, large }: { name: Key; role: string; large?: boolean }) {
  return (
    <div className="min-w-0">
      <div className={cn("rounded-md border border-black/5", large ? "h-24" : "h-14")} style={{ background: `hsl(var(--${name}))` }} />
      <p className="mt-2 truncate text-sm font-medium text-ink">{name}</p>
      <p className="truncate text-xs text-muted">{role}</p>
      <p className="mt-0.5 font-mono text-2xs uppercase text-faint">
        <span className="dark:hidden">{tokens.light[name]}</span><span className="hidden dark:inline">{tokens.dark[name]}</span>
      </p>
    </div>
  );
}
