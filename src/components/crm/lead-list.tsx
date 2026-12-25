"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Download, Search, Target, Trash2, UserCheck, BadgeCheck } from "lucide-react";
import { Button, Card, Input, Select, StatusBadge, Table, THead, Th, TRow, Td, Pagination, EmptyState, Checkbox, Modal, Callout, Stat, Menu, Badge, useToast } from "@/components/ui";
import { ContactDrawer, LEAD_SOURCES } from "./contact-form";
import { useList, downloadCsv } from "@/lib/use-list";
import { relative } from "@/lib/format";
import { saveLead, convertLeads, deleteLeads, setLeadStatus } from "@/modules/crm/actions";
import type { LeadRow } from "@/modules/crm/queries";
import type { LeadStatus } from "@/server/types";
import { cn } from "@/lib/utils";

export const leadToInput = (v: { name: string; type: string; contactName: string; contactRole: string; email: string; phone: string; city: string; state: string; country: string; ownerId: string; website: string; source: string; productInterest: string }) =>
  ({ company: v.name, type: v.type, contactName: v.contactName, contactRole: v.contactRole, email: v.email, phone: v.phone, city: v.city, state: v.state, country: v.country, ownerId: v.ownerId, website: v.website, source: v.source, productInterest: v.productInterest });

export function ScoreBar({ score }: { score: number }) {
  const tone = score >= 75 ? "bg-primary" : score >= 50 ? "bg-warning" : "bg-border-strong";
  return <div className="flex items-center gap-2"><div className="h-1.5 w-14 overflow-hidden rounded-full bg-sunken" role="img" aria-label={`Score ${score} of 100`}><div className={cn("h-full rounded-full", tone)} style={{ width: `${score}%` }} /></div><span className="num text-xs font-medium text-ink-2">{score}</span></div>;
}

