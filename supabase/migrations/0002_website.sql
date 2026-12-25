-- ─────────────────────────────────────────────────────────────────────────────
-- Techmeland · 0002 · public website
--
-- Run once in the Supabase SQL editor, after 0001_schema.sql. Safe to re-run. It only adds things: no existing
-- table, column or row is changed.
--
-- Lets the public website (hosted on Vercel) do exactly two things with the publishable key:
--   1. website_products()  read the public details of active products. Never cost, stock, supplier or SKU.
--   2. website_enquiry()   hand over one quote request or message. Needs a secret only the website's server has.
-- The tables stay closed: Row Level Security stays on, with no policies and no table grants.
--
-- AFTER running this, set the secret (website_enquiry refuses everything until you do). In a terminal:
--     openssl rand -hex 32                                  -> the secret. Goes in Vercel as WEBSITE_ENQUIRY_SECRET.
--     printf %s 'PASTE-THE-SECRET' | shasum -a 256          -> its hash (the 64 characters before the dash).
-- Then in the SQL editor, with the HASH, never the secret:
--     insert into private.website_secret (hash) values ('PASTE-THE-HASH')
--     on conflict (id) do update set hash = excluded.hash;
-- Run the same three steps again to change the secret.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

-- Private: not one of the schemas Supabase's API serves, and closed to the API roles as well.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- One row: the SHA-256 of the secret, in lower-case hex.
create table if not exists private.website_secret (
  id    boolean primary key default true check (id),
  hash  text not null check (hash ~ '^[0-9a-f]{64}$')
);

-- Accepted enquiries of the last day, for the limits. `visitor` is a keyed hash of the address, never the address.
create table if not exists private.website_requests (
  visitor  text not null,
  at       timestamptz not null default now()
);
create index if not exists website_requests_at_idx on private.website_requests (at);

alter table private.website_secret enable row level security;
alter table private.website_requests enable row level security;
revoke all on private.website_secret, private.website_requests from public, anon, authenticated;

create index if not exists activities_ref_idx on public.activities (ref);

-- 1. Catalogue ─────────────────────────────────────────────────────────────────
create or replace function public.website_products()
returns table (
  slug text, name text, category text, summary text, description text, uses jsonb, specs jsonb,
  brand text, model text, warranty_months integer, price numeric, image text
)
language sql stable security definer set search_path = ''
as $$
  select p.slug, p.name, p.category, p.summary, p.description, p.uses, p.specs, p.brand, p.model, p.warranty_months, p.price, p.image
  from public.products p
  where p.status = 'active'
  order by p.position, p.id
$$;

-- 2. Enquiries ─────────────────────────────────────────────────────────────────
-- Same rules as the dashboard's own webhook. Keep in sync with src/modules/crm/website.ts and src/modules/outbound/phone.ts.

-- A text field: control characters removed, trimmed, cut to length. Anything that isn't text becomes ''.
create or replace function private.website_text(e jsonb, field text, max_length integer)
returns text language sql immutable set search_path = ''
as $$
  select case when jsonb_typeof(e -> field) = 'string'
    then left(regexp_replace(regexp_replace(e ->> field, '[\x01-\x08\x0B\x0C\x0E-\x1F]', '', 'g'), '^\s+|\s+$', '', 'g'), max_length)
    else '' end
$$;

-- Digits with country code (Nigeria when none is given), or null when it can't be a phone number.
create or replace function private.website_phone(raw text)
returns text language plpgsql immutable set search_path = ''
as $$
declare d text := regexp_replace(raw, '[^0-9+]', '', 'g');
begin
  if d like '+%' then d := substr(d, 2);
  elsif d like '00%' then d := substr(d, 3);
  elsif d like '0%' then d := '234' || substr(d, 2);
  elsif length(d) between 1 and 10 then d := '234' || d;
  end if;
  return case when d ~ '^[1-9][0-9]{9,14}$' then d end;
end $$;

-- The last nine digits: enough to match "0803…" with "+234 803…".
create or replace function private.website_phone_key(raw text)
returns text language sql immutable set search_path = ''
as $$ select right(regexp_replace(raw, '[^0-9]', '', 'g'), 9) $$;

-- Answers {"ok":true} or {"ok":false,"reason":"refused"|"invalid"|"busy"}. It never says whether the person is already known.
-- Everything happens in one transaction: either all of it is saved, or none of it.
create or replace function public.website_enquiry(p_secret text, p_enquiry jsonb, p_visitor text default '')
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  per_visitor constant integer := 8;    -- accepted from one visitor in 10 minutes
  per_hour    constant integer := 100;  -- accepted from everyone in an hour
  v_kind text; v_ref text; v_name text; v_org text; v_email text; v_phone text; v_product text; v_message text; v_subject text;
  v_qty integer; v_item text; v_what text; v_company text; v_owner text;
  v_quote boolean; v_key text; v_visitor text := left(coalesce(p_visitor, ''), 64);
  t_type text; t_id text; t_converted text;
