"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, Receipt, Download } from "lucide-react";
import { Button, Card, Input, Select, StatusBadge, Table, THead, Th, TRow, Td, Pagination, EmptyState, Drawer, Modal, Field, Callout, Stat, useToast } from "@/components/ui";
import { useList, downloadCsv } from "@/lib/use-list";
import { setOrderStatus, recordPayment } from "@/modules/sales/actions";
import type { OrderRow } from "@/modules/sales/queries";
import { naira, nairaShort, date } from "@/lib/format";

export function OrdersPanel({ orders, mode }: { orders: OrderRow[]; mode: "orders" | "invoices" }) {
  const router = useRouter(); const toast = useToast();
  const [openId, setOpenId] = useState<string | null>(null);
  const [paying, setPaying] = useState<OrderRow | null>(null);
  const [amount, setAmount] = useState(""); const [payErr, setPayErr] = useState<string>();
  const [status, setStatus] = useState("");
  const [pending, start] = useTransition();
  const inv = mode === "invoices";
  const rows = inv ? orders.filter((o) => o.invoice.status !== "void") : orders;

  const list = useList(rows, {
    search: (o) => `${o.number} ${o.invoice.number} ${o.customer}`,
    sorters: { date: (a, b) => a.createdAt.localeCompare(b.createdAt), total: (a, b) => a.total - b.total, due: (a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate) },
    initialSort: { key: "date", dir: "desc" }, pageSize: 12,
  });
  const open = orders.find((o) => o.id === openId);
  const owed = (o: OrderRow) => (o.invoice.status === "void" ? 0 : o.total - o.invoice.amountPaid);
  const sumOwed = rows.reduce((s, o) => s + owed(o), 0);
  const overdue = rows.filter((o) => o.invoice.status === "overdue");

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) => start(async () => {
    const r = await fn();
    if (!r.ok) { toast({ tone: "danger", title: "Couldn't update", description: r.error }); return; }
    toast({ tone: "success", title: ok }); router.refresh();
  });
  const pay = () => start(async () => {
    const r = await recordPayment(paying!.id, Number(amount));
    if (!r.ok) { setPayErr(r.error); return; }
    toast({ tone: "success", title: "Payment recorded", description: `${naira(Number(amount))} on ${paying!.invoice.number}` }); setPaying(null); setAmount(""); setPayErr(undefined); router.refresh();
  });

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {inv ? (<>
          <Stat label="Invoices" value={String(rows.length)} />
          <Stat label="Outstanding" value={nairaShort(sumOwed)} note="Still to collect" />
          <Stat label="Overdue" value={String(overdue.length)} note={nairaShort(overdue.reduce((s, o) => s + owed(o), 0))} />
          <Stat label="Collected" value={nairaShort(rows.reduce((s, o) => s + o.invoice.amountPaid, 0))} />
        </>) : (<>
          <Stat label="Orders" value={String(orders.length)} />
          <Stat label="Processing" value={String(orders.filter((o) => o.status === "processing").length)} note="Being prepared" />
          <Stat label="Shipped" value={String(orders.filter((o) => o.status === "shipped").length)} note="On the way" />
          <Stat label="Order value" value={nairaShort(orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0))} note="Excludes cancelled" />
        </>)}
      </div>
      <Card className="mt-5">
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:items-center sm:p-4">
          <div className="min-w-0 flex-1 sm:max-w-sm"><Input leading={<Search />} placeholder={inv ? "Search invoice or customer…" : "Search order or customer…"} aria-label="Search" value={list.query} onChange={(e) => list.setQuery(e.target.value)} /></div>
          <Select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); list.setFilter("s", e.target.value ? (o) => (inv ? o.invoice.status : o.status) === e.target.value : null); }} className="sm:w-44">
            <option value="">All statuses</option>
            {(inv ? ["paid", "partial", "pending", "overdue"] : ["processing", "shipped", "delivered", "cancelled"]).map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</Select>
          <Button className="hidden sm:ml-auto sm:inline-flex" onClick={() => downloadCsv(inv ? "techmeland-invoices.csv" : "techmeland-orders.csv", ["Number", "Customer", "Date", "Total", "Status", "Paid"], list.filtered.map((o) => [inv ? o.invoice.number : o.number, o.customer, o.createdAt.slice(0, 10), o.total, inv ? o.invoice.status : o.status, o.invoice.amountPaid]))}><Download />Export</Button>
        </div>
        {list.total === 0 ? <EmptyState icon={inv ? <Receipt /> : <ShoppingCart />} title="Nothing matches" description="Try a different search or status." /> : (
          <Table>
            <THead><tr><Th>{inv ? "Invoice" : "Order"}</Th><Th>Customer</Th><Th sort={list.sortFor("date")} onSort={() => list.toggleSort("date")}>Date</Th>
              {inv && <Th sort={list.sortFor("due")} onSort={() => list.toggleSort("due")}>Due</Th>}
              <Th align="right" sort={list.sortFor("total")} onSort={() => list.toggleSort("total")}>Total</Th>{inv && <Th align="right">Balance</Th>}<Th>Status</Th>{!inv && <Th>Payment</Th>}</tr></THead>
            <tbody>{list.pageRows.map((o) => (
              <TRow key={o.id} onClick={() => setOpenId(o.id)}>
                <Td><span className="font-mono text-xs">{inv ? o.invoice.number : o.number}</span></Td>
                <Td label="Customer" className="max-w-[220px] truncate">{o.customer}</Td>
                <Td label="Date" className="text-muted">{date(o.createdAt)}</Td>
                {inv && <Td label="Due" className="text-muted">{date(o.invoice.dueDate)}</Td>}
                <Td label="Total" align="right" className="font-medium">{naira(o.total)}</Td>
                {inv && <Td label="Balance" align="right">{owed(o) ? naira(owed(o)) : "—"}</Td>}
                <Td label="Status"><StatusBadge status={inv ? o.invoice.status : o.status} /></Td>
                {!inv && <Td label="Payment"><StatusBadge status={o.invoice.status} /></Td>}
              </TRow>))}</tbody>
          </Table>)}
        <Pagination page={list.page} pages={list.pages} total={list.total} pageSize={list.pageSize} onPage={list.setPage} noun={inv ? "invoices" : "orders"} />
      </Card>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open ? `${open.number} · ${open.customer}` : ""} description={open ? `Placed ${date(open.createdAt)} · ${open.ownerName}` : undefined}
        footer={open && (<>
          {open.status === "processing" && <><Button loading={pending} onClick={() => act(() => setOrderStatus(open.id, "cancelled"), "Order cancelled, stock returned")}>Cancel order</Button><Button variant="primary" loading={pending} onClick={() => act(() => setOrderStatus(open.id, "shipped"), "Marked as shipped")}>Mark shipped</Button></>}
          {open.status === "shipped" && <Button variant="primary" loading={pending} onClick={() => act(() => setOrderStatus(open.id, "delivered"), "Marked as delivered")}>Mark delivered</Button>}
          {open.invoice.status !== "void" && owed(open) > 0 && <Button onClick={() => { setPaying(open); setAmount(String(owed(open))); }}>Record payment</Button>}
        </>)}>
        {open && (<div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2"><StatusBadge status={open.status} /><StatusBadge status={open.invoice.status} /><span className="font-mono text-xs text-muted">{open.invoice.number} · due {date(open.invoice.dueDate)}</span></div>
          <ul className="divide-y divide-border rounded-md border border-border">{open.items.map((i) => (
            <li key={i.productId} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"><div className="min-w-0"><p className="truncate font-medium text-ink">{i.name}</p><p className="num text-xs text-muted">{i.qty} × {naira(i.unitPrice)}</p></div><span className="num font-medium">{naira(i.qty * i.unitPrice)}</span></li>))}</ul>
          <dl className="flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="num">{naira(open.subtotal)}</dd></div>
            {open.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd className="num">−{naira(open.discount)}</dd></div>}
            <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Total</dt><dd className="num">{naira(open.total)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Paid</dt><dd className="num">{naira(open.invoice.amountPaid)}</dd></div>
            {owed(open) > 0 && <div className="flex justify-between"><dt className="text-muted">Balance due</dt><dd className="num font-semibold text-danger-ink">{naira(owed(open))}</dd></div>}
          </dl>
          {open.status === "cancelled" && <Callout tone="info" title="Cancelled">Stock was returned and the invoice voided.{open.invoice.amountPaid > 0 && ` ${naira(open.invoice.amountPaid)} had already been paid and may need refunding.`}</Callout>}
        </div>)}
      </Drawer>

      <Modal open={!!paying} onClose={() => { setPaying(null); setPayErr(undefined); }} title="Record payment" description={paying ? `${paying.invoice.number} · ${naira(owed(paying))} outstanding` : undefined}
        footer={<><Button onClick={() => setPaying(null)}>Cancel</Button><Button variant="primary" loading={pending} onClick={pay}>Record payment</Button></>}>
        <Field label="Amount received (₦)" error={payErr} hint="Enter less than the balance for a part payment.">{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!payErr} type="number" inputMode="numeric" value={amount} onChange={(e) => { setAmount(e.target.value); setPayErr(undefined); }} data-autofocus />}</Field>
      </Modal>
    </>
  );
}
