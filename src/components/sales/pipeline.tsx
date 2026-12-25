"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, MoveRight, CalendarClock } from "lucide-react";
import { Button, Card, Menu, Modal, Field, Input, Select, StatusBadge, useToast } from "@/components/ui";
import { moveOpportunity, saveOpportunity } from "@/modules/sales/actions";
import type { OppRow } from "@/modules/sales/queries";
import { STAGES, type Stage } from "@/server/types";
import { nairaShort, dateShort, relative } from "@/lib/format";
import { cn } from "@/lib/utils";

const STAGE_LABEL: Record<Stage, string> = { new: "New", contacted: "Contacted", qualified: "Qualified", proposal: "Proposal", negotiation: "Negotiation", won: "Won", lost: "Lost" };

export function Pipeline({ opps, customers, now }: { opps: OppRow[]; customers: { id: string; name: string }[]; now: number }) {
  const router = useRouter(); const toast = useToast();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const [adding, setAdding] = useState(false);
  const [, start] = useTransition();
  const [local, setLocal] = useState<Record<string, Stage>>({});
  const stageOf = (o: OppRow) => local[o.id] ?? o.stage;

  const move = (o: OppRow, stage: Stage) => {
    if (stageOf(o) === stage) return;
    setLocal((l) => ({ ...l, [o.id]: stage }));
    start(async () => {
      const r = await moveOpportunity(o.id, stage);
      if (!r.ok) { setLocal((l) => { const n = { ...l }; delete n[o.id]; return n; }); toast({ tone: "danger", title: "Couldn't move deal", description: r.error }); return; }
      toast({ tone: "success", title: `Moved to ${STAGE_LABEL[stage]}`, description: o.title }); router.refresh();
    });
  };

  const open = opps.filter((o) => !["won", "lost"].includes(stageOf(o)));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted"><span className="num font-semibold text-ink">{open.length}</span> open deals worth <span className="num font-semibold text-ink">{nairaShort(open.reduce((s, o) => s + o.value, 0))}</span></p>
        <Button variant="primary" onClick={() => setAdding(true)}><Plus />New opportunity</Button>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0" role="list" aria-label="Sales pipeline">
        {STAGES.map((stage) => {
          const col = opps.filter((o) => stageOf(o) === stage);
          return (
            <section key={stage} role="listitem" aria-label={STAGE_LABEL[stage]}
              onDragOver={(e) => { e.preventDefault(); setOver(stage); }} onDragLeave={() => setOver((s) => (s === stage ? null : s))}
              onDrop={() => { const o = opps.find((x) => x.id === dragId); if (o) move(o, stage); setDragId(null); setOver(null); }}
              className={cn("flex w-[272px] shrink-0 snap-start flex-col rounded-lg border bg-subtle/60 transition-colors sm:w-[256px]", over === stage ? "border-primary bg-primary-soft/50" : "border-border")}>
              <header className="flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2"><StatusBadge status={stage} /><span className="num text-xs text-muted">{col.length}</span></div>
                <span className="num text-xs font-medium text-ink-2">{nairaShort(col.reduce((s, o) => s + o.value, 0))}</span>
              </header>
              <ul className="flex min-h-[120px] flex-col gap-2 px-2 pb-2">
                {col.length === 0 && <li className="rounded-md border border-dashed border-border px-3 py-6 text-center text-xs text-muted">Drop deals here</li>}
                {col.map((o) => (
                  <li key={o.id} draggable onDragStart={() => setDragId(o.id)} onDragEnd={() => { setDragId(null); setOver(null); }}
                    className={cn("cursor-grab rounded-md border border-border bg-surface p-3 shadow-xs active:cursor-grabbing", dragId === o.id && "opacity-50")}>
                    <div className="flex items-start justify-between gap-2">
                      <Link href={o.href} className="min-w-0 text-sm font-medium leading-snug text-ink hover:underline">{o.title}</Link>
                      <Menu label={`Move ${o.title}`} align="end" trigger={(p) => <button type="button" {...p} className="-mr-1 -mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-sm text-muted hover:bg-subtle hover:text-ink sm:size-7" aria-label={`Move ${o.title} to another stage`}><MoveRight className="size-4" /></button>}
                        items={STAGES.filter((s) => s !== stageOf(o)).map((s) => ({ label: `Move to ${STAGE_LABEL[s]}`, onSelect: () => move(o, s) }))} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted">{o.company}</p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="num text-sm font-semibold text-ink">{nairaShort(o.value)}</span>
                      <span className="flex items-center gap-1 text-2xs text-muted"><CalendarClock className="size-3" />{dateShort(o.expectedClose)}</span>
                    </div>
                    <p className="mt-1.5 text-2xs text-faint">{o.ownerName.split(" ")[0]} · active {relative(o.lastActivityAt, now)}</p>
                  </li>))}
              </ul>
            </section>);
        })}
      </div>
      <NewOpportunity open={adding} onClose={() => setAdding(false)} customers={customers} />
    </>
  );
}

function NewOpportunity({ open, onClose, customers }: { open: boolean; onClose: () => void; customers: { id: string; name: string }[] }) {
  const router = useRouter(); const toast = useToast();
  const [v, setV] = useState({ title: "", customerId: "", value: "", expectedClose: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const submit = () => start(async () => {
    const r = await saveOpportunity({ title: v.title, customerId: v.customerId, value: Number(v.value), expectedClose: v.expectedClose });
    if (!r.ok) { setErrors(r.fields ?? {}); return; }
    toast({ tone: "success", title: "Opportunity created", description: v.title }); setV({ title: "", customerId: "", value: "", expectedClose: "" }); setErrors({}); onClose(); router.refresh();
  });
  return (
    <Modal open={open} onClose={onClose} title="New opportunity" description="Starts in the New column."
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={pending} onClick={submit}>Create</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="Deal name" required error={errors.title}>{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!errors.title} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="e.g. ICU monitor expansion" data-autofocus />}</Field>
        <Field label="Customer" required error={errors.customerId}>{(i, d) => <Select id={i} aria-describedby={d} aria-invalid={!!errors.customerId} value={v.customerId} onChange={(e) => setV({ ...v, customerId: e.target.value })}><option value="" disabled>Select a customer</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Expected value (₦)" required error={errors.value}>{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!errors.value} type="number" inputMode="numeric" value={v.value} onChange={(e) => setV({ ...v, value: e.target.value })} />}</Field>
          <Field label="Expected close" required error={errors.expectedClose}>{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!errors.expectedClose} type="date" value={v.expectedClose} onChange={(e) => setV({ ...v, expectedClose: e.target.value })} />}</Field>
        </div>
      </div>
    </Modal>
  );
}