begin
  if not exists (
    select 1 from private.website_secret s where s.hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex')
  ) then
    return jsonb_build_object('ok', false, 'reason', 'refused');
  end if;

  v_kind    := p_enquiry ->> 'kind';
  v_ref     := private.website_text(p_enquiry, 'reference', 40);
  v_name    := private.website_text(p_enquiry, 'name', 120);
  v_org     := private.website_text(p_enquiry, 'organization', 160);
  v_email   := lower(private.website_text(p_enquiry, 'email', 160));
  v_phone   := private.website_text(p_enquiry, 'phone', 24);
  v_product := private.website_text(p_enquiry, 'product', 160);
  v_subject := private.website_text(p_enquiry, 'subject', 160);
  v_message := private.website_text(p_enquiry, case when p_enquiry ->> 'requirements' is null then 'message' else 'requirements' end, 2000);
  if p_enquiry ->> 'quantity' ~ '^[0-9]{1,6}$' and (p_enquiry ->> 'quantity')::integer between 1 and 100000 then
    v_qty := (p_enquiry ->> 'quantity')::integer;
  end if;
  if v_kind is null or v_kind not in ('quote', 'contact') or v_ref = '' or v_name = '' or v_email !~ '^\S+@\S+\.\S+$' then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  v_quote := v_kind = 'quote';

  -- One at a time, so two submissions at the same moment can't create the same lead twice or slip past the limits.
  perform pg_advisory_xact_lock(hashtext('techmeland.website_enquiry'));

  if exists (select 1 from public.activities a where a.ref = v_ref) then
    return jsonb_build_object('ok', true); -- the same request delivered twice
  end if;

  delete from private.website_requests r where r.at < now() - interval '1 day';
  if (select count(*) from private.website_requests r where r.at > now() - interval '1 hour') >= per_hour
     or (v_visitor <> '' and (select count(*) from private.website_requests r where r.visitor = v_visitor and r.at > now() - interval '10 minutes') >= per_visitor) then
    return jsonb_build_object('ok', false, 'reason', 'busy');
  end if;
  insert into private.website_requests (visitor) values (v_visitor);

  -- Someone we already know? Customers first, then leads; same email or phone first, then the same organisation.
  v_key := private.website_phone_key(v_phone);
  select c.id into t_id from public.customers c
    where lower(btrim(c.email)) = v_email or (length(v_key) >= 7 and private.website_phone_key(c.phone) = v_key)
    order by c.position, c.id limit 1;
  if t_id is null and v_org <> '' then
    select c.id into t_id from public.customers c where lower(btrim(c.name)) = lower(v_org) order by c.position, c.id limit 1;
  end if;
  if t_id is not null then
    t_type := 'customer';
  else
    select l.id, l.converted_customer_id into t_id, t_converted from public.leads l
      where lower(btrim(l.email)) = v_email or (length(v_key) >= 7 and private.website_phone_key(l.phone) = v_key)
      order by l.position, l.id limit 1;
    if t_id is null and v_org <> '' then
      select l.id, l.converted_customer_id into t_id, t_converted from public.leads l
        where lower(btrim(l.company)) = lower(v_org) order by l.position, l.id limit 1;
    end if;
    if t_converted is not null then
      t_type := 'customer'; t_id := t_converted;
    elsif t_id is not null then
      t_type := 'lead';
    end if;
  end if;

  select m.id into v_owner from public.team_members m where m.id = 'u_owner';

  if t_id is null then
    t_type := 'lead';
    t_id := 'l_' || left(replace(gen_random_uuid()::text, '-', ''), 20);
    v_company := coalesce(nullif(v_org, ''), v_name);
    if exists (select 1 from public.leads l where lower(btrim(l.company)) = lower(v_company)) then
      v_company := v_company || ' (' || v_email || ')';
    end if;
    -- `position` is the dashboard's list order: leads and tasks are added at the end, activities at the start.
    insert into public.leads (id, position, company, contact_name, email, phone, country, source, status, score, product_interest, owner_id, verified)
    values (
      t_id, (select coalesce(max(l.position), -1) + 1 from public.leads l), v_company, v_name, v_email,
      coalesce('+' || private.website_phone(v_phone), v_phone), 'Nigeria',
      case when v_quote then 'Website quote form' else 'Website contact form' end, 'new', case when v_quote then 80 else 60 end,
      coalesce((select p.category from public.products p where p.slug = v_product order by p.position, p.id limit 1), ''), v_owner, false
    );
  elsif t_type = 'lead' then
    update public.leads l set status = 'new' where l.id = t_id and l.status = 'unqualified';
  end if;

  v_item := case v_product when 'multiple' then 'Several products' when 'other' then 'Something not listed'
    else private.website_text(p_enquiry, 'productName', 160) end;
  v_what := case when v_quote then coalesce(v_qty, 1) || ' × ' || v_item else coalesce(nullif(v_subject, ''), 'General enquiry') end;

  insert into public.activities (id, position, type, entity_type, entity_id, title, body, by, ref)
  values (
    'a_' || left(replace(gen_random_uuid()::text, '-', ''), 20), (select coalesce(min(a.position), 0) - 1 from public.activities a),
    'enquiry', t_type, t_id,
    case when v_quote then 'Quote requested on the website: ' else 'Message from the website: ' end || v_what,
    concat_ws(E'\n', nullif(v_message, ''),
      'From ' || concat_ws(', ', v_name, nullif(v_org, ''), v_email, nullif(v_phone, '')) || '. Reference ' || v_ref || '.'),
    'system', v_ref
  );
  insert into public.tasks (id, position, title, entity_type, entity_id, due_at, owner_id)
  values (
    'k_' || left(replace(gen_random_uuid()::text, '-', ''), 20), (select coalesce(max(k.position), -1) + 1 from public.tasks k),
    case when v_quote then 'Send ' || v_name || ' a price for ' || v_what else 'Reply to ' || v_name || ': ' || v_what end,
    t_type, t_id, (now() at time zone 'Africa/Lagos')::date, v_owner
  );
  return jsonb_build_object('ok', true);
end $$;

-- Who may call what. Supabase grants new functions to its API roles by default, so those are named here too.
revoke all on function private.website_text(jsonb, text, integer), private.website_phone(text), private.website_phone_key(text) from public, anon, authenticated;
revoke all on function public.website_products(), public.website_enquiry(text, jsonb, text) from public, anon, authenticated;
grant execute on function public.website_products(), public.website_enquiry(text, jsonb, text) to anon;

commit;

notify pgrst, 'reload schema'; -- so the API sees the new functions at once
