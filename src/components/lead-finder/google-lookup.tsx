"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Search, MapPin, Phone, Globe, ExternalLink } from "lucide-react";
import { Button, Card, CardHeader, CardBody, Field, Input, Select, Badge, EmptyState, Callout } from "@/components/ui";
import { googleLookup } from "@/modules/lead-finder/google-actions";
import type { GooglePlace } from "@/modules/lead-finder/google";
import { FACILITY_KINDS, type KindId } from "@/modules/lead-finder/types";

const LINK = "inline-flex items-center gap-1.5 text-primary-ink hover:underline [&_svg]:size-4 [&_svg]:shrink-0";
const OFFLINE = { ok: false as const, error: "Can't reach Techmeland right now. Refresh the page and try again.", fields: undefined };

/** Google results to call from. They live only in this page: nothing here may be saved or exported. */
export function GoogleLookup({ left: initial, daily }: { left: number; daily: number }) {
  const [place, setPlace] = useState(""); const [kind, setKind] = useState<KindId>("hospital");
  const [shown, setShown] = useState<{ place: string; kind: KindId; places: GooglePlace[]; next: string | null } | null>(null);
  const [error, setError] = useState<string>(); const [field, setField] = useState<string>(); const [left, setLeft] = useState(initial);
  const [pending, start] = useTransition();
  const run = (more?: boolean) => start(async () => {
    setError(undefined); setField(undefined);
    const q = more && shown ? { place: shown.place, kind: shown.kind, pageToken: shown.next! } : { place, kind };
    const r = await googleLookup(q).catch(() => OFFLINE);
    if (!r.ok) { setField(r.fields?.place); if (!r.fields) setError(r.error); return; }
    const d = r.data!; setLeft(d.left);
    const before = more && shown ? shown.places : [], seen = new Set(before.map((p) => p.id));
    setShown({ place: q.place, kind: q.kind, places: [...before, ...d.places.filter((p) => !seen.has(p.id))], next: d.next });
  });
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader title="Look up on Google" description="Phone numbers and websites to call from. Google doesn't list emails." />
        <CardBody>
          <form onSubmit={(e) => { e.preventDefault(); run(); }} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
              <Field label="City" required error={field} hint="City and country, e.g. Lagos, Nigeria">{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!field} leading={<MapPin />} maxLength={100} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Abuja, Nigeria" />}</Field>
              <Field label="Type">{(i) => <Select id={i} value={kind} onChange={(e) => setKind(e.target.value as KindId)}>{FACILITY_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</Select>}</Field>
            </div>
            {error && <Callout tone="danger" title="Search didn't complete">{error}</Callout>}
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted"><span className="num">{left} of {daily}</span> searches left today</p>
              <Button type="submit" variant="primary" loading={pending}><Search />Search</Button>
            </div>
          </form>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={shown ? `${FACILITY_KINDS.find((k) => k.id === shown.kind)!.label} in ${shown.place}` : "Results"} description={shown ? `${shown.places.length} shown · ${shown.places.filter((p) => p.phone).length} with a phone number` : undefined}
          action={shown && <span translate="no" className="text-sm text-ink-2">Google Maps</span>} />
        {!shown ? <EmptyState icon={<Search />} title="No search yet" description="Enter a city above. Results disappear when you leave this page, because Google doesn't allow them to be saved." />
          : shown.places.length === 0 ? <EmptyState icon={<Search />} title="Nothing found" description="Try a bigger city or another type." />
          : (<>
            <ul className="divide-y divide-border">{shown.places.map((p) => (
              <li key={p.id} className="flex flex-col gap-2 px-4 py-3.5 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="font-medium text-ink">{p.name}</p><p className="text-xs text-muted">{p.address}</p></div>
                  {p.known && <Link href={`/${p.known.kind}s/${p.known.id}`} title={p.known.reason} className="shrink-0"><Badge tone="warning" dot>{p.known.kind === "customer" ? "Your customer" : "In your leads"}</Badge></Link>}
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                  {p.phone ? <a href={`tel:${p.dial}`} className={LINK}><Phone /><span className="num">{p.phone}</span></a> : <span className="text-muted">No phone listed</span>}
                  {p.website && <a href={p.website} target="_blank" rel="noreferrer" className={LINK}><Globe />Website</a>}
                  {p.mapsUrl && <a href={p.mapsUrl} target="_blank" rel="noreferrer" className={LINK}><ExternalLink />Open in Google Maps</a>}
                </div>
              </li>))}</ul>
            <div className="flex flex-col items-start gap-3 border-t border-border px-4 py-3.5 sm:px-5">
              {shown.next && <Button loading={pending} onClick={() => run(true)}>Show more</Button>}
              <p className="text-xs text-muted">Google doesn&rsquo;t allow these details to be saved as leads. If a facility gives you its details, or lists them on its own website, add those to Leads.</p>
            </div>
          </>)}
      </Card>
    </div>
  );
}
