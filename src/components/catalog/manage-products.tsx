"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Save, Search, Trash2, Undo2, X } from "lucide-react";
import { Badge, Button, Callout, Card, Checkbox, EmptyState, Input, Modal, Select, useToast } from "@/components/ui";
import { CATEGORIES } from "@/modules/catalog/stock";
import { deleteProducts, saveProducts } from "@/modules/catalog/bulk-actions";
import { MAX_PHOTOS, ownPhotos } from "@/modules/catalog/photo-list";
import type { ProductRow } from "@/modules/catalog/queries";
import { cn } from "@/lib/utils";
import { PickButton, uploadPhoto, usePreviews, type Picked } from "./photo-upload";
import { ProductImage } from "./product-image";

const FIELDS = ["name", "category", "price", "stock", "status", "summary"] as const;
type FieldName = (typeof FIELDS)[number];
type Values = Record<FieldName, string>;
type Row = { key: string; id?: string; sku: string; image: string; photoCount: number; values: Values; saved: Values | null; files: Picked[]; errors: Record<string, string> };

const NO_FILES: Picked[] = [];
const BLANK: Values = { name: "", category: "", price: "", stock: "0", status: "active", summary: "" };
const fromProduct = (p: ProductRow): Row => {
  const values: Values = { name: p.name, category: p.category, price: p.price > 0 ? String(p.price) : "", stock: String(p.stock), status: p.status, summary: p.summary };
  return { key: p.id, id: p.id, sku: p.sku, image: p.image, photoCount: ownPhotos(p).length, values, saved: values, files: NO_FILES, errors: {} };
};
const edited = (r: Row) => !r.saved || FIELDS.some((f) => r.values[f] !== r.saved![f]);
const changed = (r: Row) => edited(r) || r.files.length > 0;
/** "1,250,000" and "₦1250000" are both fine. Empty is `empty`; anything else that isn't a number is NaN and gets refused. */
const number = (s: string, empty: number) => { const t = s.replace(/[₦,\s]/g, ""); return t === "" ? empty : Number(t); };
/** "bedside_monitor-2.jpg" → "Bedside monitor 2". Camera names such as IMG_1234 say nothing, so they give an empty name. */
function nameFromFile(file: string) {
  const s = file.replace(/\.[^.]+$/, "").replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
  if (!/[a-z]{3}/i.test(s) || /^(img|dsc|dscn|pxl|image|photo|picture|screenshot|whatsapp image|received|mvimg|vid)\b/i.test(s) || /^[0-9a-f ]{16,}$/i.test(s)) return "";
  return (s[0].toUpperCase() + s.slice(1)).slice(0, 160);
}

