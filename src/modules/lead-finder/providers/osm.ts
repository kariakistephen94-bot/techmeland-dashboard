import "server-only";
import type { FoundFacility } from "@/server/types";
import { FACILITY_KINDS, type KindId, type LeadProvider, type SearchQuery } from "../types";

/**
 * OpenStreetMap: Nominatim finds the place, Overpass lists healthcare facilities inside it.
 * Real, public, community-maintained data (ODbL, © OpenStreetMap contributors). No key required, but both services
 * are shared infrastructure: we identify ourselves, send one request each per search, and never loop.
 */
const UA = "Techmeland-LeadFinder/0.1 (medical equipment sales tool)";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";
// Public Overpass servers are often overloaded, so a search tries each in turn and only fails if all are busy.
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
const MAX_SPAN_DEG = 0.9; // bigger than a large metro area: ask for a city instead

class ProviderError extends Error {}

// Exact-value filters only: regex matches over a whole city are heavy enough that shared servers refuse them.
const FILTERS: Record<KindId, string[]> = {
  hospital: ['["amenity"="hospital"]', '["healthcare"="hospital"]'],
  clinic: ['["amenity"="clinic"]', '["amenity"="doctors"]', '["healthcare"="clinic"]'],
  laboratory: ['["healthcare"="laboratory"]'],
  diagnostic: ['["healthcare:speciality"="radiology"]', '["healthcare"="centre"]', '["amenity"="clinic"]'],
};

async function geocode(place: string) {
  const url = `${NOMINATIM}?${new URLSearchParams({ q: place, format: "jsonv2", limit: "1", addressdetails: "1" })}`;
  const res = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(15_000), cache: "no-store" });
  if (!res.ok) throw new ProviderError(`The place lookup service returned ${res.status}. Try again in a minute.`);
  const hit = ((await res.json()) as { display_name: string; boundingbox: string[]; address?: Record<string, string> }[])[0];
  if (!hit) throw new ProviderError(`Couldn't find "${place}". Try a city and country, like "Abuja, Nigeria".`);
  const [s, n, w, e] = hit.boundingbox.map(Number);
  if (n - s > MAX_SPAN_DEG || e - w > MAX_SPAN_DEG) throw new ProviderError(`"${place}" is too large to search at once. Enter a city, like "Ibadan, Nigeria".`);
  return { bbox: [s, w, n, e] as const, label: hit.display_name.split(",").slice(0, 3).join(",").trim(), country: hit.address?.country ?? "" , state: hit.address?.state ?? "", city: hit.address?.city ?? hit.address?.town ?? "" };
}

type OsmEl = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

function kindOf(t: Record<string, string>, wanted: KindId[]): string {
  const name = (t.name ?? "").toLowerCase();
  const spec = t["healthcare:speciality"] ?? "";
  if (wanted.includes("laboratory") && (t.healthcare === "laboratory" || t.amenity === "laboratory" || /\blab(oratory|oratories|s)?\b/.test(name))) return "Laboratory";
  if (wanted.includes("diagnostic") && (/radiology|diagnostic/.test(spec) || /diagnostic|imaging|scan|radiolog/.test(name))) return "Diagnostic centre";
  // Ownership is only stated when the listing says so; otherwise the type stays neutral rather than guessing "private".
  const op = (t["operator:type"] ?? t.ownership ?? "").toLowerCase();
  const isPublic = /public|government|state/.test(op) || /\b(federal|teaching|university|state|general|government)\b/.test(name);
  const isPrivate = /private|religious|community|ngo/.test(op);
  if (t.amenity === "hospital" || t.healthcare === "hospital") {
    if (/special|maternity|orthop|eye|heart|cardiac|kidney|renal|dental/.test(name)) return "Specialist hospital";
    return isPublic ? "Public hospital" : isPrivate ? "Private hospital" : "Hospital";
  }
  if (/medical cent|health cent|polyclinic/.test(name)) return "Medical centre";
  return isPrivate ? "Private clinic" : "Clinic";
}

const wantsType = (type: string, kinds: KindId[]) =>
  kinds.some((k) => (k === "hospital" ? /hospital/i.test(type) : k === "clinic" ? /clinic|Medical centre|^Clinic$/.test(type) : k === "laboratory" ? type === "Laboratory" : type === "Diagnostic centre"));
const addr = (t: Record<string, string>) => [t["addr:housenumber"], t["addr:street"], t["addr:suburb"] ?? t["addr:district"]].filter(Boolean).join(" ");
const clean = (v?: string) => (v ?? "").split(";")[0].trim();

export const osmProvider: LeadProvider = {
  id: "osm",
  name: "OpenStreetMap",
  description: "Hospitals, clinics, laboratories and diagnostic centres listed in OpenStreetMap, searched by city.",
  requires: [],
  caveats: [
    "Coverage varies by city. Contact details are only present where volunteers added them, so many results have no phone or email.",
    "Nothing is verified. Treat every result as a lead to check, not a confirmed contact.",
    "Data © OpenStreetMap contributors (ODbL).",
  ],
  configured: () => true,

  async search(q: SearchQuery) {
    const place = await geocode(q.place);
    const [s, w, n, e] = place.bbox;
    const clauses = q.kinds.flatMap((k) => FILTERS[k]).map((f) => `nw${f}(${s},${w},${n},${e});`).join("");
    const query = `[out:json][timeout:40];(${clauses});out center tags ${Math.min(q.limit * 3, 600)};`;
    let els: OsmEl[] | null = null;
    for (const endpoint of OVERPASS) {
      try {
        const res = await fetch(endpoint, { method: "POST", headers: { "user-agent": UA, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(45_000), cache: "no-store" });
        if (!res.ok) continue; // busy or down: try the next server
        els = ((await res.json()) as { elements: OsmEl[] }).elements;
        break;
      } catch { /* timeout or bad response: try the next server */ }
    }
    if (!els) throw new ProviderError("The OpenStreetMap servers are busy right now. Wait a minute and search again.");

    const out = new Map<string, FoundFacility>();
    for (const el of els) {
      const t = el.tags ?? {};
      const name = t.name ?? t["name:en"];
      const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
      if (!name || lat == null || lon == null) continue; // an unnamed pin isn't a lead
      const id = `${el.type}/${el.id}`;
      const type = kindOf(t, q.kinds);
      if (!wantsType(type, q.kinds)) continue; // e.g. an ordinary clinic returned only because "diagnostic" shares its tag
      out.set(id, {
        externalId: id, name: name.trim(), type, phone: clean(t.phone ?? t["contact:phone"] ?? t["contact:mobile"]),
        email: clean(t.email ?? t["contact:email"]), website: clean(t.website ?? t["contact:website"]), address: addr(t),
        city: t["addr:city"] ?? place.city, state: t["addr:state"] ?? place.state, country: place.country || "Nigeria", lat, lon,
        sourceUrl: `https://www.openstreetmap.org/${id}`,
      });
    }
    return { resolvedPlace: place.label, facilities: [...out.values()].slice(0, q.limit) };
  },
};

export { ProviderError };
void FACILITY_KINDS;
