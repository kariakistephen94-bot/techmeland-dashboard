"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, MapPin, Phone, Globe, Mail, ExternalLink, Download, History, ShieldAlert, CheckCircle2, CircleDashed } from "lucide-react";
import { Button, Card, CardHeader, CardBody, Field, Input, Select, Checkbox, Badge, Table, THead, Th, TRow, Td, Drawer, EmptyState, Callout, Pagination, useToast } from "@/components/ui";
import { ScoreBar } from "@/components/crm/lead-list";
import { runSearch, importResults } from "@/modules/lead-finder/actions";
import { FACILITY_KINDS, type KindId } from "@/modules/lead-finder/types";
import type { FinderState } from "@/modules/lead-finder/queries";
import type { SearchResult } from "@/server/types";
import { relative } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE = 15;

export function Finder({ state, now }: { state: FinderState; now: number }) {
  const router = useRouter(); const toast = useToast();
  const [place, setPlace] = useState("");
  const [kinds, setKinds] = useState<KindId[]>(["hospital", "clinic", "laboratory"]);
  const [limit, setLimit] = useState("100");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [searchError, setSearchError] = useState<string>();
  const [selected, setSelected] = useState<string[]>([]);
  const [detail, setDetail] = useState<SearchResult | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<"all" | "new" | "contactable">("all");
  const [searching, startSearch] = useTransition();
  const [importing, startImport] = useTransition();
  const provider = state.providers[0];
  const job = state.active;

  const submit = () => startSearch(async () => {
    setSearchError(undefined); setErrors({});
    const r = await runSearch({ providerId: provider.id, place, kinds, limit: Number(limit) });
    if (!r.ok) { setErrors(r.fields ?? {}); if (!r.fields) setSearchError(r.error); return; }
    setSelected([]); setPage(1); router.push(`/lead-finder?job=${r.data!.jobId}`); router.refresh();
  });

  const rows = (job?.results ?? []).filter((r) => filter === "all" || (filter === "new" ? !r.duplicate : !!(r.phone || r.email)));
  const pageRows = rows.slice((page - 1) * PAGE, page * PAGE);
  const selectable = (r: SearchResult) => !r.duplicate && !r.importedLeadId;
  const pageIds = pageRows.filter(selectable).map((r) => r.externalId);
  const allSel = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const doImport = (ids: string[]) => startImport(async () => {
    const r = await importResults(job!.id, ids);
    if (!r.ok) { toast({ tone: "danger", title: "Import failed", description: r.error }); return; }
    toast({ tone: "success", title: `${r.data!.imported} added to Leads`, description: r.data!.skipped ? `${r.data!.skipped} skipped as duplicates.` : "Their contact details are unverified." });
    setSelected([]); setDetail(null); router.refresh();
  });

  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [["Name", "Type", "Phone", "Email", "Website", "Address", "City", "Score", "Source"].join(","), ...rows.map((r) => [r.name, r.type, r.phone, r.email, r.website, r.address, r.city, r.score, r.sourceUrl].map(esc).join(","))].join("\n");
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: "lead-finder-results.csv" });
    a.click();
  };

  const counts = job ? { total: job.results.length, dupes: job.results.filter((r) => r.duplicate).length, contact: job.results.filter((r) => r.phone || r.email).length, imported: job.results.filter((r) => r.importedLeadId).length } : null;

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <CardHeader title="Find facilities" description={`Searching ${provider.name}: real listings, not generated.`} />
          <CardBody>
            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                <Field label="City" required error={errors.place} hint="City and country, e.g. Lagos, Nigeria">{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!errors.place} leading={<MapPin />} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Abuja, Nigeria" />}</Field>
                <Field label="Max results">{(i) => <Select id={i} value={limit} onChange={(e) => setLimit(e.target.value)}><option>50</option><option>100</option><option>200</option></Select>}</Field>
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink">Facility types</legend>
                <div className="flex flex-wrap gap-2">
                  {FACILITY_KINDS.map((k) => {
                    const on = kinds.includes(k.id);
                    return (<label key={k.id} className={cn("flex h-10 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm sm:h-9", on ? "border-primary/40 bg-primary-soft text-primary-ink" : "border-border bg-surface text-ink-2 hover:bg-subtle")}>
                      <Checkbox checked={on} onChange={() => setKinds(on ? kinds.filter((x) => x !== k.id) : [...kinds, k.id])} />{k.label}</label>);
                  })}
                </div>
                {errors.kinds && <p className="mt-1.5 text-xs text-danger-ink">{errors.kinds}</p>}
              </fieldset>
              {searchError && <Callout tone="danger" title="Search didn't complete">{searchError}</Callout>}
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted">Takes 5 to 20 seconds. Each search makes one request to a public server.</p>
                <Button type="submit" variant="primary" loading={searching}><Search />{searching ? "Searching…" : "Search"}</Button>
              </div>
            </form>
          </CardBody>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader title="Sources" />
            <CardBody className="flex flex-col gap-3 text-sm">
              {state.providers.map((p) => (
                <div key={p.id}>
                  <p className="flex items-center gap-2 font-medium text-ink">{p.configured ? <CheckCircle2 className="size-4 text-success" /> : <CircleDashed className="size-4 text-muted" />}{p.name}<Badge tone={p.configured ? "success" : "neutral"}>{p.configured ? "Ready" : "Not connected"}</Badge></p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-muted">{p.caveats.map((c) => <li key={c}>{c}</li>)}</ul>
                </div>))}
              {state.planned.map((p) => (
                <div key={p.id} className="border-t border-border pt-3"><p className="flex items-center gap-2 font-medium text-ink-2"><CircleDashed className="size-4 text-muted" />{p.name}<Badge tone="neutral">Not connected</Badge></p>
                  <p className="mt-1 text-xs text-muted">{p.note} Needs <code className="font-mono">{p.requires.join(", ")}</code>.</p></div>))}
            </CardBody>
          </Card>
          {state.history.length > 0 && (
            <Card>
              <CardHeader title={<span className="flex items-center gap-2"><History className="size-4" />Recent searches</span>} />
              <ul className="divide-y divide-border">
                {state.history.slice(0, 6).map((h) => (
                  <li key={h.id}><Link href={`/lead-finder?job=${h.id}`} className={cn("flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-subtle sm:px-5", job?.id === h.id && "bg-subtle")}>
                    <div className="min-w-0"><p className="truncate font-medium text-ink">{h.place}</p><p className="text-xs text-muted">{h.status === "failed" ? "Failed" : `${h.count} found · ${h.imported} imported`} · {relative(h.createdAt, now)}</p></div></Link></li>))}
              </ul>
            </Card>)}
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader title={job ? `Results for ${job.resolvedPlace ?? job.place}` : "Results"} description={counts ? `${counts.total} facilities · ${counts.contact} with a phone or email · ${counts.dupes} already in your CRM · ${counts.imported} imported` : undefined}
          action={job && rows.length > 0 ? <Button className="hidden sm:inline-flex" onClick={exportCsv}><Download />Export</Button> : undefined} />
        {!job ? <EmptyState icon={<Search />} title="No searches yet" description="Enter a city above to find hospitals, clinics and laboratories. Results come from real listings and are never invented." />
          : job.results.length === 0 ? <EmptyState icon={<Search />} title="Nothing found" description="OpenStreetMap has no matching named facilities there. Try a bigger city or more facility types." />
          : (<>
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3 sm:px-5">
              {([["all", "All"], ["new", "Not in CRM"], ["contactable", "Has phone or email"]] as const).map(([v, l]) => (
                <button key={v} type="button" onClick={() => { setFilter(v); setPage(1); }} aria-pressed={filter === v} className={cn("h-8 rounded-full border px-3 text-xs font-medium", filter === v ? "border-primary/40 bg-primary-soft text-primary-ink" : "border-border text-ink-2 hover:bg-subtle")}>{l}</button>))}
              {selected.length > 0 && <div className="ml-auto flex items-center gap-2"><span className="text-sm font-medium text-primary-ink">{selected.length} selected</span><Button size="sm" variant="primary" loading={importing} onClick={() => doImport(selected)}>Add to Leads</Button></div>}
            </div>
            <Table>
              <THead><tr><Th className="w-10"><Checkbox aria-label="Select page" checked={allSel} disabled={!pageIds.length} onChange={() => setSelected(allSel ? selected.filter((s) => !pageIds.includes(s)) : [...new Set([...selected, ...pageIds])])} /></Th><Th>Facility</Th><Th>Type</Th><Th>Contact</Th><Th>Fit score</Th><Th>In your CRM?</Th></tr></THead>
              <tbody>
                {pageRows.map((r) => (
                  <TRow key={r.externalId} onClick={() => setDetail(r)}>
                    <Td className="rt-select"><span onClick={(e) => e.stopPropagation()}><Checkbox aria-label={`Select ${r.name}`} disabled={!selectable(r)} checked={selected.includes(r.externalId)} onChange={() => toggle(r.externalId)} /></span></Td>
                    <Td><p className="truncate font-medium">{r.name}</p><p className="truncate text-xs text-muted">{[r.address, r.city].filter(Boolean).join(", ") || "No address listed"}</p></Td>
                    <Td label="Type" className="text-ink-2">{r.type}</Td>
                    <Td label="Contact"><span className="flex items-center gap-2 text-muted">{r.phone ? <Phone className="size-4 text-ink-2" aria-label="Has phone" /> : null}{r.email ? <Mail className="size-4 text-ink-2" aria-label="Has email" /> : null}{r.website ? <Globe className="size-4 text-ink-2" aria-label="Has website" /> : null}{!r.phone && !r.email && !r.website && <span className="text-xs">None listed</span>}</span></Td>
                    <Td label="Fit score"><ScoreBar score={r.score} /></Td>
                    <Td label="In your CRM?">{r.importedLeadId ? <Badge tone="success" dot>Imported</Badge> : r.duplicate ? <Badge tone="warning" dot>{r.duplicate.kind === "customer" ? "Customer" : "Lead"}</Badge> : <span className="text-xs text-muted">No</span>}</Td>
                  </TRow>))}
              </tbody>
            </Table>
            <Pagination page={page} pages={Math.max(1, Math.ceil(rows.length / PAGE))} total={rows.length} pageSize={PAGE} onPage={setPage} noun="facilities" />
          </>)}
      </Card>

      <Drawer open={!!detail} onClose={() => setDetail(null)} title={detail?.name ?? ""} description={detail?.type}
        footer={detail && (detail.importedLeadId ? <Link href={`/leads/${detail.importedLeadId}`} className="text-sm font-medium text-primary-ink hover:underline">Open lead →</Link> : !detail.duplicate ? <Button variant="primary" loading={importing} onClick={() => doImport([detail.externalId])}>Add to Leads</Button> : undefined)}>
        {detail && (<div className="flex flex-col gap-5">
          {detail.duplicate && <Callout tone="warning" title={`Already a ${detail.duplicate.kind} in your CRM`} action={<Link href={detail.duplicate.kind === "customer" ? `/customers/${detail.duplicate.id}` : `/leads/${detail.duplicate.id}`} className="text-sm font-medium text-primary-ink hover:underline">Open →</Link>}>{detail.duplicate.name} · {detail.duplicate.reason}.</Callout>}
          <dl className="flex flex-col gap-2.5 text-sm">
            <div className="flex items-start gap-2.5"><MapPin className="mt-0.5 size-4 shrink-0 text-muted" /><dd className="text-ink-2">{[detail.address, detail.city, detail.state, detail.country].filter(Boolean).join(", ")}</dd></div>
            <div className="flex items-center gap-2.5"><Phone className="size-4 shrink-0 text-muted" /><dd className={detail.phone ? "text-ink" : "text-muted"}>{detail.phone || "No phone listed"}</dd></div>
            <div className="flex items-center gap-2.5"><Mail className="size-4 shrink-0 text-muted" /><dd className={detail.email ? "text-ink" : "text-muted"}>{detail.email || "No email listed"}</dd></div>
            <div className="flex items-center gap-2.5"><Globe className="size-4 shrink-0 text-muted" /><dd className="min-w-0 truncate">{detail.website ? <a href={detail.website} target="_blank" rel="noreferrer" className="text-primary-ink hover:underline">{detail.website}</a> : <span className="text-muted">No website listed</span>}</dd></div>
          </dl>
          <div>
            <p className="mb-2 flex items-center justify-between text-sm font-medium text-ink">Fit score <ScoreBar score={detail.score} /></p>
            <ul className="divide-y divide-border rounded-md border border-border text-sm">{detail.breakdown.map((b) => <li key={b.label} className="flex justify-between gap-3 px-3 py-2"><span className="text-ink-2">{b.label}</span><span className="num font-medium">+{b.points}</span></li>)}</ul>
            <p className="mt-2 text-xs text-muted">Measures how relevant and reachable the listing is, not how likely they are to buy.</p>
          </div>
          <a href={detail.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-primary-ink hover:underline"><ExternalLink className="size-4" />Check the listing on OpenStreetMap</a>
          <Callout tone="info" title="Unverified"><span className="flex items-start gap-2"><ShieldAlert className="mt-0.5 size-4 shrink-0" />Details come from a community map. Confirm the phone number and contact person before reaching out.</span></Callout>
        </div>)}
      </Drawer>
    </>
  );
}
