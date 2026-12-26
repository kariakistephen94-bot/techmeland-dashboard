"use server";
import type { ActionResult } from "@/modules/catalog/actions";
import { currentUser } from "@/server/auth";
import { FACILITY_KINDS, type KindId } from "./types";
import { googleConfigured, lookup, LookupError, type GooglePage } from "./google";

/** Reads one page of Google results for the screen. Saves nothing. */
export async function googleLookup(input: { place: string; kind: KindId; pageToken?: string }): Promise<ActionResult<GooglePage>> {
  if (!(await currentUser())) return { ok: false, error: "You're signed out. Sign in again." };
  if (!googleConfigured()) return { ok: false, error: "Google Places isn't connected. Add GOOGLE_PLACES_API_KEY to the server environment." };
  const place = input.place.trim();
  if (place.length < 3 || place.length > 100) return { ok: false, error: "Check the search details.", fields: { place: "Enter a city, like “Lagos, Nigeria”." } };
  if (!FACILITY_KINDS.some((k) => k.id === input.kind)) return { ok: false, error: "Choose a type of facility." };
  try { return { ok: true, data: await lookup(place, input.kind, input.pageToken) }; }
  catch (e) { return { ok: false, error: e instanceof LookupError ? e.message : "Couldn't reach Google. Check your connection and try again." }; }
}
