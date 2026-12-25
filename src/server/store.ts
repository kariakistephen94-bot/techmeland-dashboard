import "server-only";
import { readFileSync, writeFileSync, renameSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Collections, Activity, EntityType } from "./types";
import { dbConfigured, confirmWrites, OWNER_ID, dbAll, dbInsert, dbUpdate, dbRemove, dbTrim } from "./db";

/**
 * The only module that touches storage. Two backends behind one synchronous interface:
 *  - Supabase, when SUPABASE_URL and SUPABASE_SECRET_KEY are set (see src/server/db.ts).
 *  - Otherwise the demo JSON files in data/: reads cached in memory, writes atomic (temp file + rename).
 *    `npm run demo:reset` regenerates them.
 * The modules above this don't know which one is in use.
 */
const DIR = join(process.cwd(), "data");
type Name = keyof Collections;
// Cached per file with its modified time, so `npm run demo:reset` or a hand edit of data/ shows up without a restart.
const g = globalThis as unknown as { __tmStore?: Record<string, { rows: unknown[]; mtime: number }> };
const cache = (g.__tmStore ??= {});

export function all<K extends Name>(name: K): Collections[K][] {
  if (dbConfigured()) return dbAll(name);
  const file = join(DIR, `${name}.json`);
  const mtime = statSync(file).mtimeMs;
  if (!cache[name] || cache[name].mtime !== mtime) cache[name] = { rows: JSON.parse(readFileSync(file, "utf8")) as unknown[], mtime };
  return cache[name].rows as Collections[K][];
}

function save<K extends Name>(name: K, rows: Collections[K][]) {
  const file = join(DIR, `${name}.json`);
  writeFileSync(file + ".tmp", JSON.stringify(rows, null, 2) + "\n");
  renameSync(file + ".tmp", file);
  cache[name] = { rows, mtime: statSync(file).mtimeMs };
}

export const find = <K extends Name>(name: K, id: string) => all(name).find((r) => (r as { id: string }).id === id);

export function insert<K extends Name>(name: K, row: Collections[K], { prepend = false } = {}) {
  if (dbConfigured()) { dbInsert(name, row, prepend); return row; }
  save(name, prepend ? [row, ...all(name)] : [...all(name), row]);
  return row;
}

export function update<K extends Name>(name: K, id: string, patch: Partial<Collections[K]>) {
  if (dbConfigured()) return dbUpdate(name, id, patch);
  let out: Collections[K] | undefined;
  save(name, all(name).map((r) => ((r as { id: string }).id === id ? (out = { ...r, ...patch }) : r)));
  if (!out) throw new Error(`${name}/${id} not found`);
  return out;
}

export function remove<K extends Name>(name: K, id: string) {
  if (dbConfigured()) return dbRemove(name, id);
  save(name, all(name).filter((r) => (r as { id: string }).id !== id));
}

/** Keep only the first `max` rows (used for capped history like search jobs). */
export function trim<K extends Name>(name: K, max: number) {
  if (dbConfigured()) return dbTrim(name, max);
  if (all(name).length > max) save(name, all(name).slice(0, max));
}

export const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** There is one owner login, so every action is recorded as the owner (the head of sales in the demo files). */
export const CURRENT_USER = dbConfigured() ? OWNER_ID : "u_chidi";

export function log(entityType: EntityType, entityId: string, type: string, title: string, body?: string) {
  const a: Activity = { id: newId("a"), type, entityType, entityId, title, body, at: new Date().toISOString(), by: CURRENT_USER };
  insert("activities", a, { prepend: true });
}

/** True only when running on the fictional JSON files in data/. */
export const isDemo = () => !dbConfigured();

/** Return an action's success only once the database has accepted its writes, so the UI never confirms a save that was lost. */
export async function saved<T extends { ok: true }>(result: T): Promise<T | { ok: false; error: string }> {
  const problem = await confirmWrites();
  if (!problem) return result;
  console.error("[save]", problem);
  return { ok: false, error: "The database didn't accept this change, so it wasn't saved. Check your connection and try again." };
}

/** Await in routes whose caller must know the write landed (e.g. gateway webhooks, which retry on failure). */
export { dbSettled as settled, dbTrusted, confirmWrites } from "./db";
