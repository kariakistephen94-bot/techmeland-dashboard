"use client";
import { forwardRef, useId } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

// 16px text on phones stops iOS from zooming into focused fields; 13px from sm up.
const control =
  "w-full rounded-sm border border-border bg-surface px-3 text-[16px] text-ink shadow-xs transition-[border-color,box-shadow] duration-fast placeholder:text-faint hover:border-border-strong focus:border-primary focus:shadow-focus focus:outline-none disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted aria-[invalid=true]:border-danger aria-[invalid=true]:focus:shadow-[0_0_0_3px_hsl(var(--danger)/0.2)] sm:text-sm";

export function Field({ label, hint, error, required, children, className }: {
  label: string; hint?: string; error?: string; required?: boolean; className?: string;
  children: (id: string, describedBy?: string) => React.ReactNode;
}) {
  const id = useId();
  const msgId = hint || error ? `${id}-msg` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}{required && <span className="ml-0.5 text-danger" aria-hidden>*</span>}
      </label>
      {children(id, msgId)}
      {(error || hint) && <p id={msgId} className={cn("text-xs", error ? "text-danger-ink" : "text-muted")}>{error ?? hint}</p>}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { leading?: React.ReactNode }>(
  function Input({ className, leading, ...p }, ref) {
    if (!leading) return <input ref={ref} className={cn(control, "h-10 sm:h-8", className)} {...p} />;
    return (
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-faint [&_svg]:size-4">{leading}</span>
        <input ref={ref} className={cn(control, "h-10 pl-8 sm:h-8", className)} {...p} />
      </div>
    );
  }
);

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...p }, ref) {
    return <textarea ref={ref} className={cn(control, "min-h-[88px] py-2 leading-5", className)} {...p} />;
  }
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...p }, ref) {
    return (
      <div className="relative">
        <select ref={ref} className={cn(control, "h-10 appearance-none pr-8 sm:h-8", className)} {...p}>{children}</select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      </div>
    );
  }
);

export function Checkbox({ label, className, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 text-sm text-ink", className)}>
      <span className="relative inline-flex size-4">
        <input type="checkbox" className="peer size-4 cursor-pointer appearance-none rounded-xs border border-border-strong bg-surface transition-colors checked:border-primary checked:bg-primary focus-visible:shadow-focus" {...p} />
        <Check className="pointer-events-none absolute inset-0 m-auto size-3 text-primary-fg opacity-0 peer-checked:opacity-100" strokeWidth={3} aria-hidden />
      </span>
      {label}
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-base disabled:opacity-50",
        checked ? "bg-primary" : "bg-border-strong")}>
      <span className={cn("inline-block size-4 rounded-full bg-white shadow-sm transition-transform duration-base ease-out", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}
