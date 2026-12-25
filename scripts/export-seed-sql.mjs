// Writes supabase/seed_demo.sql from the current data/*.json files, so the demo workspace (and any edits
// you made in the UI while running on JSON) can be loaded into Supabase by pasting one file into the SQL editor.
// Usage: npm run db:seed-sql
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
// Collection → table, in foreign-key order. Keep in sync with TABLES in src/server/db.ts.
const TABLES = [
  ["team", "team_members"], ["suppliers", "suppliers"], ["products", "products"], ["inventory", "inventory_transactions"],
  ["leads", "leads"], ["customers", "customers"], ["opportunities", "opportunities"], ["quotations", "quotations"],
  ["orders", "orders"], ["activities", "activities"], ["tasks", "tasks"], ["campaigns", "campaigns"],
  ["messages", "messages"], ["optouts", "opt_outs"], ["statusevents", "status_events"], ["templates", "templates"],
  ["emailaccounts", "email_accounts"], ["searches", "lead_searches"],
];
const snake = (k) => k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const lit = (v) =>
  v === undefined ? "default" : v === null ? "null" : typeof v === "boolean" || typeof v === "number" ? String(v)
  : typeof v === "object" ? `${q(JSON.stringify(v))}::jsonb` : q(v);

let out = `-- Techmeland · demo data (generated ${new Date().toISOString()} by npm run db:seed-sql from data/*.json)
-- Run AFTER migrations/0001_schema.sql. Fictional workspace: product names and photos are the real catalogue;
-- prices, stock, customers, orders and campaigns are invented.
-- Non-destructive: rows whose id already exists are skipped (on conflict do nothing).
begin;
`;
let total = 0;
for (const [name, table] of TABLES) {
  const file = join(root, "data", `${name}.json`);
  if (!existsSync(file)) continue;
  const rows = JSON.parse(readFileSync(file, "utf8"));
  if (!rows.length) continue;
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const cols = ["position", ...keys.map(snake)];
  out += `\n-- ${table} (${rows.length})\ninsert into public.${table} (${cols.join(", ")}) values\n`;
  out += rows.map((r, i) => `  (${[i, ...keys.map((k) => lit(r[k]))].join(", ")})`).join(",\n");
  out += `\non conflict (id) do nothing;\n`;
  total += rows.length;
}
out += "\ncommit;\n";
writeFileSync(join(root, "supabase", "seed_demo.sql"), out);
console.log(`supabase/seed_demo.sql: ${total} rows`);
