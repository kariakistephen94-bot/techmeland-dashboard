"use client";
import { useMemo, useState } from "react";

export type SortDir = "asc" | "desc";

/**
 * In-memory list state for tables: text search, filters, sort and pagination.
 * The demo dataset is small enough to ship whole; with a database these become query params.
 */
export function useList<T>(rows: T[], opts: {
  search: (row: T) => string;
  sorters: Record<string, (a: T, b: T) => number>;
  initialSort: { key: string; dir: SortDir };
  pageSize?: number;
}) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, (row: T) => boolean>>({});
  const [sort, setSort] = useState(opts.initialSort);
  const [page, setPage] = useState(1);
  const pageSize = opts.pageSize ?? 12;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows.filter((r) => (!q || opts.search(r).toLowerCase().includes(q)) && Object.values(filters).every((f) => f(r)));
    const cmp = opts.sorters[sort.key];
    if (cmp) out = [...out].sort((a, b) => (sort.dir === "asc" ? cmp(a, b) : -cmp(a, b)));
    return out;
  }, [rows, query, filters, sort, opts]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  return {
    query, setQuery: (q: string) => { setQuery(q); setPage(1); },
    setFilter: (key: string, fn: ((row: T) => boolean) | null) => {
      setFilters((f) => { const n = { ...f }; if (fn) n[key] = fn; else delete n[key]; return n; });
      setPage(1);
    },
    sort, toggleSort: (key: string) => setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" })),
    sortFor: (key: string) => (sort.key === key ? sort.dir : null),
    filtered, pageRows: filtered.slice((current - 1) * pageSize, current * pageSize),
    page: current, pages, setPage, pageSize, total: filtered.length,
  };
}

/** Download rows as a CSV file. */
export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
  // Text that starts like a formula gets a leading apostrophe, so a spreadsheet shows it instead of running it (phone numbers like +234… stay as they are).
  const safe = (v: string | number) => (typeof v === "string" && /^[=@\t\r]|^[+-](?![\d\s()-]+$)/.test(v) ? `'${v}` : String(v ?? ""));
  const esc = (v: string | number) => { const s = safe(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
