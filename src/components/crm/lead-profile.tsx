"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Mail, Phone, MapPin, Globe, UserRound, UserCheck, BadgeCheck } from "lucide-react";
import { Button, Card, CardHeader, CardBody, StatusBadge, Avatar, Stat, Callout, Badge, useToast } from "@/components/ui";
import { WhatsAppIcon } from "@/components/brand/channel-icons";
import { ContactDrawer } from "./contact-form";
import { leadToInput, ScoreBar } from "./lead-list";
import { Timeline } from "./timeline";
import { NoteComposer } from "./note-composer";
import { TaskList } from "./task-list";
import { saveLead, convertLeads } from "@/modules/crm/actions";
import type { getLead } from "@/modules/crm/queries";
import { date, relative, nairaShort } from "@/lib/format";

type Detail = NonNullable<ReturnType<typeof getLead>>;

export function LeadProfile({ detail, team, who, now, today }: { detail: Detail; team: { id: string; name: string }[]; who: Record<string, string>; now: number; today: string }) {
  const { lead: l, timeline, tasks, opportunities } = detail;
  const router = useRouter(); const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const converted = l.status === "converted";
  const convert = () => start(async () => {
    const r = await convertLeads([l.id]);
    if (!r.ok) { toast({ tone: "danger", title: "Couldn't convert", description: r.error }); return; }
    if (r.data?.customerIds[0]) { toast({ tone: "success", title: r.data.linked ? "Linked to existing customer" : "Converted to customer", description: l.company }); router.push(`/customers/${r.data.customerIds[0]}`); }
  });

  return (
    <>
      <Link href="/leads" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Leads</Link>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <Avatar name={l.company} size={52} />
          <div className="min-w-0"><h1 className="truncate text-xl font-semibold text-ink sm:text-2xl">{l.company}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted"><StatusBadge status={l.status} />{l.type && <><span>{l.type}</span><span>·</span></>}<span>From {l.source}</span></div></div>
        </div>
        <div className="flex flex-wrap gap-2">
          {l.phone && <a href={`https://wa.me/${l.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-border bg-surface px-3.5 text-sm font-medium shadow-xs hover:bg-subtle sm:h-8 sm:px-3"><WhatsAppIcon brand className="size-4" />WhatsApp</a>}
          {l.email && <a href={`mailto:${l.email}`} className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-border bg-surface px-3.5 text-sm font-medium shadow-xs hover:bg-subtle sm:h-8 sm:px-3"><Mail className="size-4" />Email</a>}
          <Button onClick={() => setEditing(true)}><Pencil />Edit</Button>
          {!converted && <Button variant="primary" loading={pending} onClick={convert}><UserCheck />Convert to customer</Button>}
        </div>
      </div>

      {converted && l.convertedCustomerId && <div className="mt-4"><Callout tone="success" title="This lead is now a customer" action={<Link href={`/customers/${l.convertedCustomerId}`} className="text-sm font-medium text-primary-ink hover:underline">Open customer →</Link>}>Their history carried over.</Callout></div>}

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Lead score" value={String(l.score)} note="Out of 100" />
        <Stat label="Interested in" value={l.productInterest.replace(" Equipment", "") || "Not specified"} />
        <Stat label="Added" value={date(l.createdAt)} />
        <Stat label="Last contact" value={l.lastContactAt ? relative(l.lastContactAt, now) : "Never"} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="order-2 flex min-w-0 flex-col gap-5 lg:order-1">
          <NoteComposer entityType="lead" entityId={l.id} />
          <Timeline items={timeline.slice(0, 40)} who={who} />
        </div>
        <aside className="order-1 flex flex-col gap-4 lg:order-2">
          <Card><CardHeader title="Contact" /><CardBody className="flex flex-col gap-3 text-sm">
            <p className="flex items-start gap-2.5"><UserRound className="mt-0.5 size-4 shrink-0 text-muted" /><span><span className="font-medium text-ink">{l.contactName || "No contact person yet"}</span><br /><span className="text-muted">{l.contactRole}</span></span></p>
            {l.email ? <p className="flex items-center gap-2.5"><Mail className="size-4 shrink-0 text-muted" /><a href={`mailto:${l.email}`} className="truncate hover:underline">{l.email}</a></p> : <p className="flex items-center gap-2.5 text-muted"><Mail className="size-4" />No email yet</p>}
            {l.phone ? <p className="flex items-center gap-2.5"><Phone className="size-4 shrink-0 text-muted" /><a href={`tel:${l.phone}`} className="hover:underline">{l.phone}</a></p> : <p className="flex items-center gap-2.5 text-muted"><Phone className="size-4" />No phone yet</p>}
            {l.website && <p className="flex items-center gap-2.5"><Globe className="size-4 shrink-0 text-muted" /><span className="truncate text-ink-2">{l.website.replace(/^https?:\/\//, "")}</span></p>}
            <p className="flex items-center gap-2.5"><MapPin className="size-4 shrink-0 text-muted" /><span className="text-ink-2">{[l.city, l.state, l.country].filter(Boolean).join(", ")}</span></p>
            <div className="flex items-center justify-between border-t border-border pt-3"><span className="text-muted">Score</span><ScoreBar score={l.score} /></div>
            <div className="flex items-center justify-between"><span className="text-muted">Contact details</span>{l.verified ? <Badge tone="success"><BadgeCheck className="size-3" />Verified</Badge> : <Badge tone="neutral">Unverified</Badge>}</div>
            <div className="flex items-center justify-between"><span className="text-muted">Owner</span><span className="text-ink">{l.ownerName}</span></div>
          </CardBody></Card>
          {opportunities.length > 0 && <Card><CardHeader title="Opportunities" /><CardBody className="flex flex-col gap-2">{opportunities.map((o) => <div key={o.id} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{o.title}</span><span className="num shrink-0 font-semibold">{nairaShort(o.value)}</span></div>)}</CardBody></Card>}
          <Card><CardHeader title="Follow-ups" /><CardBody><TaskList tasks={tasks} entityType="lead" entityId={l.id} today={today} /></CardBody></Card>
        </aside>
      </div>

      <ContactDrawer open={editing} onClose={() => setEditing(false)} kind="lead" id={l.id} team={team} onSaved={() => router.refresh()}
        initial={{ name: l.company, type: l.type, contactName: l.contactName, contactRole: l.contactRole, email: l.email, phone: l.phone, city: l.city, state: l.state, country: l.country, ownerId: l.ownerId, website: l.website, source: l.source, productInterest: l.productInterest }}
        save={(v, id) => saveLead(leadToInput(v), id)} />
    </>
  );
}
