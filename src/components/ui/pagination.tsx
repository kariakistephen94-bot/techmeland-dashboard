import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({ page, pages, total, pageSize, onPage, noun = "results" }: {
  page: number; pages: number; total: number; pageSize: number; onPage: (p: number) => void; noun?: string;
}) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1, to = Math.min(total, page * pageSize);
  const btn = "flex size-9 items-center justify-center rounded-sm border border-border bg-surface text-ink-2 hover:bg-subtle disabled:pointer-events-none disabled:opacity-40 sm:size-8";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-muted sm:px-5">
      <span className="num">{from}–{to} of {total} {noun}</span>
      <div className="flex items-center gap-1.5">
        <button type="button" className={btn} onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page"><ChevronLeft className="size-4" /></button>
        <span className="num min-w-[56px] text-center text-xs">Page {page} / {pages}</span>
        <button type="button" className={cn(btn)} onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page"><ChevronRight className="size-4" /></button>
      </div>
    </nav>
  );
}
