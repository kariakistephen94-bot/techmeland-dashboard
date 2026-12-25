import "server-only";
import { all } from "@/server/store";
import type { DupeMatch, FoundFacility } from "@/server/types";

const NOISE = /\b(the|and|of|limited|ltd|plc|nig|nigeria|hospital|hospitals|clinic|clinics|medical|centre|center|health|care|diagnostics?|laboratory|laboratories|labs?|specialist|general)\b/g;
/** "St. Brendan's Hospital Ltd" → "st brendans". Strips punctuation and words that don't tell two facilities apart. */
export const normName = (s: string) => s.toLowerCase().replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, " ").replace(NOISE, " ").replace(/\s+/g, " ").trim();
const digits = (s: string) => s.replace(/\D/g, "").slice(-9);
const domain = (u: string) => u.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0];

type Known = { kind: "lead" | "customer"; id: string; name: string; norm: string; phone: string; domain: string; city: string };

function known(): Known[] {
  const rows: Known[] = [];
  for (const c of all("customers")) rows.push({ kind: "customer", id: c.id, name: c.name, norm: normName(c.name), phone: digits(c.phone), domain: "", city: c.city.toLowerCase() });
  for (const l of all("leads")) rows.push({ kind: "lead", id: l.id, name: l.company, norm: normName(l.company), phone: digits(l.phone), domain: domain(l.website), city: l.city.toLowerCase() });
  return rows;
}

/** Customers win over leads: if we already sell to them, say so. A match needs the same phone, same website, or the same distinctive name in the same city. */
export function findDuplicates(facilities: FoundFacility[]): Map<string, DupeMatch> {
  const k = known();
  const out = new Map<string, DupeMatch>();
  for (const f of facilities) {
    const norm = normName(f.name), ph = digits(f.phone), dom = domain(f.website), city = f.city.toLowerCase();
    const hits = k.filter((x) =>
      (ph.length >= 7 && x.phone === ph) || (dom && x.domain === dom) || (norm.length >= 4 && x.norm === norm && (!city || !x.city || x.city === city)));
    const hit = hits.find((h) => h.kind === "customer") ?? hits[0];
    if (hit) out.set(f.externalId, { kind: hit.kind, id: hit.id, name: hit.name, reason: ph.length >= 7 && hit.phone === ph ? "Same phone number" : dom && hit.domain === dom ? "Same website" : "Same name and city" });
  }
  return out;
}
