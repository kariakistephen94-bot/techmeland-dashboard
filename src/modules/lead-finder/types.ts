import type { FoundFacility } from "@/server/types";

export const FACILITY_KINDS = [
  { id: "hospital", label: "Hospitals", type: "Hospital" },
  { id: "clinic", label: "Clinics", type: "Clinic" },
  { id: "laboratory", label: "Laboratories", type: "Laboratory" },
  { id: "diagnostic", label: "Diagnostic & imaging", type: "Diagnostic centre" },
] as const;
export type KindId = (typeof FACILITY_KINDS)[number]["id"];

export type SearchQuery = { place: string; kinds: KindId[]; limit: number };
export type ProviderSearch = { resolvedPlace: string; facilities: FoundFacility[] };

/** A source of leads. Providers run server-side only; keys live in env and never reach the browser. */
export interface LeadProvider {
  id: string;
  name: string;
  description: string;
  /** Env variables required. Empty means it works without credentials. */
  requires: string[];
  /** What the data does and doesn't contain, shown to the user so nothing is overpromised. */
  caveats: string[];
  configured(): boolean;
  search(q: SearchQuery): Promise<ProviderSearch>;
}
