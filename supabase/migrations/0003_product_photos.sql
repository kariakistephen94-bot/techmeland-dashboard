-- ─────────────────────────────────────────────────────────────────────────────
-- Techmeland · 0003 · several photos per product
--
-- Run once in the Supabase SQL editor, after 0002_website.sql. Safe to re-run. No existing value is changed:
-- it adds an empty column and lets website_products() return it. `image` stays the main photo; `photos` holds the others.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

alter table public.products add column if not exists photos jsonb not null default '[]'::jsonb;

-- The returned columns change, so the function has to be replaced rather than updated.
drop function if exists public.website_products();
create function public.website_products()
returns table (
  slug text, name text, category text, summary text, description text, uses jsonb, specs jsonb,
  brand text, model text, warranty_months integer, price numeric, image text, photos jsonb
)
language sql stable security definer set search_path = ''
as $$
  select p.slug, p.name, p.category, p.summary, p.description, p.uses, p.specs, p.brand, p.model, p.warranty_months, p.price, p.image, p.photos
  from public.products p
  where p.status = 'active'
  order by p.position, p.id
$$;
revoke all on function public.website_products() from public, anon, authenticated;
grant execute on function public.website_products() to anon;

commit;

notify pgrst, 'reload schema'; -- so the API sees the change at once
