"use server";
import { revalidatePath } from "next/cache";
import { saved, find, insert, update, trim, newId, log, CURRENT_USER } from "@/server/store";
import type { Lead, SearchJob } from "@/server/types";
import type { ActionResult } from "@/modules/catalog/actions";
import { FACILITY_KINDS, type KindId } from "./types";
import { getProvider } from "./providers";
import { ProviderError } from "./providers/osm";
import { scoreFacility } from "./score";
import { findDuplicates } from "./dedupe";

const MAX_STORED_JOBS = 25;

export async function runSearch(input: { providerId: string; place: string; kinds: KindId[]; limit: number }): Promise<ActionResult<{ jobId: string }>> {
  const provider = getProvider(input.providerId);
  if (!provider) return { ok: false, error: "Unknown provider." };
  if (!provider.configured()) return { ok: false, error: `${provider.name} isn't connected. Add ${provider.requires.join(", ")} to the server environment.` };
  const place = input.place.trim();
  const kinds = input.kinds.filter((k) => FACILITY_KINDS.some((f) => f.id === k));
  const fields: Record<string, string> = {};
  if (place.length < 3) fields.place = "Enter a city, like “Lagos, Nigeria”.";
  if (!kinds.length) fields.kinds = "Choose at least one type of facility.";
  if (Object.keys(fields).length) return { ok: false, error: "Check the search details.", fields };

  const started = Date.now();
  const base = { id: newId("js"), providerId: provider.id, place, types: kinds, createdAt: new Date().toISOString() };
  let job: SearchJob;
  try {
    const found = await provider.search({ place, kinds, limit: Math.min(Math.max(input.limit, 10), 200) });
    const dupes = findDuplicates(found.facilities);
    const results = found.facilities.map((f) => ({ ...f, ...scoreFacility(f), duplicate: dupes.get(f.externalId) ?? null }))
      .sort((a, b) => Number(!!a.duplicate) - Number(!!b.duplicate) || b.score - a.score);
    job = { ...base, status: "done", durationMs: Date.now() - started, resolvedPlace: found.resolvedPlace, results };
  } catch (e) {
    const message = e instanceof ProviderError ? e.message : e instanceof Error && e.name === "TimeoutError" ? "The search timed out. Try a smaller area or fewer facility types." : "The search failed. Check your connection and try again.";
    job = { ...base, status: "failed", error: message, durationMs: Date.now() - started, results: [] };
  }
  insert("searches", job, { prepend: true });
  trim("searches", MAX_STORED_JOBS);
  revalidatePath("/lead-finder");
  return job.status === "done" ? await saved({ ok: true, data: { jobId: job.id } }) : { ok: false, error: job.error ?? "Search failed." };
}

/** Imports chosen results as leads. Duplicates are re-checked at import time so two clicks can never create two leads. */
export async function importResults(jobId: string, externalIds: string[]): Promise<ActionResult<{ imported: number; skipped: number }>> {
  const job = find("searches", jobId);
  if (!job) return { ok: false, error: "That search no longer exists." };
  const chosen = job.results.filter((r) => externalIds.includes(r.externalId) && !r.importedLeadId);
  const dupes = findDuplicates(chosen);
  let imported = 0, skipped = 0;
  const results = [...job.results];
  for (const r of chosen) {
    if (dupes.has(r.externalId)) { skipped++; continue; }
    const lead: Lead = {
      id: newId("l"), company: r.name, type: r.type, contactName: "", contactRole: "", email: r.email, phone: r.phone, website: r.website,
      city: r.city, state: r.state, country: r.country, source: "Lead Finder", status: "new", score: r.score, productInterest: /Laboratory/.test(r.type) ? "Laboratory Equipment" : /Diagnostic/.test(r.type) ? "Imaging Equipment" : "Diagnostic Equipment",
      ownerId: CURRENT_USER, verified: false, createdAt: new Date().toISOString(), lastContactAt: null, provider: job.providerId, sourceUrl: r.sourceUrl,
    };
    insert("leads", lead);
    log("lead", lead.id, "created", "Lead found by Lead Finder", `${getProvider(job.providerId)?.name ?? job.providerId}: ${r.sourceUrl}. Contact details are unverified.`);
    results[results.findIndex((x) => x.externalId === r.externalId)] = { ...r, importedLeadId: lead.id };
    imported++;
  }
  update("searches", jobId, { results });
  revalidatePath("/lead-finder"); revalidatePath("/leads");
  return saved({ ok: true, data: { imported, skipped } });
}