export function ManageProducts({ products }: { products: ProductRow[] }) {
  const toast = useToast();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() => products.map(fromProduct));
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState("");
  const [reading, setReading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const nextKey = useRef(0);
  const dirty = rows.filter(changed);
  const busy = Boolean(progress) || reading;

  // Warn before the browser closes or reloads with unsaved work.
  useEffect(() => {
    if (!dirty.length) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty.length]);

  const patch = (key: string, change: (r: Row) => Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...change(r) } : r)));
  const setField = (keys: Set<string>, f: FieldName, value: string) =>
    setRows((all) => all.map((r) => { if (!keys.has(r.key)) return r; const { [f]: _, ...errors } = r.errors; return { ...r, values: { ...r.values, [f]: value }, errors }; }));
  const addRows = (list: { name: string; files: Picked[] }[]) => {
    setQuery("");
    setRows((all) => [...list.map((x) => ({ key: `new-${++nextKey.current}`, sku: "", image: "", photoCount: 0, values: { ...BLANK, name: x.name }, saved: null, files: x.files, errors: {} })), ...all]);
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => `${r.values.name} ${r.sku} ${r.values.category}`.toLowerCase().includes(q)) : rows;
  }, [rows, query]);
  const selection = new Set(shown.filter((r) => picked.has(r.key)).map((r) => r.key));
  const toggle = (key: string) => setPicked((s) => { const n = new Set(s); if (!n.delete(key)) n.add(key); return n; });

  const save = async () => {
    setProgress("Saving…");
    try {
      const work = rows.filter(changed);
      const res = await saveProducts(work.filter(edited).map((r) => ({
        key: r.key, id: r.id, name: r.values.name, category: r.values.category, price: number(r.values.price, 0), stock: number(r.values.stock, 0),
        status: r.values.status as "active" | "discontinued", summary: r.values.summary,
      })));
      if (!res.ok) { toast({ tone: "danger", title: "Couldn't save", description: `${res.error} Reload this page first to see what was saved.` }); return; }
      const byKey = new Map(res.data!.map((x) => [x.key, x]));
      setRows((all) => all.map((r) => { const x = byKey.get(r.key); return !x ? r : x.fields ? { ...r, errors: x.fields } : { ...r, id: x.id, saved: r.values, errors: {} }; }));

      // Photos, one at a time, for every row that now exists.
      const queue = work.flatMap((r) => { const x = byKey.get(r.key); const id = x?.fields ? undefined : x?.id ?? r.id; return id ? r.files.map((file) => ({ key: r.key, id, file })) : []; });
      let done = 0; const failed = new Map<string, string>();
      for (const q of queue) {
        if (failed.has(q.key)) continue;
        setProgress(`Uploading photo ${done + failed.size + 1} of ${queue.length}`);
        const error = await uploadPhoto(q.id, q.file.blob);
        if (error) { failed.set(q.key, error); continue; }
        done++;
        patch(q.key, (r) => ({ files: r.files.filter((f) => f !== q.file), photoCount: r.photoCount + 1 }));
      }
      if (failed.size) setRows((all) => all.map((r) => (failed.has(r.key) ? { ...r, errors: { ...r.errors, photo: failed.get(r.key)! } } : r)));

      const bad = res.data!.filter((x) => x.fields).length;
      const good = work.length - bad - [...failed.keys()].filter((k) => !byKey.get(k)?.fields).length;
      if (bad || failed.size) toast({ tone: "danger", title: `${good} saved, ${work.length - good} still need attention`, description: "Fix the rows marked in red, then save again." });
      else toast({ tone: "success", title: `${good} ${good === 1 ? "product" : "products"} saved`, description: "The website updates within about 5 minutes." });
      router.refresh();
    } catch {
      toast({ tone: "danger", title: "The connection dropped", description: "Check your internet, then reload this page to see what was saved." });
    } finally { setProgress(""); }
  };

  // After a refresh, take over codes and photos that the server has filled in. What the user typed stays.
  useEffect(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    setRows((all) => all.map((r) => { const p = r.id ? byId.get(r.id) : undefined; return p ? { ...r, sku: p.sku, image: p.image, photoCount: ownPhotos(p).length } : r; }));
  }, [products]);

  const removeSelected = async () => {
    const chosen = rows.filter((r) => selection.has(r.key));
    const ids = chosen.flatMap((r) => (r.id ? [r.id] : []));
    setProgress("Deleting…");
    try {
      const res = ids.length ? await deleteProducts(ids) : { ok: true as const, data: { deleted: [] as string[], kept: [] as string[] } };
      if (!res.ok) { toast({ tone: "danger", title: "Couldn't delete", description: res.error }); return; }
      const gone = new Set(res.data!.deleted), kept = res.data!.kept;
      setRows((all) => all.filter((r) => !selection.has(r.key) || (r.id && !gone.has(r.id))));
      setPicked(new Set()); setConfirming(false);
      if (kept.length) toast({ tone: "info", title: `${kept.length} kept`, description: `On orders or quotations, so mark discontinued instead: ${kept.slice(0, 3).join(", ")}${kept.length > 3 ? "…" : ""}` });
      else toast({ tone: "success", title: "Deleted" });
      router.refresh();
    } catch { toast({ tone: "danger", title: "The connection dropped", description: "Reload this page to see what was deleted." }); }
    finally { setProgress(""); }
  };
  const discard = () => setRows((all) => all.filter((r) => r.saved).map((r) => ({ ...r, values: r.saved!, files: NO_FILES, errors: {} })));

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Link href="/products" onClick={(e) => { if (dirty.length && !window.confirm("Leave without saving your changes?")) e.preventDefault(); }} className="mr-auto inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Products</Link>
        <PickButton label="Add from photos" size="md" max={50} busy={Boolean(progress)} onReading={setReading} onPick={(list) => addRows(list.map((p) => ({ name: nameFromFile(p.name), files: [p] })))} />
        <Button disabled={busy} onClick={() => addRows([{ name: "", files: NO_FILES }])}><Plus />Add row</Button>
      </div>

      <div className="sticky top-14 z-30 -mx-1 mb-3 rounded-md border border-border bg-surface p-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-40"><Input leading={<Search />} placeholder="Search products…" aria-label="Search products" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          {dirty.length > 0 && <Button variant="ghost" disabled={busy} onClick={discard}><Undo2 />Discard</Button>}
          <Button variant="primary" loading={busy} disabled={!dirty.length} onClick={() => void save()}>{!busy && <Save />}{progress || (reading ? "Reading photos…" : dirty.length ? `Save ${dirty.length} ${dirty.length === 1 ? "change" : "changes"}` : "Nothing to save")}</Button>
        </div>
        {selection.size > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-2 text-sm">
            <span className="font-medium text-ink">{selection.size} selected</span>
            <Select aria-label="Set category for selected" className="w-44" value="" onChange={(e) => setField(selection, "category", e.target.value)}><option value="">Set category…</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
            <Select aria-label="Set status for selected" className="w-36" value="" onChange={(e) => setField(selection, "status", e.target.value)}><option value="">Set status…</option><option value="active">Active</option><option value="discontinued">Discontinued</option></Select>
            <Button variant="ghost" className="text-danger-ink hover:bg-danger-soft hover:text-danger-ink" disabled={busy} onClick={() => setConfirming(true)}><Trash2 />Delete</Button>
          </div>
        )}
      </div>

      <Card>
        <div className="hidden items-center gap-3 border-b border-border px-4 py-2 text-xs font-medium text-muted lg:grid lg:grid-cols-[16px_88px_minmax(0,1fr)_190px_120px_80px_130px_32px]">
          <Checkbox aria-label="Select all" checked={shown.length > 0 && selection.size === shown.length} onChange={(e) => setPicked(e.target.checked ? new Set(shown.map((r) => r.key)) : new Set())} />
          <span>Photos</span><span>Name and summary</span><span>Category</span><span>Price (₦)</span><span>Stock</span><span>Status</span><span />
        </div>
        {shown.length === 0 ? <EmptyState icon={<Search />} title={rows.length ? "No products match" : "No products yet"} description={rows.length ? "Try a different search." : "Add a row, or start from your photos."} /> : (
          <ul className="divide-y divide-border">
            {shown.map((r) => (
              <RowEditor key={r.key} row={r} selected={picked.has(r.key)} busy={busy} onSelect={() => toggle(r.key)} onReading={setReading}
                onField={(f, v) => setField(new Set([r.key]), f, v)}
                onFiles={(change) => patch(r.key, (x) => { const { photo: _, ...errors } = x.errors; return { files: change(x.files), errors }; })}
                onRemove={r.id ? undefined : () => setRows((all) => all.filter((x) => x.key !== r.key))} />
            ))}
          </ul>
        )}
      </Card>

      <Modal open={confirming} onClose={() => setConfirming(false)} title={`Delete ${selection.size} ${selection.size === 1 ? "product" : "products"}?`} description="They are removed from the dashboard and the website. This can't be undone."
        footer={<><Button onClick={() => setConfirming(false)}>Cancel</Button><Button variant="danger" loading={busy} onClick={() => void removeSelected()}>Delete</Button></>}>
        <Callout tone="info" title="Only hiding them?">Set their status to Discontinued instead. They leave the website but stay in your records.</Callout>
      </Modal>
    </>
  );
}

