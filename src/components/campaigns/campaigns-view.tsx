"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Megaphone } from "lucide-react";
import { Button, Card, CardHeader, Badge, Callout, EmptyState, Modal, Field, Input, Select, Textarea, useToast } from "@/components/ui";
import { createCampaign, previewAudience } from "@/modules/campaigns/actions";
import type { CampaignRow } from "@/modules/campaigns/queries";
import { relative } from "@/lib/format";
import type { LinkedNumber } from "@/server/gateway";
import { numberName } from "@/lib/whatsapp";

const TONE = { draft: "neutral", sending: "success", paused: "warning", completed: "success", cancelled: "danger" } as const;

export function CampaignsView({ rows, numbers, emails, now }: { rows: CampaignRow[]; numbers: LinkedNumber[]; emails: string[]; now: number }) {
  const [creating, setCreating] = useState(false);
  const real = rows.filter((r) => !r.demo), demo = rows.filter((r) => r.demo);
  return (
    <>
      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader title="Your campaigns" description="Real sends. Every number comes from confirmed message events." action={<Button variant="primary" onClick={() => setCreating(true)}><Plus />New campaign</Button>} />
          {real.length === 0 ? <EmptyState icon={<Megaphone />} title="No campaigns yet" description="Create one, review exactly who it reaches, then confirm to send." /> : (
            <ul className="divide-y divide-border">{real.map((c) => (
              <li key={c.id}><Link href={`/campaigns/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-subtle sm:px-5">
                <div className="min-w-0"><p className="truncate font-medium text-ink">{c.name}</p><p className="truncate text-sm text-muted">{c.channel === "whatsapp" ? "WhatsApp" : "Email"} · {c.segment}</p></div>
                <div className="flex shrink-0 flex-col items-end gap-1"><Badge tone={TONE[c.state ?? "draft"]} dot>{c.state}</Badge><span className="num text-xs text-muted">{c.live?.sent ?? 0}/{c.live?.recipients ?? 0} sent · {relative(c.startedAt, now)}</span></div>
              </Link></li>))}</ul>)}
        </Card>
        {demo.length > 0 && (
          <Card>
            <CardHeader title="Sample campaigns" description="Fictional demo data so the screens aren't empty. Not real sends." action={<Badge tone="plum">Demo</Badge>} />
            <ul className="divide-y divide-border">{demo.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"><div className="min-w-0"><p className="truncate font-medium text-ink">{c.name}</p><p className="truncate text-sm text-muted">{c.channel} · {c.segment}</p></div><span className="num shrink-0 text-xs text-muted">{c.sent} sent · {c.replies} replies</span></li>))}</ul>
          </Card>)}
      </div>
      <Create numbers={numbers} emails={emails} open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

const LEAD_STATUSES = ["new", "contacted", "qualified", "nurturing"], CUSTOMER_STATUSES = ["active", "prospect", "inactive"];

function Create({ numbers, emails, open, onClose }: { numbers: LinkedNumber[]; emails: string[]; open: boolean; onClose: () => void }) {
  const router = useRouter(); const toast = useToast();
  const [f, setF] = useState({ name: "", channel: "whatsapp" as "whatsapp" | "email", subject: "", body: "Hello {{name}}, this is Techmeland. [your message]. Reply STOP to opt out.", kind: "leads" as "leads" | "customers", status: "", country: "", from: numbers.length === 1 ? numbers[0].number! : "", email: emails.length === 1 ? emails[0] : "" });
  const [errors, setErrors] = useState<Record<string, string>>({}); const [pv, setPv] = useState<Awaited<ReturnType<typeof previewAudience>> | null>(null);
  const [pending, start] = useTransition();
  const audience = { kind: f.kind, statuses: f.status ? [f.status] : [], country: f.country, from: f.channel === "whatsapp" ? f.from : f.email };
  const set = (k: keyof typeof f, v: string) => { setF((p) => ({ ...p, [k]: v })); setPv(null); };
  const preview = () => start(async () => setPv(await previewAudience(f.channel, audience, f.body)));
  const save = () => start(async () => {
    const r = await createCampaign({ name: f.name, channel: f.channel, subject: f.subject, body: f.body, audience });
    if (!r.ok) { setErrors(r.fields ?? {}); toast({ tone: "danger", title: r.error }); return; }
    onClose(); router.push(`/campaigns/${r.data!.id}`);
  });
  const d = pv && pv.ok ? pv.data : null;
  return (
    <Modal open={open} onClose={onClose} title="New campaign" description="Nothing is sent yet. You'll review the audience and confirm on the next screen."
      footer={<><Button onClick={onClose}>Cancel</Button><Button onClick={preview} loading={pending}>Preview audience</Button><Button variant="primary" onClick={save} loading={pending}>Save draft</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="Name" error={errors.name}>{(i, dd) => <Input id={i} aria-describedby={dd} value={f.name} onChange={(e) => set("name", e.target.value)} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Channel">{(i) => <Select id={i} value={f.channel} onChange={(e) => set("channel", e.target.value)}><option value="whatsapp">WhatsApp</option><option value="email">Email</option></Select>}</Field>
          <Field label="Audience">{(i) => <Select id={i} value={f.kind} onChange={(e) => { set("kind", e.target.value); set("status", ""); }}><option value="leads">Leads</option><option value="customers">Customers</option></Select>}</Field>
          <Field label="Status">{(i) => <Select id={i} value={f.status} onChange={(e) => set("status", e.target.value)}><option value="">Any</option>{(f.kind === "leads" ? LEAD_STATUSES : CUSTOMER_STATUSES).map((s) => <option key={s} value={s}>{s}</option>)}</Select>}</Field>
          <Field label="Country">{(i) => <Select id={i} value={f.country} onChange={(e) => set("country", e.target.value)}><option value="">Any</option><option>Nigeria</option><option>Ghana</option><option>Kenya</option></Select>}</Field>
        </div>
        {f.channel === "whatsapp" && <Field label="Send from" error={errors.from} hint={numbers.length ? "Every message in this campaign goes out from this number." : "Link a number on the WhatsApp page first."}>{(i, dd) => <Select id={i} aria-describedby={dd} aria-invalid={!!errors.from} value={f.from} onChange={(e) => set("from", e.target.value)}><option value="" disabled>Choose a number</option>{numbers.map((n) => <option key={n.id} value={n.number}>{numberName(n)}</option>)}</Select>}</Field>}
        {f.channel === "email" && <Field label="Send from" error={errors.from} hint={emails.length ? "Every message in this campaign goes out from this address." : "Connect an account on the Email page first."}>{(i, dd) => <Select id={i} aria-describedby={dd} aria-invalid={!!errors.from} value={f.email} onChange={(e) => set("email", e.target.value)}><option value="" disabled>Choose an email account</option>{emails.map((a) => <option key={a} value={a}>{a}</option>)}</Select>}</Field>}
        {f.channel === "email" && <Field label="Subject" error={errors.subject}>{(i, dd) => <Input id={i} aria-describedby={dd} value={f.subject} onChange={(e) => set("subject", e.target.value)} />}</Field>}
        <Field label="Message" error={errors.body} hint="{{name}} = first name, {{company}} = organisation. Must mention STOP.">{(i, dd) => <Textarea id={i} aria-describedby={dd} rows={5} value={f.body} onChange={(e) => set("body", e.target.value)} />}</Field>
        {d && <Callout tone="info" title={`${d.eligible} of ${d.total} can be messaged`}>{d.noAddress} lack a usable {f.channel === "email" ? "email" : "phone"}, {d.optedOut} opted out, {d.duplicates} duplicates.{d.sample && <p className="mt-2 whitespace-pre-wrap text-ink">Preview for {d.sample.to}: {d.sample.text}</p>}</Callout>}
      </div>
    </Modal>
  );
}
