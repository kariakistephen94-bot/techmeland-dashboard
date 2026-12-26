import "server-only";
import type { DupeMatch } from "@/server/types";
import { findDuplicates } from "./dedupe";
import type { KindId } from "./types";

/**
 * Google Places lookup, on screen only. Google's terms forbid copying and saving its business details, so results are
 * returned to the page and never stored, exported or turned into leads. Do not route this through `searches`/`importResults`.
 */
const URL_ = "https://places.googleapis.com/v1/places:searchText";
// Phone and website put each request in the tier with 1,000 free a month. 30 a day stays under that. Counted in memory,
// so a restart starts the day again.
export const DAILY_LOOKUPS = 30;
const FIELDS = ["id", "displayName", "formattedAddress", "nationalPhoneNumber", "internationalPhoneNumber", "websiteUri", "googleMapsUri", "businessStatus"].map((f) => `places.${f}`).concat("nextPageToken").join(",");
const TERM: Record<KindId, string> = { hospital: "hospitals", clinic: "medical clinics", laboratory: "medical laboratories", diagnostic: "diagnostic and imaging centres" };

export type GooglePlace = { id: string; name: string; address: string; phone: string; dial: string; website: string; mapsUrl: string; known: DupeMatch | null };
export type GooglePage = { places: GooglePlace[]; next: string | null; left: number };
export class LookupError extends Error {}

const g = globalThis as unknown as { __tmPlaces?: { day: string; n: number } };
const used = () => { const day = new Date().toISOString().slice(0, 10); if (g.__tmPlaces?.day !== day) g.__tmPlaces = { day, n: 0 }; return g.__tmPlaces!; };
const key = () => process.env.GOOGLE_PLACES_API_KEY?.trim();
export const googleConfigured = () => Boolean(key());
export const lookupsLeft = () => Math.max(0, DAILY_LOOKUPS - used().n);
const web = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : "");

type Raw = { id: string; displayName?: { text?: string }; formattedAddress?: string; nationalPhoneNumber?: string; internationalPhoneNumber?: string; websiteUri?: string; googleMapsUri?: string; businessStatus?: string };

export async function lookup(place: string, kind: KindId, pageToken?: string): Promise<GooglePage> {
  if (!lookupsLeft()) throw new LookupError(`Today's ${DAILY_LOOKUPS} Google searches are used up. This keeps you inside Google's free amount. Try again tomorrow.`);
  used().n++;
  const res = await fetch(URL_, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(20_000),
    headers: { "content-type": "application/json", "x-goog-api-key": key()!, "x-goog-fieldmask": FIELDS },
    body: JSON.stringify({ textQuery: `${TERM[kind]} in ${place}`, pageSize: 20, ...(pageToken && { pageToken }) }),
  });
  const j = (await res.json().catch(() => ({}))) as { places?: Raw[]; nextPageToken?: string };
  if (!res.ok) throw new LookupError(res.status === 429 ? "Google's limit was reached. Try again later." : res.status === 403 ? "Google refused the key. Check that Places API (New) is enabled, billing is on, and the key is allowed to use it." : `Google returned an error (${res.status}). Try again in a minute.`);
  const rows = (j.places ?? []).filter((p) => p.displayName?.text && p.businessStatus !== "CLOSED_PERMANENTLY");
  const dupes = findDuplicates(rows.map((p) => ({ externalId: p.id, name: p.displayName!.text!, type: "", phone: p.nationalPhoneNumber ?? "", email: "", website: p.websiteUri ?? "", address: "", city: place.split(",")[0].trim(), state: "", country: "", lat: 0, lon: 0, sourceUrl: "" })));
  return {
    places: rows.map((p) => ({ id: p.id, name: p.displayName!.text!, address: p.formattedAddress ?? "", phone: p.nationalPhoneNumber ?? "", dial: (p.internationalPhoneNumber ?? p.nationalPhoneNumber ?? "").replace(/[^\d+]/g, ""), website: web(p.websiteUri), mapsUrl: web(p.googleMapsUri), known: dupes.get(p.id) ?? null })),
    next: j.nextPageToken ?? null, left: lookupsLeft(),
  };
}
