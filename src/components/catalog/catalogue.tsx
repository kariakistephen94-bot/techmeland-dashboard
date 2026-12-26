"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutGrid, Rows3, Plus, Download, ListChecks, Search, PackageX, SlidersHorizontal } from "lucide-react";
import { Button, Card, Input, Select, Segmented, StatusBadge, Table, THead, Th, TRow, Td, Pagination, EmptyState, Badge, Stat, buttonVariants } from "@/components/ui";
import { ProductImage } from "./product-image";
import { ProductDrawer } from "./product-form";
import { useList, downloadCsv } from "@/lib/use-list";
import { naira, nairaShort, num } from "@/lib/format";
import { CATEGORIES } from "@/modules/catalog/stock";
import type { ProductRow } from "@/modules/catalog/queries";
import { cn } from "@/lib/utils";

export function Catalogue({ products, suppliers }: { products: ProductRow[]; suppliers: { id: string; name: string }[] }) {
  const router = useRouter();
  const [view, setView] = useState<"grid" | "table">("grid");
  const [adding, setAdding] = useState(false);
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [supplier, setSupplier] = useState("");

  const list = useList(products, {
    search: (p) => `${p.name} ${p.sku} ${p.brand} ${p.model} ${p.category}`,
    sorters: {
      name: (a, b) => a.name.localeCompare(b.name), price: (a, b) => a.price - b.price, stock: (a, b) => a.stock - b.stock,
      category: (a, b) => a.category.localeCompare(b.category), revenue: (a, b) => a.revenue - b.revenue,
    },
    initialSort: { key: "name", dir: "asc" }, pageSize: 12,
  });
  const apply = (setter: (v: string) => void, key: string, fn: (v: string) => (p: ProductRow) => boolean) => (v: string) => { setter(v); list.setFilter(key, v ? fn(v) : null); };

  const kpis = useMemo(() => {
    const active = products.filter((p) => p.status === "active");
    return {
      skus: active.length, units: active.reduce((s, p) => s + p.stock, 0),
      value: active.reduce((s, p) => s + p.stock * p.cost, 0),
      low: active.filter((p) => p.state === "low_stock" || p.state === "out_of_stock").length,
    };
  }, [products]);
  const hasFilters = Boolean(category || stock || supplier || list.query);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Products" value={String(kpis.skus)} note="Active in catalogue" />
        <Stat label="Units in stock" value={num(kpis.units)} note="Across all products" />
        <Stat label="Stock value (at cost)" value={nairaShort(kpis.value)} note="Cost price × on hand" />
        <Stat label="Need restocking" value={String(kpis.low)} note="At or below minimum" />
      </div>

      <Card className="mt-5">
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <div className="min-w-0 flex-1 lg:min-w-60 lg:max-w-sm"><Input leading={<Search />} placeholder="Search name, SKU or brand…" aria-label="Search products" value={list.query} onChange={(e) => list.setQuery(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <Select aria-label="Category" value={category} onChange={(e) => apply(setCategory, "cat", (v) => (p) => p.category === v)(e.target.value)} className="sm:w-48">
              <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
            <Select aria-label="Stock level" value={stock} onChange={(e) => apply(setStock, "stock", (v) => (p) => p.state === v)(e.target.value)} className="sm:w-40">
              <option value="">Any stock level</option><option value="in_stock">In stock</option><option value="low_stock">Low stock</option><option value="out_of_stock">Out of stock</option></Select>
            <Select aria-label="Supplier" value={supplier} onChange={(e) => apply(setSupplier, "sup", (v) => (p) => p.supplierId === v)(e.target.value)} className="col-span-2 sm:w-48">
              <option value="">All suppliers</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <Segmented label="View" value={view} onChange={setView} options={[{ value: "grid", label: "Grid" }, { value: "table", label: "Table" }]} />
            <Button className="hidden sm:inline-flex" onClick={() => downloadCsv("techmeland-products.csv", ["SKU", "Name", "Category", "Brand", "Price", "Cost", "Stock", "Minimum"], list.filtered.map((p) => [p.sku, p.name, p.category, p.brand, p.price, p.cost, p.stock, p.minStock]))}><Download />Export</Button>
            <Link href="/products/manage" className={buttonVariants()}><ListChecks />Edit many</Link>
            <Button variant="primary" onClick={() => setAdding(true)}><Plus />Add product</Button>
          </div>
        </div>

        {list.total === 0 ? (
          <EmptyState icon={<PackageX />} title="No products match" description="Try a different search or clear the filters."
            action={hasFilters ? <Button onClick={() => { setCategory(""); setStock(""); setSupplier(""); list.setQuery(""); ["cat", "stock", "sup"].forEach((k) => list.setFilter(k, null)); }}>Clear filters</Button> : undefined} />
        ) : view === "grid" ? (
          <ul className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:gap-4 sm:p-4 xl:grid-cols-4">
            {list.pageRows.map((p, i) => (
              <li key={p.id}>
                <Link href={`/products/${p.id}`} className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface transition-[border-color,box-shadow] duration-base hover:border-border-strong hover:shadow-md">
                  <ProductImage src={p.image} alt={p.name} priority={i < 4} className="aspect-[4/3] w-full transition-transform duration-slow group-hover:scale-[1.02]" />
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <p className="text-2xs font-medium uppercase tracking-wide text-muted">{p.category.replace(" Equipment", "")}</p>
                    <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink">{p.name}</h3>
                    <p className="font-mono text-2xs text-faint">{p.sku}</p>
                    <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                      <span className="num text-sm font-semibold text-ink">{p.price > 0 ? nairaShort(p.price) : "Price not set"}</span>
                      <StatusBadge status={p.state} />
                    </div>
                    <p className={cn("num text-xs", p.state === "low_stock" || p.state === "out_of_stock" ? "text-warning-ink" : "text-muted")}>{p.stock} in stock{p.stock < p.minStock && ` · min ${p.minStock}`}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Table>
            <THead><tr>
              <Th sort={list.sortFor("name")} onSort={() => list.toggleSort("name")}>Product</Th>
              <Th sort={list.sortFor("category")} onSort={() => list.toggleSort("category")}>Category</Th>
              <Th align="right" sort={list.sortFor("price")} onSort={() => list.toggleSort("price")}>Price</Th>
              <Th align="right" sort={list.sortFor("stock")} onSort={() => list.toggleSort("stock")}>In stock</Th>
              <Th>Status</Th>
              <Th align="right" sort={list.sortFor("revenue")} onSort={() => list.toggleSort("revenue")}>Revenue (12 mo)</Th>
            </tr></THead>
            <tbody>
              {list.pageRows.map((p) => (
                <TRow key={p.id} onClick={() => router.push(`/products/${p.id}`)}>
                  <Td><div className="flex items-center gap-3"><ProductImage src={p.image} alt="" className="size-9 shrink-0 rounded-sm" sizes="36px" /><div className="min-w-0"><p className="truncate font-medium">{p.name}</p><p className="font-mono text-2xs text-faint">{p.sku}</p></div></div></Td>
                  <Td label="Category" className="text-ink-2">{p.category.replace(" Equipment", "")}</Td>
                  <Td label="Price" align="right">{p.price > 0 ? naira(p.price) : "Not set"}</Td>
                  <Td label="In stock" align="right">{p.stock}<span className="text-faint"> / min {p.minStock}</span></Td>
                  <Td label="Status"><StatusBadge status={p.state} /></Td>
                  <Td label="Revenue" align="right" className="font-medium">{nairaShort(p.revenue)}</Td>
                </TRow>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={list.page} pages={list.pages} total={list.total} pageSize={list.pageSize} onPage={list.setPage} noun="products" />
      </Card>

      <ProductDrawer open={adding} onClose={() => setAdding(false)} suppliers={suppliers} onSaved={(id) => router.push(`/products/${id}`)} />
    </>
  );
}
