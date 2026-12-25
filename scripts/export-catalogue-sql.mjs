// Writes supabase/catalogue.sql: the real parts of the catalogue only (names, categories, descriptions, uses, photos).
// Prices, costs, stock, suppliers, brands, models, specs and warranties in data/products.json are invented for the demo, so
// they are left blank. SKUs are kept as internal codes. Rows that already exist are skipped.
import { readFileSync, writeFileSync } from "node:fs";
const rows = JSON.parse(readFileSync(new URL("../data/products.json", import.meta.url), "utf8")).map((p, i) => ({
  id: p.id, position: i, slug: p.slug, name: p.name, sku: p.sku, category: p.category, summary: p.summary, description: p.description,
  uses: p.uses, image: p.image,
}));
const q = (v) => (typeof v === "number" ? v : `'${(typeof v === "string" ? v : JSON.stringify(v)).replace(/'/g, "''")}'`);
const cols = Object.keys(rows[0]);
writeFileSync(new URL("../supabase/catalogue.sql", import.meta.url), `-- Techmeland · real catalogue without demo values (npm run db:catalogue-sql). Run after 0001_schema.sql.\ninsert into public.products (${cols.join(", ")}) values\n${rows.map((r) => `  (${cols.map((c) => q(r[c])).join(", ")})`).join(",\n")}\non conflict (id) do nothing;\n`);
console.log(`${rows.length} products written`);