function RowEditor({ row: r, selected, busy, onSelect, onField, onFiles, onRemove, onReading }: {
  row: Row; selected: boolean; busy: boolean; onSelect: () => void; onField: (f: FieldName, v: string) => void;
  onFiles: (change: (files: Picked[]) => Picked[]) => void; onRemove?: () => void; onReading: (reading: boolean) => void;
}) {
  const previews = usePreviews(r.files);
  const count = r.photoCount + r.files.length;
  const label = r.values.name || "new product";
  const input = (f: FieldName) => ({ value: r.values[f], disabled: busy, "aria-invalid": Boolean(r.errors[f]), onChange: (e: { target: { value: string } }) => onField(f, e.target.value) });
  const problems = Object.values(r.errors);
  return (
    <li className={cn("grid grid-cols-[16px_72px_minmax(0,1fr)_32px] items-start gap-x-3 gap-y-2 px-3 py-3 sm:px-4 lg:grid-cols-[16px_88px_minmax(0,1fr)_190px_120px_80px_130px_32px]", problems.length ? "bg-danger-soft/40" : changed(r) && "bg-primary-soft/40")}>
      <Checkbox className="mt-3 lg:mt-2" aria-label={`Select ${label}`} checked={selected} onChange={onSelect} />
      <div className="flex flex-col items-start gap-1.5">
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted picture */}
          {previews.length && !r.photoCount ? <img src={previews[0]} alt="" className="size-[72px] rounded-md object-cover" /> : <ProductImage src={r.image} alt="" className="size-[72px] rounded-md" sizes="72px" />}
          {count > 1 && <span className="absolute bottom-1 right-1 rounded-xs bg-surface/90 px-1 text-2xs font-medium text-ink">{count}</span>}
        </div>
        <div className="flex">
          <PickButton iconOnly label={`Add photos to ${label}`} size="icon-sm" variant="ghost" busy={busy} max={MAX_PHOTOS - count} onReading={onReading} onPick={(p) => onFiles((files) => [...files, ...p])} />
          {r.files.length > 0 && <Button size="icon-sm" variant="ghost" disabled={busy} aria-label={`Remove the new photos of ${label}`} title="Remove new photos" onClick={() => onFiles(() => NO_FILES)}><X /></Button>}
        </div>
      </div>
      <div className={cn("flex min-w-0 flex-col gap-2", !onRemove && "max-lg:col-span-2")}>
        <Input aria-label={`Name of ${label}`} placeholder="Product name" {...input("name")} />
        <Input aria-label={`Summary of ${label}`} placeholder="One line shown on the website" {...input("summary")} />
        <p className="flex flex-wrap items-center gap-2 font-mono text-2xs text-faint">{r.sku || <Badge tone="success">New</Badge>}{r.files.length > 0 && <span className="font-sans text-muted">{r.files.length} new {r.files.length === 1 ? "photo" : "photos"}</span>}{r.id && <Link href={`/products/${r.id}`} target="_blank" className="font-sans text-primary-ink hover:underline">Open</Link>}</p>
      </div>
      <div className="col-span-full row-start-2 grid grid-cols-2 gap-2 lg:contents">
        <Select aria-label={`Category of ${label}`} {...input("category")}><option value="" disabled>Category</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
        <Input aria-label={`Price of ${label}`} inputMode="decimal" placeholder="Price ₦" {...input("price")} />
        <Input aria-label={`Stock of ${label}`} inputMode="numeric" placeholder="Stock" {...input("stock")} />
        <Select aria-label={`Status of ${label}`} {...input("status")}><option value="active">Active</option><option value="discontinued">Discontinued</option></Select>
      </div>
      {onRemove && <div className="col-start-4 row-start-1 lg:col-start-8"><Button size="icon" variant="ghost" disabled={busy} aria-label={`Remove ${label}`} onClick={onRemove}><X /></Button></div>}
      {problems.length > 0 && <p role="alert" className="col-span-full text-xs font-medium text-danger-ink lg:col-start-3">{problems.join(" ")}</p>}
    </li>
  );
}
