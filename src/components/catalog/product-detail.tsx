"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, PackagePlus, Trash2, ShieldCheck, Truck } from "lucide-react";
import { Button, Card, CardHeader, CardBody, StatusBadge, Table, THead, Th, TRow, Td, Modal, Callout, Badge, Stat, useToast, EmptyState } from "@/components/ui";
import { ProductImage } from "./product-image";
import { ProductDrawer } from "./product-form";
import { StockModal } from "./stock-modal";
import { deleteProduct } from "@/modules/catalog/actions";
import type { getProduct } from "@/modules/catalog/queries";
import { naira, nairaShort, date, dateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type Detail = NonNullable<ReturnType<typeof getProduct>>;

export function ProductDetail({ detail, suppliers }: { detail: Detail; suppliers: { id: string; name: string }[] }) {
  const { product: p, supplier, history, orders, unitsSold, revenue } = detail;
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [stocking, setStocking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [delError, setDelError] = useState<string>();
  const [pending, start] = useTransition();
  const margin = p.price > 0 ? ((p.price - p.cost) / p.price) * 100 : 0;

  const del = () => start(async () => {
    const res = await deleteProduct(p.id);
    if (!res.ok) { setDelError(res.error); return; }
    toast({ tone: "success", title: "Product deleted", description: p.name });
    router.push("/products");
  });

  return (
    <>
      <Link href="/products" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Products</Link>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <ProductImage src={p.image} alt={p.name} priority className="aspect-[4/3] w-full rounded-lg border border-border" sizes="(max-width: 1024px) 100vw, 480px" />
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-2"><Badge tone="outline">{p.category}</Badge><StatusBadge status={p.state} /></div>
          <h1 className="mt-2 text-2xl font-semibold text-ink">{p.name}</h1>
          <p className="mt-1 font-mono text-sm text-muted">{[p.sku, `${p.brand} ${p.model}`.trim()].filter(Boolean).join(" · ")}</p>
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-ink-2">{p.description}</p>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="num whitespace-nowrap text-3xl font-semibold tracking-tight text-ink">{p.price > 0 ? naira(p.price) : "Price not set"}</span><span className="text-sm text-muted">{p.price > 0 ? `list price${p.cost > 0 ? ` · ${margin.toFixed(0)}% margin` : ""}` : "Add a price before quoting this product"}</span></div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setStocking(true)}><PackagePlus />Adjust stock</Button>
            <Button onClick={() => setEditing(true)}><Pencil />Edit</Button>
            <Button variant="ghost" className="text-danger-ink hover:bg-danger-soft hover:text-danger-ink" onClick={() => { setDelError(undefined); setConfirming(true); }}><Trash2 />Delete</Button>
          </div>
          {p.uses.length > 0 && <div className="mt-5 flex flex-wrap gap-1.5">{p.uses.map((u) => <Badge key={u} tone="neutral">{u}</Badge>)}</div>}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="In stock" value={String(p.stock)} note={`Minimum ${p.minStock}`} />
        <Stat label="Units sold (12 mo)" value={String(unitsSold)} />
        <Stat label="Revenue (12 mo)" value={nairaShort(revenue)} />
        <Stat label="Stock value (cost)" value={nairaShort(p.stock * p.cost)} />
      </div>

      {p.state === "low_stock" || p.state === "out_of_stock" ? (
        <div className="mt-5"><Callout tone="warning" title={p.state === "out_of_stock" ? "Out of stock" : `Below minimum: ${p.stock} of ${p.minStock}`}
          action={<Button size="sm" onClick={() => setStocking(true)}>Record receipt</Button>}>
          {supplier ? `${supplier.name} typically delivers in ${supplier.leadTimeDays} days.` : "Reorder from your supplier."}</Callout></div>
      ) : null}

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="Specifications" />
          <CardBody>
            {p.specs.length ? <dl className="divide-y divide-border">{p.specs.map((s) => <div key={s.label} className="flex justify-between gap-4 py-2 text-sm"><dt className="text-muted">{s.label}</dt><dd className="text-right text-ink">{s.value}</dd></div>)}</dl>
              : <p className="text-sm text-muted">No specifications yet.</p>}
            <div className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-sm text-ink-2"><ShieldCheck className="size-4 text-primary" />{p.warrantyMonths ? `${p.warrantyMonths}-month warranty` : "No warranty recorded"}</div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Supplier" />
          <CardBody>
            {supplier ? (<div className="flex flex-col gap-1 text-sm">
              <p className="font-medium text-ink">{supplier.name}</p><p className="text-muted">{supplier.country}</p>
              <p className="mt-2 text-ink-2">{supplier.contactName}</p><p className="text-ink-2">{supplier.email}</p><p className="text-ink-2">{supplier.phone}</p>
              <p className="mt-2 flex items-center gap-2 text-ink-2"><Truck className="size-4 text-muted" />Lead time {supplier.leadTimeDays} days</p>
              <p className="mt-1 text-muted">Cost price <span className="num text-ink">{naira(p.cost)}</span></p></div>) : <p className="text-sm text-muted">No supplier set.</p>}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Stock history" description="Every receipt, sale and correction" />
          <ul className="max-h-[320px] divide-y divide-border overflow-y-auto">
            {history.slice(0, 40).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm sm:px-5">
                <div className="min-w-0"><p className="truncate text-ink">{t.reason}</p><p className="text-xs text-muted">{dateTime(t.at)} · {t.type}</p></div>
                <span className={cn("num shrink-0 font-semibold", t.qty > 0 ? "text-success-ink" : "text-ink-2")}>{t.qty > 0 ? "+" : ""}{t.qty}</span>
              </li>))}
          </ul>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader title="Orders including this product" description={`${orders.length} orders`} />
        {orders.length === 0 ? <EmptyState icon={<Truck />} title="No orders yet" description="Orders containing this product will appear here." /> : (
          <Table className="mt-3">
            <THead><tr><Th>Order</Th><Th>Customer</Th><Th align="right">Qty</Th><Th align="right">Line total</Th><Th>Status</Th><Th>Date</Th></tr></THead>
            <tbody>{orders.slice(0, 10).map((o) => (
              <TRow key={o.id} onClick={() => router.push(`/customers/${o.customerId}`)}>
                <Td><span className="font-mono text-xs">{o.number}</span></Td><Td label="Customer">{o.customer}</Td>
                <Td label="Qty" align="right">{o.qty}</Td><Td label="Line total" align="right">{naira(o.total)}</Td>
                <Td label="Status"><StatusBadge status={o.status} /></Td><Td label="Date" className="text-muted">{date(o.createdAt)}</Td>
              </TRow>))}</tbody>
          </Table>)}
      </Card>

      <ProductDrawer open={editing} onClose={() => setEditing(false)} id={p.id} suppliers={suppliers}
        initial={{ name: p.name, sku: p.sku, category: p.category, brand: p.brand, model: p.model, summary: p.summary, description: p.description, price: p.price, cost: p.cost, minStock: p.minStock, supplierId: p.supplierId, warrantyMonths: p.warrantyMonths, status: p.status, specs: p.specs }} />
      <StockModal open={stocking} onClose={() => setStocking(false)} productId={p.id} name={p.name} stock={p.stock} />
      <Modal open={confirming} onClose={() => setConfirming(false)} title="Delete this product?" description={`${p.name} will be removed from the catalogue. This can't be undone.`}
        footer={<><Button onClick={() => setConfirming(false)}>Cancel</Button><Button variant="danger" loading={pending} onClick={del}>Delete product</Button></>}>
        {delError ? <Callout tone="warning" title="Can't delete this product">{delError}</Callout> : <p className="text-sm text-ink-2">Products that appear on orders or quotations can't be deleted; mark them discontinued instead.</p>}
      </Modal>
    </>
  );
}
