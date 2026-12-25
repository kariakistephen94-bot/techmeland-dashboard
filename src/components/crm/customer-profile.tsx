"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Mail, Phone, MapPin, Building2, UserRound, Briefcase } from "lucide-react";
import { Button, Card, CardHeader, CardBody, StatusBadge, Table, THead, Th, TRow, Td, Tabs, Stat, Avatar, EmptyState, Badge } from "@/components/ui";
import { WhatsAppIcon } from "@/components/brand/channel-icons";
import { ContactDrawer } from "./contact-form";
import { Timeline } from "./timeline";
import { NoteComposer } from "./note-composer";
import { TaskList } from "./task-list";
import { saveCustomer } from "@/modules/crm/actions";
import type { getCustomer } from "@/modules/crm/queries";
import { naira, nairaShort, date, relative } from "@/lib/format";

type Detail = NonNullable<ReturnType<typeof getCustomer>>;
type Tab = "timeline" | "orders" | "equipment" | "pipeline";

export function CustomerProfile({ detail, team, who, now, today }: { detail: Detail; team: { id: string; name: string }[]; who: Record<string, string>; now: number; today: string }) {
  const { customer: c, orders, timeline, tasks, opportunities, quotations, equipment, totals } = detail;
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("timeline");
  const [editing, setEditing] = useState(false);
  const waLink = `https://wa.me/${c.phone.replace(/\D/g, "")}`;

  return (
    <>
      <Link href="/customers" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Customers</Link>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <Avatar name={c.name} size={52} />
          <div className="min-w-0"><h1 className="truncate text-xl font-semibold text-ink sm:text-2xl">{c.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted"><StatusBadge status={c.status} /><span>{c.type}</span><span>·</span><span>Customer since {date(c.createdAt)}</span></div></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={waLink} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-border bg-surface px-3.5 text-sm font-medium shadow-xs hover:bg-subtle sm:h-8 sm:px-3"><WhatsAppIcon brand className="size-4" />WhatsApp</a>
          <a href={`mailto:${c.email}`} className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-border bg-surface px-3.5 text-sm font-medium shadow-xs hover:bg-subtle sm:h-8 sm:px-3"><Mail className="size-4" />Email</a>
          <Button onClick={() => setEditing(true)}><Pencil />Edit</Button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Lifetime purchases" value={nairaShort(totals.purchases)} note={`${totals.orders} orders`} />
        <Stat label="Outstanding" value={nairaShort(totals.outstanding)} note={totals.outstanding > 0 ? "Unpaid invoice balance" : "Nothing owed"} />
        <Stat label="Open opportunities" value={String(opportunities.filter((o) => !["won", "lost"].includes(o.stage)).length)} note={nairaShort(opportunities.filter((o) => !["won", "lost"].includes(o.stage)).reduce((s, o) => s + o.value, 0)) + " potential"} />
        <Stat label="Last interaction" value={timeline[0] ? relative(timeline[0].at, now) : "—"} note={timeline[0]?.title} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 order-2 lg:order-1">
          <Tabs value={tab} onSelect={setTab} tabs={[{ value: "timeline", label: "Timeline", count: timeline.length }, { value: "orders", label: "Orders", count: orders.length }, { value: "equipment", label: "Equipment", count: equipment.length }, { value: "pipeline", label: "Opportunities", count: opportunities.length + quotations.length }]} />
          <div className="mt-4">
            {tab === "timeline" && (<div className="flex flex-col gap-5"><NoteComposer entityType="customer" entityId={c.id} /><Timeline items={timeline.slice(0, 60)} who={who} /></div>)}
            {tab === "orders" && (orders.length === 0 ? <Card><EmptyState icon={<Briefcase />} title="No orders yet" description="Orders placed by this customer will appear here." /></Card> : (
              <Card><Table><THead><tr><Th>Order</Th><Th>Items</Th><Th align="right">Total</Th><Th>Order status</Th><Th>Payment</Th><Th>Date</Th></tr></THead>
                <tbody>{orders.map((o) => (<TRow key={o.id}><Td><span className="font-mono text-xs">{o.number}</span></Td>
                  <Td label="Items" className="max-w-[260px] truncate text-ink-2">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</Td>
                  <Td label="Total" align="right" className="font-medium">{naira(o.total)}</Td><Td label="Status"><StatusBadge status={o.status} /></Td>
                  <Td label="Payment"><StatusBadge status={o.invoice.status} /></Td><Td label="Date" className="text-muted">{date(o.createdAt)}</Td></TRow>))}</tbody></Table></Card>))}
            {tab === "equipment" && (equipment.length === 0 ? <Card><EmptyState icon={<Briefcase />} title="No equipment purchased yet" /></Card> : (
              <Card><ul className="divide-y divide-border">{equipment.map((e) => (<li key={e.name} className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5"><div className="min-w-0"><p className="truncate font-medium text-ink">{e.name}</p><p className="text-xs text-muted">Last bought {date(e.last)}</p></div><Badge tone="neutral">{e.qty} units</Badge></li>))}</ul></Card>))}
            {tab === "pipeline" && (
              <div className="flex flex-col gap-4">
                {opportunities.length === 0 && quotations.length === 0 && <Card><EmptyState icon={<Briefcase />} title="No open deals" description="Opportunities and quotations for this customer appear here." action={<Link href="/sales" className="text-sm font-medium text-primary-ink hover:underline">Open pipeline →</Link>} /></Card>}
                {opportunities.map((o) => (<Card key={o.id}><CardBody className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="truncate font-medium text-ink">{o.title}</p><p className="text-xs text-muted">Expected close {date(o.expectedClose)}</p></div><div className="flex shrink-0 flex-col items-end gap-1"><span className="num font-semibold">{nairaShort(o.value)}</span><StatusBadge status={o.stage} /></div></CardBody></Card>))}
                {quotations.map((q) => (<Card key={q.id}><CardBody className="flex items-center justify-between gap-3"><div><p className="font-mono text-sm font-medium text-ink">{q.number}</p><p className="text-xs text-muted">Valid until {date(q.validUntil)}</p></div><div className="flex flex-col items-end gap-1"><span className="num font-semibold">{nairaShort(q.total)}</span><StatusBadge status={q.status} /></div></CardBody></Card>))}
              </div>)}
          </div>
        </div>

        <aside className="order-1 flex flex-col gap-4 lg:order-2">
          <Card><CardHeader title="Contact" /><CardBody className="flex flex-col gap-3 text-sm">
            <p className="flex items-start gap-2.5"><UserRound className="mt-0.5 size-4 shrink-0 text-muted" /><span><span className="font-medium text-ink">{c.contactName}</span><br /><span className="text-muted">{c.contactRole}</span></span></p>
            <p className="flex items-center gap-2.5"><Mail className="size-4 shrink-0 text-muted" /><a href={`mailto:${c.email}`} className="truncate text-ink hover:underline">{c.email}</a></p>
            <p className="flex items-center gap-2.5"><Phone className="size-4 shrink-0 text-muted" /><a href={`tel:${c.phone}`} className="text-ink hover:underline">{c.phone}</a></p>
            <p className="flex items-center gap-2.5"><MapPin className="size-4 shrink-0 text-muted" /><span className="text-ink-2">{c.city}, {c.state}, {c.country}</span></p>
            <p className="flex items-center gap-2.5"><Building2 className="size-4 shrink-0 text-muted" /><span className="text-ink-2">Account owner: <span className="text-ink">{c.ownerName}</span></span></p>
          </CardBody></Card>
          <Card><CardHeader title="Follow-ups" /><CardBody><TaskList tasks={tasks} entityType="customer" entityId={c.id} today={today} /></CardBody></Card>
        </aside>
      </div>

      <ContactDrawer open={editing} onClose={() => setEditing(false)} kind="customer" id={c.id} team={team} onSaved={() => router.refresh()}
        initial={{ name: c.name, type: c.type, contactName: c.contactName, contactRole: c.contactRole, email: c.email, phone: c.phone, city: c.city, state: c.state, country: c.country, ownerId: c.ownerId }}
        save={(v, id) => saveCustomer({ name: v.name, type: v.type, contactName: v.contactName, contactRole: v.contactRole, email: v.email, phone: v.phone, city: v.city, state: v.state, country: v.country, ownerId: v.ownerId }, id)} />
    </>
  );
}
