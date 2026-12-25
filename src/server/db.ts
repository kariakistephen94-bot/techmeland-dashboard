import type { Collections } from "./types";

/**
 * Supabase backing for the store (used when SUPABASE_URL and SUPABASE_SECRET_KEY are set).
 *
 * The store's interface is synchronous (all/find/insert/update/remove), so this keeps a snapshot of every table in
 * memory: it is loaded from Supabase at server start (src/instrumentation.ts), reads come from it, and each write
 * updates it at once and is then written to Supabase in order, one at a time. If a write is refused, the snapshot is
 * reloaded from Supabase so the app never shows data the database doesn't hold. The snapshot also reloads every 30 s
 * when no writes are pending, so edits made in the Supabase dashboard show up.
 *
 * This assumes one long-running server process (next start, or a VPS/container), which the WhatsApp gateway needs
 * anyway. It is not designed for serverless hosts with many short-lived instances.
 *
 * Talks to Supabase's REST API (PostgREST) with fetch; no client library needed. No "server-only" import here:
 * instrumentation.ts loads this file outside the React server bundle. The secret key is only read from
 * process.env on the server and never reaches the browser.
 */
type Name = keyof Collections;
type Row = Record<string, unknown>;

/** Collection → table. Keep in sync with scripts/export-seed-sql.mjs and supabase/migrations. */
export const TABLES: Record<Name, string> = {
  team: "team_members", suppliers: "suppliers", products: "products", inventory: "inventory_transactions",
  leads: "leads", customers: "customers", opportunities: "opportunities", quotations: "quotations", orders: "orders",
  activities: "activities", tasks: "tasks", campaigns: "campaigns", messages: "messages", optouts: "opt_outs",
  statusevents: "status_events", templates: "templates", emailaccounts: "email_accounts", searches: "lead_searches",
};
const NAMES = Object.keys(TABLES) as Name[];
const PAGE = 1000;
const REFRESH_MS = 30_000;

type DbState = {
  data: Partial<Record<Name, Row[]>>;
  bounds: Partial<Record<Name, { min: number; max: number }>>;
  ready: boolean;
  loading?: Promise<boolean>;
  queue: Promise<void>;
  pending: number;
  writes: number;
  needsReload: boolean;
  /** A write failed and the snapshot hasn't been reloaded since, so it may hold rows the database doesn't. */
  stale: boolean;
  failures: number;
  ownerChecked?: boolean;
  loadedAt?: string;
  lastError?: { at: string; message: string };
  timer?: ReturnType<typeof setInterval>;
};

/** The secret key (sb_secret_…). The legacy service_role name still works for older setups. */
const secretKey = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
export const dbConfigured = () => Boolean(process.env.SUPABASE_URL && secretKey());

const g = globalThis as unknown as { __tmDb?: DbState };
function state(): DbState {
  return (g.__tmDb ??= {
    data: {}, bounds: {}, ready: false, queue: Promise.resolve(), pending: 0, writes: 0, needsReload: false, stale: false, failures: 0,
  });
}

type RestError = { message: string; code?: string; hint?: string | null };

/** One PostgREST call. Returns parsed JSON (or null) and never throws on HTTP errors, only on network failure. */
async function rest(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<{ data: unknown; error: RestError | null }> {
  const key = secretKey()!;
  if (key.startsWith("sb_publishable_")) throw new Error("SUPABASE_SECRET_KEY holds a publishable key. Use the secret key (sb_secret_…).");
  const res = await fetch(`${process.env.SUPABASE_URL!.replace(/\/+$/, "")}/rest/v1/${path}`, {
    method,
    // New sb_secret_ keys are not JWTs: they go in the apikey header only. Legacy service_role JWTs also need the bearer.
    headers: { apikey: key, ...(key.startsWith("sb_") ? {} : { authorization: `Bearer ${key}` }), "content-type": "application/json", prefer: "return=minimal" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  const json = text ? (JSON.parse(text) as unknown) : null;
  if (res.ok) return { data: json, error: null };
  const e = (json ?? {}) as Partial<RestError>;
  return { data: null, error: { message: e.message ?? `HTTP ${res.status}`, code: e.code ?? String(res.status), hint: e.hint } };
}
const inList = (ids: string[]) => `(${ids.map((i) => `"${i.replace(/["\\]/g, "")}"`).join(",")})`;

// camelCase (app) ↔ snake_case (database), top-level keys only; nested jsonb is stored exactly as the app wrote it.
const snake = (k: string) => k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
const camel = (k: string) => k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
// Postgres returns timestamptz as "…+00:00"; the app writes and compares "…Z". Dates ("2026-12-31") pass through.
const PG_TS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?\+00:00$/;

function fromDb(row: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(row)) {
    if (k === "position") continue;
    out[camel(k)] = typeof v === "string" && PG_TS.test(v) ? new Date(v).toISOString() : v;
  }
  return out;
}
function toDb(obj: Row, { nullUndefined = false } = {}): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) { if (nullUndefined) out[snake(k)] = null; continue; }
    out[snake(k)] = v;
  }
  return out;
}

