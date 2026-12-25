import "server-only";
import { osmProvider } from "./osm";
import type { LeadProvider } from "../types";

/** Registered providers. Add one here (and its env keys to .env.example) to make it appear in Lead Finder. */
export const PROVIDERS: LeadProvider[] = [osmProvider];
export const getProvider = (id: string) => PROVIDERS.find((p) => p.id === id);

/** Providers we know about but haven't built, listed so the UI is honest about what isn't connected. */
export const PLANNED = [
  { id: "google-places", name: "Google Places", requires: ["GOOGLE_PLACES_API_KEY"], note: "Richer phone and website coverage; billed per request." },
  { id: "apollo", name: "Apollo / Hunter", requires: ["APOLLO_API_KEY"], note: "Named decision-makers and verified work emails." },
];
