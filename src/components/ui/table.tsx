import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Responsive table: rows collapse into labelled cards under 768px (give each <Td> a `label`). */
export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="rt w-full border-separate border-spacing-0 text-sm">{children}</table>
    </div>
  );
}

export const THead = ({ children }: { children: React.ReactNode }) => (
  <thead className="[&_th]:sticky [&_th]:top-0 [&_th]:z-[1]">{children}</thead>
);

export function Th({ children, align = "left", sort, onSort, className }: {
  children?: React.ReactNode; align?: "left" | "right"; sort?: "asc" | "desc" | null; onSort?: () => void; className?: string;
}) {
  const Icon = sort === "asc" ? ArrowUp : sort === "desc" ? ArrowDown : ChevronsUpDown;
  return (
    <th scope="col" aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}
      className={cn("h-9 whitespace-nowrap border-b border-border bg-subtle px-3 text-xs font-medium text-muted first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5", align === "right" ? "text-right" : "text-left", className)}>
      {onSort ? (
        <button type="button" onClick={onSort} className={cn("inline-flex items-center gap-1 hover:text-ink", align === "right" && "flex-row-reverse")}>
          {children}<Icon className={cn("size-3", !sort && "opacity-40")} aria-hidden />
        </button>
      ) : children}
    </th>
  );
}

export const TRow = ({ children, selected, onClick }: { children: React.ReactNode; selected?: boolean; onClick?: () => void }) => (
  <tr onClick={onClick} data-selected={selected || undefined}
    className={cn("group transition-colors duration-fast hover:bg-subtle/70 data-[selected]:bg-primary-soft/60", onClick && "cursor-pointer")}>
    {children}
  </tr>
);

export function Td({ children, label, align = "left", className }: { children?: React.ReactNode; label?: string; align?: "left" | "right"; className?: string }) {
  return (
    <td data-label={label}
      className={cn("h-11 whitespace-nowrap border-b border-border px-3 text-ink first:pl-4 last:pr-4 group-last:border-0 sm:first:pl-5 sm:last:pr-5", align === "right" && "num text-right", className)}>
      {children}
    </td>
  );
}
