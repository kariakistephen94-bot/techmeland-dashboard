import "server-only";
import { all, find } from "@/server/store";
import { PROVIDERS, planned } from "./providers";

export function finderState(jobId?: string) {
  const jobs = all("searches");
  const active = (jobId ? find("searches", jobId) : undefined) ?? jobs.find((j) => j.status === "done");
  return {
    providers: PROVIDERS.map((p) => ({ id: p.id, name: p.name, description: p.description, requires: p.requires, caveats: p.caveats, configured: p.configured() })),
    planned: planned(),
    history: jobs.map((j) => ({ id: j.id, place: j.resolvedPlace ?? j.place, types: j.types, status: j.status, error: j.error, createdAt: j.createdAt, count: j.results.length, imported: j.results.filter((r) => r.importedLeadId).length })),
    active: active ?? null,
  };
}
export type FinderState = ReturnType<typeof finderState>;