async function loadTable(name: Name): Promise<Row[]> {
  const rows: Row[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await rest("GET", `${TABLES[name]}?select=*&order=position.asc,id.asc&limit=${PAGE}&offset=${offset}`);
    if (error) throw new Error(`${TABLES[name]}: ${error.message}${error.hint ? ` (${error.hint})` : ""}`);
    const page = data as Row[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

/** The signed-in owner's team record. Everything the owner does is recorded against it. */
export const OWNER_ID = "u_owner";

/** Load every table into the snapshot. Skipped (returns false) if writes happened meanwhile; the next refresh retries. */
export function hydrate(): Promise<boolean> {
  const s = state();
  if (s.loading) return s.loading;
  const before = s.writes;
  s.loading = (async () => {
    try {
      const loaded = await Promise.all(NAMES.map(async (n) => [n, await loadTable(n)] as const));
      if (s.writes !== before || s.pending > 0) return false;
      for (const [n, rows] of loaded) {
        s.data[n] = rows.map(fromDb);
        s.bounds[n] = { min: rows.length ? Number(rows[0].position) : 0, max: rows.length ? Number(rows[rows.length - 1].position) : -1 };
      }
      s.ready = true;
      s.stale = false;
      s.loadedAt = new Date().toISOString();
      if (!s.ownerChecked) {
        s.ownerChecked = true; // once per process, so a refused insert can't loop through reloads
        if (!s.data.team!.some((t) => t.id === OWNER_ID)) dbInsert("team", { id: OWNER_ID, name: "Owner", role: "Owner", email: process.env.ADMIN_EMAIL ?? "" }, false);
      }
      return true;
    } finally {
      s.loading = undefined;
    }
  })();
  return s.loading;
}

/** Called once at server start. Loads the snapshot and starts the background refresh. */
export async function initDb() {
  if (!dbConfigured()) return;
  const s = state();
  try {
    await hydrate();
    console.log(`[db] Supabase connected: ${NAMES.reduce((n, k) => n + (s.data[k]?.length ?? 0), 0)} rows loaded`);
  } catch (e) {
    s.lastError = { at: new Date().toISOString(), message: (e as Error).message };
    console.error("[db] Could not load from Supabase:", (e as Error).message,
      "\n     Check SUPABASE_URL / SUPABASE_SECRET_KEY and that supabase/migrations/0001_schema.sql has been run.");
  }
  s.timer ??= setInterval(() => {
    if (s.pending === 0) hydrate().catch((e) => console.error("[db] refresh failed:", (e as Error).message));
  }, REFRESH_MS);
  s.timer.unref?.();
}

function rows(name: Name): Row[] {
  const s = state();
  if (!s.ready) {
    hydrate().catch(() => {}); // try again in the background so the next request can succeed
    throw new Error(`The database isn't loaded yet${s.lastError ? `: ${s.lastError.message}` : ""}. Try again in a moment.`);
  }
  return (s.data[name] ??= []);
}

// Writes ─────────────────────────────────────────────────────────────────────
type Op = () => Promise<{ error: RestError | null }>;

function enqueue(label: string, op: Op) {
  const s = state();
  s.writes++; s.pending++;
  s.queue = s.queue
    .then(async () => {
      for (let attempt = 1; ; attempt++) {
        const { error } = await op().catch((e: Error) => ({ error: { message: e.message, code: "NETWORK" } as RestError }));
        if (!error) return;
        // Constraint/permission errors (Postgres class 23 / 42) won't fix themselves; network blips might.
        const permanent = /^(23|42|PGRST|4\d\d$)/.test(error.code ?? "");
        if (permanent || attempt >= 3) throw new Error(`${error.message}${error.code ? ` [${error.code}]` : ""}`);
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    })
    .catch((e: Error) => {
      s.lastError = { at: new Date().toISOString(), message: `${label}: ${e.message}` };
      s.needsReload = true;
      s.stale = true;
      s.failures++;
      console.error(`[db] write failed (${label}): ${e.message}. Reloading from Supabase.`);
    })
    .finally(() => {
      s.pending--;
      if (s.pending === 0 && s.needsReload) {
        s.needsReload = false;
        s.writes++; // invalidate any load already in flight
        hydrate().catch((e) => console.error("[db] reload failed:", (e as Error).message));
      }
    });
}

/** Waits for the writes made so far. Returns the reason if Supabase refused any of them, otherwise null. */
export async function confirmWrites(): Promise<string | null> {
  if (!dbConfigured()) return null;
  const s = state(), before = s.failures;
  await s.queue;
  if (s.failures === before) return null;
  await s.loading?.catch(() => {}); // show what the database really holds
  return s.lastError?.message ?? "Unknown error";
}

/**
 * False while the snapshot can't be trusted after a failed write. Webhooks check this first and ask the sender to retry:
 * otherwise a message that only reached memory would look "already stored" on the retry, and be lost.
 */
export async function dbTrusted(): Promise<boolean> {
  const s = state();
  if (!dbConfigured() || !s.stale) return true;
  await s.queue;
  await hydrate().catch(() => {});
  return !state().stale;
}

/** Resolves once every write made so far has reached Supabase (or failed and been logged). */
export const dbSettled = () => state().queue;

export function dbAll<K extends Name>(name: K): Collections[K][] {
  return rows(name) as unknown as Collections[K][];
}

export function dbInsert<K extends Name>(name: K, row: Collections[K], prepend: boolean) {
  const s = state();
  const current = rows(name);
  const b = (s.bounds[name] ??= { min: 0, max: -1 });
  const position = prepend ? --b.min : ++b.max;
  s.data[name] = prepend ? [row as unknown as Row, ...current] : [...current, row as unknown as Row];
  const id = (row as { id: string }).id;
  enqueue(`insert ${TABLES[name]}/${id}`, () => rest("POST", TABLES[name], { ...toDb(row as unknown as Row), position }));
}

export function dbUpdate<K extends Name>(name: K, id: string, patch: Partial<Collections[K]>): Collections[K] {
  const s = state();
  let out: Row | undefined;
  s.data[name] = rows(name).map((r) => (r.id === id ? (out = { ...r, ...(patch as Row) }) : r));
  if (!out) throw new Error(`${name}/${id} not found`);
  const values = toDb(patch as Row, { nullUndefined: true });
  delete values.id;
  if (Object.keys(values).length) enqueue(`update ${TABLES[name]}/${id}`, () => rest("PATCH", `${TABLES[name]}?id=eq.${encodeURIComponent(id)}`, values));
  return out as unknown as Collections[K];
}

export function dbRemove<K extends Name>(name: K, id: string) {
  const s = state();
  s.data[name] = rows(name).filter((r) => r.id !== id);
  enqueue(`delete ${TABLES[name]}/${id}`, () => rest("DELETE", `${TABLES[name]}?id=eq.${encodeURIComponent(id)}`));
}

export function dbTrim<K extends Name>(name: K, max: number) {
  const s = state();
  const current = rows(name);
  if (current.length <= max) return;
  const drop = current.slice(max).map((r) => r.id as string);
  s.data[name] = current.slice(0, max);
  for (let i = 0; i < drop.length; i += 200) {
    const ids = drop.slice(i, i + 200);
    enqueue(`trim ${TABLES[name]}`, () => rest("DELETE", `${TABLES[name]}?id=in.${encodeURIComponent(inList(ids))}`));
  }
}

/** For the health check: never includes keys or row data. */
export function dbHealth() {
  if (!dbConfigured()) return { storage: "json" as const };
  const s = state();
  return {
    storage: "supabase" as const, loaded: s.ready, loadedAt: s.loadedAt ?? null, pendingWrites: s.pending,
    lastError: s.lastError ?? null,
    rows: Object.fromEntries(NAMES.map((n) => [TABLES[n], s.data[n]?.length ?? 0])),
  };
}