export function LeadList({ leads, team, now }: { leads: LeadRow[]; team: { id: string; name: string }[]; now: number }) {
  const router = useRouter(); const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<"delete" | "convert" | null>(null);
  const [status, setStatus] = useState(""); const [source, setSource] = useState(""); const [minScore, setMinScore] = useState("");
  const [pending, start] = useTransition();

  const list = useList(leads, {
    search: (l) => `${l.company} ${l.contactName} ${l.email} ${l.city} ${l.type}`,
    sorters: { company: (a, b) => a.company.localeCompare(b.company), score: (a, b) => a.score - b.score, last: (a, b) => (a.lastContactAt ?? "").localeCompare(b.lastContactAt ?? ""), created: (a, b) => a.createdAt.localeCompare(b.createdAt) },
    initialSort: { key: "score", dir: "desc" }, pageSize: 12,
  });
  const f = (set: (v: string) => void, key: string, fn: (v: string) => (l: LeadRow) => boolean) => (v: string) => { set(v); list.setFilter(key, v ? fn(v) : null); };
  const pageIds = list.pageRows.map((l) => l.id);
  const allSel = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const count = (s: LeadStatus) => leads.filter((l) => l.status === s).length;

  const run = (fn: () => Promise<void>) => start(async () => { await fn(); setSelected([]); setConfirm(null); router.refresh(); });
  const fail = (description: string) => { toast({ tone: "danger", title: "Couldn't save", description }); };
  const mark = (s: LeadStatus) => run(async () => { const r = await setLeadStatus(selected, s); if (!r.ok) return fail(r.error); toast({ tone: "success", title: `${selected.length} marked ${s}` }); });

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total leads" value={String(leads.length)} />
        <Stat label="New" value={String(count("new"))} note="Not yet contacted" />
        <Stat label="Qualified" value={String(count("qualified"))} note="Ready for a quote" />
        <Stat label="Converted" value={String(count("converted"))} note="Became customers" />
      </div>
      <Card className="mt-5">
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1 lg:max-w-sm"><Input leading={<Search />} placeholder="Search company, contact, city…" aria-label="Search leads" value={list.query} onChange={(e) => list.setQuery(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select aria-label="Status" value={status} onChange={(e) => f(setStatus, "s", (v) => (l) => l.status === v)(e.target.value)} className="sm:w-36"><option value="">All statuses</option>{["new", "contacted", "qualified", "unqualified", "converted"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</Select>
            <Select aria-label="Source" value={source} onChange={(e) => f(setSource, "src", (v) => (l) => l.source === v)(e.target.value)} className="sm:w-44"><option value="">All sources</option>{LEAD_SOURCES.map((s) => <option key={s}>{s}</option>)}</Select>
            <Select aria-label="Minimum score" value={minScore} onChange={(e) => f(setMinScore, "sc", (v) => (l) => l.score >= Number(v))(e.target.value)} className="col-span-2 sm:w-40"><option value="">Any score</option><option value="50">Score 50+</option><option value="75">Score 75+</option></Select>
          </div>
          <div className="flex items-center gap-2 lg:ml-auto">
            <Button className="hidden sm:inline-flex" onClick={() => downloadCsv("techmeland-leads.csv", ["Company", "Type", "Contact", "Email", "Phone", "City", "Source", "Status", "Score"], list.filtered.map((l) => [l.company, l.type, l.contactName, l.email, l.phone, l.city, l.source, l.status, l.score]))}><Download />Export</Button>
            <Button variant="primary" onClick={() => setAdding(true)}><Plus />Add lead</Button>
          </div>
        </div>

        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-primary-soft/60 px-4 py-2 sm:px-5">
            <span className="text-sm font-medium text-primary-ink">{selected.length} selected</span>
            <Button size="sm" variant="primary" onClick={() => setConfirm("convert")}><UserCheck />Convert to customers</Button>
            <Menu label="Mark as" align="start" trigger={(p) => <Button size="sm" {...p}><BadgeCheck />Mark as</Button>} items={(["contacted", "qualified", "unqualified"] as LeadStatus[]).map((s) => ({ label: s[0].toUpperCase() + s.slice(1), onSelect: () => mark(s) }))} />
            <Button size="sm" onClick={() => setConfirm("delete")}><Trash2 />Delete</Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Clear</Button>
          </div>
        )}

        {list.total === 0 ? <EmptyState icon={<Target />} title="No leads match" description="Try a different search or clear the filters." /> : (
          <Table>
            <THead><tr>
              <Th className="w-10"><Checkbox aria-label="Select page" checked={allSel} onChange={() => setSelected(allSel ? selected.filter((s) => !pageIds.includes(s)) : [...new Set([...selected, ...pageIds])])} /></Th>
              <Th sort={list.sortFor("company")} onSort={() => list.toggleSort("company")}>Lead</Th><Th>Source</Th><Th>Status</Th>
              <Th sort={list.sortFor("score")} onSort={() => list.toggleSort("score")}>Score</Th><Th>Owner</Th>
              <Th sort={list.sortFor("last")} onSort={() => list.toggleSort("last")}>Last contact</Th>
            </tr></THead>
            <tbody>
              {list.pageRows.map((l) => (
                <TRow key={l.id} selected={selected.includes(l.id)} onClick={() => router.push(`/leads/${l.id}`)}>
                  <Td className="rt-select"><span onClick={(e) => e.stopPropagation()}><Checkbox aria-label={`Select ${l.company}`} checked={selected.includes(l.id)} onChange={() => toggle(l.id)} /></span></Td>
                  <Td><div className="min-w-0"><p className="flex items-center gap-1.5 truncate font-medium">{l.company}{l.verified && <BadgeCheck className="size-3.5 shrink-0 text-primary" aria-label="Contact verified" />}</p><p className="truncate text-xs text-muted">{[l.contactName || "No contact person yet", l.city].filter(Boolean).join(" · ")}</p></div></Td>
                  <Td label="Source" className="text-ink-2">{l.source}</Td><Td label="Status"><StatusBadge status={l.status} /></Td>
                  <Td label="Score"><ScoreBar score={l.score} /></Td><Td label="Owner" className="text-ink-2">{l.ownerName}</Td>
                  <Td label="Last contact" className="text-muted">{l.lastContactAt ? relative(l.lastContactAt, now) : "Never"}</Td>
                </TRow>))}
            </tbody>
          </Table>
        )}
        <Pagination page={list.page} pages={list.pages} total={list.total} pageSize={list.pageSize} onPage={list.setPage} noun="leads" />
      </Card>

      <ContactDrawer open={adding} onClose={() => setAdding(false)} kind="lead" team={team} onSaved={(id) => router.push(`/leads/${id}`)} save={(v, id) => saveLead(leadToInput(v), id)} />

      <Modal open={confirm === "convert"} onClose={() => setConfirm(null)} title={`Convert ${selected.length} lead${selected.length === 1 ? "" : "s"} to customers?`} description="Each becomes a customer record, or links to the customer you already have with the same name or phone."
        footer={<><Button onClick={() => setConfirm(null)}>Cancel</Button><Button variant="primary" loading={pending} onClick={() => run(async () => { const r = await convertLeads(selected); if (!r.ok) return fail(r.error); if (r.data) toast({ tone: "success", title: `${r.data.customerIds.length} converted`, description: [r.data.linked && `${r.data.linked} linked to an existing customer.`, r.data.skipped && `${r.data.skipped} already converted.`].filter(Boolean).join(" ") || "View them under Customers." }); })}>Convert</Button></>}>
        <p className="text-sm text-ink-2">Open opportunities for these leads will be linked to the new customers.</p>
      </Modal>
      <Modal open={confirm === "delete"} onClose={() => setConfirm(null)} title={`Delete ${selected.length} lead${selected.length === 1 ? "" : "s"}?`} description="This can't be undone."
        footer={<><Button onClick={() => setConfirm(null)}>Cancel</Button><Button variant="danger" loading={pending} onClick={() => run(async () => { const r = await deleteLeads(selected); if (!r.ok) return fail(r.error); toast({ tone: "success", title: "Leads deleted" }); })}>Delete</Button></>}>
        <Callout tone="warning" title="Permanent">Deleted leads and their timeline can't be recovered.</Callout>
      </Modal>
    </>
  );
}
