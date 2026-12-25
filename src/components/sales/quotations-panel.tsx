"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, FileText, Send, CheckCircle2, XCircle } from "lucide-react";
import { Button, Card, StatusBadge, Table, THead, Th, TRow, Td, EmptyState, Drawer, Field, Input, Select, Textarea, Callout, Stat, useToast } from "@/components/ui";
import { createQuotation, setQuotationStatus, acceptQuotation } from "@/modules/sales/actions";
import type { QuotationRow } from "@/modules/sales/queries";
import { naira, nairaShort, date } from "@/lib/format";

type Opt = { id: string; name: string; sku: string; price: number; stock: number };
type Line = { productId: string; qty: number };

export function QuotationsPanel({ quotes, customers, products }: { quotes: QuotationRow[]; customers: { id: string; name: string }[]; products: Opt[] }) {
  const router = useRouter(); const toast = useToast();
  const [building, setBuilding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [customerId, setCustomerId] = useState(""); const [lines, setLines] = useState<Line[]>([{ productId: "", qty: 1 }]);
  const [discount, setDiscount] = useState("0"); const [validDays, setValidDays] = useState("14"); const [notes, setNotes] = useState(""); const [error, setError] = useState<string>();
  const open = quotes.find((q) => q.id === openId);
  const subtotal = lines.reduce((s, l) => s + (products.find((p) => p.id === l.productId)?.price ?? 0) * (l.qty || 0), 0);
  const total = Math.round(subtotal * (1 - (Number(discount) || 0) / 100));
  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const reset = () => { setCustomerId(""); setLines([{ productId: "", qty: 1 }]); setDiscount("0"); setNotes(""); setError(undefined); };
  const save = () => start(async () => {
    const r = await createQuotation({ customerId, lines: lines.filter((l) => l.productId), discountPct: Number(discount) || 0, validDays: Number(validDays) || 14, notes });
    if (!r.ok) { setError(r.error); return; }
    toast({ tone: "success", title: "Draft quotation created" }); reset(); setBuilding(false); router.refresh();
  });
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) => start(async () => {
    const r = await fn();
    if (!r.ok) { toast({ tone: "danger", title: "Couldn't update quotation", description: r.error }); return; }
    toast({ tone: "success", title: ok }); setOpenId(null); router.refresh();
  });

  const pipeline = quotes.filter((q) => q.status === "sent").reduce((s, q) => s + q.total, 0);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Quotations" value={String(quotes.length)} />
        <Stat label="Drafts" value={String(quotes.filter((q) => q.status === "draft").length)} />
        <Stat label="Awaiting reply" value={nairaShort(pipeline)} note={`${quotes.filter((q) => q.status === "sent").length} sent`} />
        <Stat label="Accepted" value={String(quotes.filter((q) => q.status === "accepted").length)} />
      </div>
      <Card className="mt-5">
        <div className="flex items-center justify-between gap-3 border-b border-border p-3 sm:p-4"><p className="text-sm text-muted">Every sale at Techmeland starts with a quotation.</p><Button variant="primary" onClick={() => setBuilding(true)}><Plus />New quotation</Button></div>
        {quotes.length === 0 ? <EmptyState icon={<FileText />} title="No quotations yet" description="Create the first one to start a sale." /> : (
          <Table><THead><tr><Th>Quotation</Th><Th>Customer</Th><Th>Created</Th><Th>Valid until</Th><Th align="right">Total</Th><Th>Status</Th></tr></THead>
            <tbody>{quotes.map((q) => (<TRow key={q.id} onClick={() => setOpenId(q.id)}>
              <Td><span className="font-mono text-xs">{q.number}</span></Td><Td label="Customer" className="max-w-[220px] truncate">{q.customer}</Td>
              <Td label="Created" className="text-muted">{date(q.createdAt)}</Td><Td label="Valid until" className="text-muted">{date(q.validUntil)}</Td>
              <Td label="Total" align="right" className="font-medium">{naira(q.total)}</Td><Td label="Status"><StatusBadge status={q.status} /></Td></TRow>))}</tbody></Table>)}
      </Card>

      <Drawer open={building} onClose={() => setBuilding(false)} title="New quotation" description="Prices are taken from the catalogue today and saved on the quotation."
        footer={<><Button onClick={() => setBuilding(false)}>Cancel</Button><Button variant="primary" loading={pending} onClick={save}>Save draft</Button></>}>
        <div className="flex flex-col gap-4">
          <Field label="Customer" required>{(i) => <Select id={i} value={customerId} onChange={(e) => { setCustomerId(e.target.value); setError(undefined); }}><option value="" disabled>Select a customer</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
          <div>
            <p className="mb-2 text-sm font-medium text-ink">Items</p>
            <div className="flex flex-col gap-2">
              {lines.map((l, i) => {
                const p = products.find((x) => x.id === l.productId);
                return (<div key={i} className="rounded-md border border-border p-2.5">
                  <div className="flex gap-2">
                    <Select aria-label="Product" value={l.productId} onChange={(e) => setLine(i, { productId: e.target.value })}><option value="" disabled>Select product</option>{products.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select>
                    <Input aria-label="Quantity" type="number" inputMode="numeric" min={1} value={l.qty} onChange={(e) => setLine(i, { qty: Number(e.target.value) })} className="w-20 shrink-0" />
                    <Button size="icon" variant="ghost" aria-label="Remove item" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}><Trash2 /></Button>
                  </div>
                  {p && <p className="num mt-1.5 text-xs text-muted">{p.price > 0 ? `${naira(p.price)} each` : "Price not set"} · {p.stock} in stock · line {naira(p.price * (l.qty || 0))}</p>}
                </div>);
              })}
              <Button size="sm" className="self-start" onClick={() => setLines((ls) => [...ls, { productId: "", qty: 1 }])}><Plus />Add item</Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Discount (%)" hint="Up to 30%">{(i) => <Input id={i} type="number" inputMode="decimal" min={0} max={30} value={discount} onChange={(e) => setDiscount(e.target.value)} />}</Field>
            <Field label="Valid for (days)">{(i) => <Input id={i} type="number" inputMode="numeric" min={1} value={validDays} onChange={(e) => setValidDays(e.target.value)} />}</Field>
          </div>
          <Field label="Notes to customer">{(i) => <Textarea id={i} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery, installation or training terms" />}</Field>
          <dl className="rounded-md bg-subtle p-3 text-sm"><div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="num">{naira(subtotal)}</dd></div>
            <div className="mt-1 flex justify-between text-base font-semibold"><dt>Total</dt><dd className="num">{naira(total)}</dd></div></dl>
          {error && <Callout tone="danger" title="Can't save yet">{error}</Callout>}
        </div>
      </Drawer>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open?.number ?? ""} description={open ? `${open.customer} · valid until ${date(open.validUntil)}` : undefined}
        footer={open && open.status !== "accepted" && (<>
          {(open.status === "draft" || open.status === "sent") && <Button loading={pending} onClick={() => act(() => setQuotationStatus(open.id, "declined"), "Marked as declined")}><XCircle />Declined</Button>}
          {open.status === "draft" && <Button loading={pending} onClick={() => act(() => setQuotationStatus(open.id, "sent"), "Marked as sent")}><Send />Mark as sent</Button>}
          {(open.status === "sent" || open.status === "draft") && <Button variant="primary" loading={pending} onClick={() => act(() => acceptQuotation(open.id), "Accepted: order created and stock reserved")}><CheckCircle2 />Accept and create order</Button>}
        </>)}>
        {open && (<div className="flex flex-col gap-4">
          <StatusBadge status={open.status} />
          {open.status === "expired" && <Callout tone="info" title="Expired">Create a new quotation so the customer gets current prices.</Callout>}
          <ul className="divide-y divide-border rounded-md border border-border">{open.items.map((i) => (<li key={i.productId} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"><div className="min-w-0"><p className="truncate font-medium">{i.name}</p><p className="num text-xs text-muted">{i.qty} × {naira(i.unitPrice)}</p></div><span className="num font-medium">{naira(i.qty * i.unitPrice)}</span></li>))}</ul>
          <dl className="text-sm"><div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="num">{naira(open.subtotal)}</dd></div>
            {open.discountPct > 0 && <div className="flex justify-between"><dt className="text-muted">Discount ({open.discountPct}%)</dt><dd className="num">−{naira(open.subtotal - open.total)}</dd></div>}
            <div className="mt-1 flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Total</dt><dd className="num">{naira(open.total)}</dd></div></dl>
          {open.notes && <p className="rounded-md bg-subtle p-3 text-sm text-ink-2">{open.notes}</p>}
          <p className="text-xs text-muted">"Mark as sent" only records the status. Send the quotation to the customer yourself.</p>
        </div>)}
      </Drawer>
    </>
  );
}
