import { cn, initials } from "@/lib/utils";

const avatarTones = ["bg-primary-soft text-primary-ink", "bg-plum-soft text-plum-ink", "bg-warning-soft text-warning-ink", "bg-sunken text-ink-2"];

export function Avatar({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  const tone = avatarTones[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % avatarTones.length];
  return (
    <span title={name} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.38) }}
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold", tone, className)}>
      {initials(name)}
    </span>
  );
}

export const Kbd = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-border bg-subtle px-1 font-sans text-2xs font-medium text-muted">{children}</kbd>
);

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: string; actions?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-xl font-semibold text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Tooltip shown on hover and keyboard focus. Pure CSS: no positioning engine needed for short labels. */
export function Tooltip({ label, children, side = "top" }: { label: string; children: React.ReactNode; side?: "top" | "bottom" | "right" }) {
  const pos = { top: "bottom-full left-1/2 mb-1.5 -translate-x-1/2", bottom: "top-full left-1/2 mt-1.5 -translate-x-1/2", right: "left-full top-1/2 ml-2 -translate-y-1/2" }[side];
  return (
    <span className="group/tt relative inline-flex">
      {children}
      <span role="tooltip" className={cn("pointer-events-none absolute z-50 whitespace-nowrap rounded-xs bg-ink px-2 py-1 text-xs font-medium text-canvas opacity-0 shadow-md transition-opacity duration-fast group-hover/tt:opacity-100 group-hover/tt:delay-300 group-focus-within/tt:opacity-100", pos)}>
        {label}
      </span>
    </span>
  );
}

/** Segmented control for switching views (e.g. 7D / 30D / 90D). */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-sm border border-border bg-subtle p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cn("h-8 rounded-xs px-2.5 text-xs font-medium transition-colors duration-fast sm:h-6",
            value === o.value ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
