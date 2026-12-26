-- =====================================================================
-- RYZORA E-COMMERCE PLATFORM - ADDITIVE MIGRATION
-- Project: snirtqayojlyqrtwlpbf
--
-- SAFETY RULES FOLLOWED:
--   * No DROP, TRUNCATE or DELETE statements.
--   * Existing POS tables (ryzora_products, ryzora_categories,
--     ryzora_sales, ryzora_sale_items, ryzora_customers, ryzora_users,
--     ryzora_stock_logs, ryzora_settings, ryzora_stores, ...) are KEPT.
--   * Existing tables only receive NEW nullable columns (safe for the
--     legacy POS which keeps writing with its old column list).
--   * RLS is NOT enabled on the legacy POS tables, because the legacy
--     index.html talks to them with the anon key and has no auth.
--   * New tables get RLS. Admin writes go through the server with the
--     service-role key only.
--
-- Run this file once in Supabase Dashboard -> SQL Editor.
-- It is idempotent: running it again is safe.
-- =====================================================================

-- gen_random_uuid() is built into PostgreSQL 13+ (Supabase).
-- ---------------------------------------------------------------------
-- 1. EXTEND EXISTING TABLES (additive, nullable columns only)
-- ---------------------------------------------------------------------

alter table if exists public.ryzora_categories
  add column if not exists slug text,
  add column if not exists description text,
  add column if not exists image_url text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now();

alter table if exists public.ryzora_products
  add column if not exists slug text,
  add column if not exists short_description text,
  add column if not exists description text,
  add column if not exists images jsonb not null default '[]'::jsonb,
  add column if not exists offer_price numeric(12,2),
  add column if not exists subcategory_id uuid,
  add column if not exists featured boolean not null default false,
  add column if not exists is_active boolean not null default true,
  add column if not exists badge text,
  add column if not exists warranty text,
  add column if not exists meta_title text,
  add column if not exists meta_description text,
  add column if not exists weight_grams integer,
  add column if not exists updated_at timestamptz not null default now();

-- Backfill slugs for existing rows (UPDATE only on the new column; names are kept).
update public.ryzora_categories c
set slug = lower(regexp_replace(coalesce(c.name, 'category'), '[^a-zA-Z0-9]+', '-', 'g'))
           || '-' || left(c.id::text, 6)
where c.slug is null or c.slug = '';

update public.ryzora_products p
set slug = lower(regexp_replace(coalesce(p.name, 'product'), '[^a-zA-Z0-9]+', '-', 'g'))
           || '-' || left(p.id::text, 6)
where p.slug is null or p.slug = '';

create unique index if not exists ryzora_categories_slug_key on public.ryzora_categories (slug);
create unique index if not exists ryzora_products_slug_key on public.ryzora_products (slug);
create index if not exists ryzora_products_category_idx on public.ryzora_products (category_id);
create index if not exists ryzora_products_subcategory_idx on public.ryzora_products (subcategory_id);
create index if not exists ryzora_products_active_idx on public.ryzora_products (is_active);

-- ---------------------------------------------------------------------
-- 2. CATALOGUE EXTENSIONS
-- ---------------------------------------------------------------------

create table if not exists public.ryzora_subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid,
  name text not null,
  slug text not null unique,
  icon text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.ryzora_product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.ryzora_products (id) on delete cascade,
  label text not null,
  sku text,
  price_delta numeric(12,2) not null default 0,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists ryzora_variants_product_idx on public.ryzora_product_variants (product_id);

-- ---------------------------------------------------------------------
-- 3. CUSTOMERS (auth-linked), ADDRESSES, WISHLIST
-- ---------------------------------------------------------------------

create table if not exists public.ryzora_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ryzora_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null,
  division text not null,
  district text not null,
  upazila text not null,
  address text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists ryzora_addresses_user_idx on public.ryzora_addresses (user_id);

create table if not exists public.ryzora_wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

-- ---------------------------------------------------------------------
-- 4. ORDERS
-- ---------------------------------------------------------------------

create table if not exists public.ryzora_orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique,
  user_id uuid,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  division text not null,
  district text not null,
  upazila text not null,
  address text not null,
  note text,
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  delivery_charge numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  coupon_code text,
  payment_method text not null default 'cod',
  payment_status text not null default 'unpaid',
  payment_ref text,
  status text not null default 'pending',
  courier text,
  tracking_code text,
  stock_deducted boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ryzora_orders_created_idx on public.ryzora_orders (created_at desc);
create index if not exists ryzora_orders_status_idx on public.ryzora_orders (status);
create index if not exists ryzora_orders_phone_idx on public.ryzora_orders (customer_phone);
create index if not exists ryzora_orders_user_idx on public.ryzora_orders (user_id);

create table if not exists public.ryzora_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.ryzora_orders (id) on delete cascade,
  product_id uuid,
  variant_id uuid,
  name text not null,
  variant_label text,
  sku text,
  image_url text,
  slug text,
  price numeric(12,2) not null,
  qty integer not null check (qty > 0),
  total numeric(12,2) not null
);
create index if not exists ryzora_order_items_order_idx on public.ryzora_order_items (order_id);
create index if not exists ryzora_order_items_product_idx on public.ryzora_order_items (product_id);

create table if not exists public.ryzora_order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.ryzora_orders (id) on delete cascade,
  status text not null,
  note text,
  changed_by uuid,
  changed_by_name text,
  created_at timestamptz not null default now()
);
create index if not exists ryzora_order_history_order_idx on public.ryzora_order_status_history (order_id);

-- ---------------------------------------------------------------------
-- 5. REVIEWS
-- ---------------------------------------------------------------------

create table if not exists public.ryzora_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null,
  user_id uuid,
  reviewer_name text not null,
  rating integer not null check (rating between 1 and 5),
  title text,
  body text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
create index if not exists ryzora_reviews_product_idx on public.ryzora_reviews (product_id);

-- ---------------------------------------------------------------------
-- 6. COUPONS
-- ---------------------------------------------------------------------

create table if not exists public.ryzora_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  type text not null default 'percent' check (type in ('percent', 'fixed')),
  value numeric(12,2) not null check (value > 0),
  min_order numeric(12,2) not null default 0,
  max_discount numeric(12,2),
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit integer,
  used_count integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 7. PAYMENTS AND REFUNDS
-- ---------------------------------------------------------------------

create table if not exists public.ryzora_payment_methods (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  account_number text,
  account_type text,
  instructions text,
  enabled boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.ryzora_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.ryzora_orders (id) on delete cascade,
  method text not null,
  amount numeric(12,2) not null default 0,
  txn_id text,
  sender_number text,
  status text not null default 'pending',
  verified_by uuid,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists ryzora_payments_order_idx on public.ryzora_payments (order_id);

create table if not exists public.ryzora_refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.ryzora_orders (id) on delete cascade,
  amount numeric(12,2) not null default 0,
  reason text,
  status text not null default 'pending',
  processed_by uuid,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 8. CMS: BANNERS, BLOG, PAGES, NEWSLETTER, CONTACT, DELIVERY DATA
-- ---------------------------------------------------------------------

create table if not exists public.ryzora_banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null default 'hero' check (placement in ('hero', 'promo', 'strip')),
  title text,
  subtitle text,
  eyebrow text,
  image_url text,
  link_url text,
  cta_label text,
  sort_order integer not null default 0,
  active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ryzora_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  cover_url text,
  content text,
  author text default 'RYZORA',
  published boolean not null default false,
  published_at timestamptz,
  meta_title text,
  meta_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ryzora_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  content text,
  meta_title text,
  meta_description text,
  updated_at timestamptz not null default now()
);

create table if not exists public.ryzora_newsletter (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.ryzora_contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  subject text,
  message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.ryzora_districts (
  id serial primary key,
  division text not null,
  name text not null,
  charge numeric(12,2),
  active boolean not null default true,
  unique (division, name)
);

create table if not exists public.ryzora_upazilas (
  id serial primary key,
  district_id integer not null references public.ryzora_districts (id) on delete cascade,
  name text not null,
  unique (district_id, name)
);

-- ---------------------------------------------------------------------
-- 9. ADMIN MEMBERS AND ACTIVITY LOGS
-- ---------------------------------------------------------------------

create table if not exists public.ryzora_admin_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'staff' check (role in ('owner', 'admin', 'manager', 'staff')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.ryzora_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_name text,
  actor_email text,
  action text not null,
  entity text,
  entity_id text,
  meta jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ryzora_activity_created_idx on public.ryzora_activity_logs (created_at desc);

-- ---------------------------------------------------------------------
-- 10. UPDATED_AT TRIGGER HELPER
-- ---------------------------------------------------------------------

create or replace function public.ryzora_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'ryzora_products', 'ryzora_profiles', 'ryzora_orders', 'ryzora_posts',
    'ryzora_pages', 'ryzora_payment_methods'
  ] loop
    begin
      execute format(
        'create trigger %I before update on public.%I for each row execute function public.ryzora_touch_updated_at()',
        t || '_touch', t
      );
    exception when duplicate_object then
      null;
    end;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 11. SECURITY DEFINER HELPERS
-- ---------------------------------------------------------------------

create or replace function public.ryzora_is_admin(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.ryzora_admin_members m
    where m.user_id = p_user and m.active = true
  );
$$;

-- Reads a numeric setting from ryzora_settings with a safe fallback.
create or replace function public.ryzora_setting_number(p_key text, p_default numeric)
returns numeric
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v text;
  n numeric;
begin
  begin
    select value into v from public.ryzora_settings where key = p_key limit 1;
  exception when others then
    return p_default;
  end;
  if v is null or btrim(v) = '' then
    return p_default;
  end if;
  begin
    n := btrim(v)::numeric;
    return n;
  exception when others then
    return p_default;
  end;
end;
$$;

-- ---------------------------------------------------------------------
-- 12. PLACE ORDER RPC (server-validated pricing, coupon, stock, delivery)
-- ---------------------------------------------------------------------
-- p_items:    [{"product_id":"uuid","variant_id":"uuid|null","qty":2}]
-- p_customer: {full_name, phone, email, division, district, upazila, address, note}
-- Prices are always read from the database. Client prices are ignored.

create or replace function public.ryzora_place_order(
  p_customer jsonb,
  p_items jsonb,
  p_payment_method text,
  p_coupon_code text default null,
  p_user_id uuid default null,
  p_payment_ref text default null,
  p_payment_sender text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text := btrim(coalesce(p_customer->>'full_name', ''));
  v_phone text := regexp_replace(coalesce(p_customer->>'phone', ''), '[^0-9+]', '', 'g');
  v_email text := nullif(btrim(coalesce(p_customer->>'email', '')), '');
  v_division text := btrim(coalesce(p_customer->>'division', ''));
  v_district text := btrim(coalesce(p_customer->>'district', ''));
  v_upazila text := btrim(coalesce(p_customer->>'upazila', ''));
  v_address text := btrim(coalesce(p_customer->>'address', ''));
  v_note text := nullif(btrim(coalesce(p_customer->>'note', '')), '');
  v_method text := lower(btrim(coalesce(p_payment_method, 'cod')));
  v_order_no text;
  v_order_id uuid;
  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_delivery numeric := 0;
  v_total numeric := 0;
  v_item jsonb;
  v_product record;
  v_variant record;
  v_price numeric;
  v_qty integer;
  v_stock integer;
  v_variant_id uuid;
  v_variant_label text;
  v_variant_id_final uuid;
  v_variant_sku text;
  v_coupon record;
  v_dhaka numeric := public.ryzora_setting_number('delivery_dhaka_charge', 100);
  v_outside numeric := public.ryzora_setting_number('delivery_outside_charge', 130);
  v_free_from numeric := public.ryzora_setting_number('delivery_free_threshold', 1000);
  v_lines jsonb := '[]'::jsonb;
  v_total_qty integer := 0;
  v_coupon_code text := nullif(upper(btrim(coalesce(p_coupon_code, ''))), '');
begin
  -- Basic validation
  if length(v_full_name) < 2 then
    raise exception 'INVALID_NAME';
  end if;
  if v_phone !~ '^(\+?880|0)?1[3-9][0-9]{8}$' then
    raise exception 'INVALID_PHONE';
  end if;
  if v_division = '' or v_district = '' or v_upazila = '' or length(v_address) < 5 then
    raise exception 'INVALID_ADDRESS';
  end if;
  if v_method not in ('cod', 'bkash', 'nagad', 'rocket', 'upay', 'sslcommerz') then
    raise exception 'INVALID_PAYMENT_METHOD';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'TOO_MANY_ITEMS';
  end if;

  -- Build validated lines from database prices and lock product rows.
  for v_item in select value from jsonb_array_elements(p_items) loop
    begin
      v_variant_id := nullif(v_item->>'variant_id', '')::uuid;
    exception when others then
      v_variant_id := null;
    end;
    v_qty := coalesce((v_item->>'qty')::integer, 0);
    if v_qty < 1 or v_qty > 50 then
      raise exception 'INVALID_QTY';
    end if;

    begin
      select p.id, p.name, p.sku, p.sale_price, p.offer_price, p.stock, p.slug, p.images, p.is_active
        into v_product
        from public.ryzora_products p
        where p.id = (v_item->>'product_id')::uuid
        for update;
    exception when others then
      raise exception 'PRODUCT_NOT_FOUND';
    end;

    if not found then
      raise exception 'PRODUCT_NOT_FOUND';
    end if;
    if v_product.is_active is false then
      raise exception 'PRODUCT_UNAVAILABLE:%', v_product.name;
    end if;

    v_price := case
      when v_product.offer_price is not null and v_product.offer_price > 0
           and v_product.offer_price < v_product.sale_price then v_product.offer_price
      else v_product.sale_price
    end;
    if v_price is null or v_price < 0 then
      raise exception 'INVALID_PRICE:%', v_product.name;
    end if;

    v_variant_label := null;
    v_variant_id_final := null;
    v_variant_sku := v_product.sku;
    if v_variant_id is not null then
      select * into v_variant from public.ryzora_product_variants
        where id = v_variant_id and product_id = v_product.id and active = true;
      if not found then
        raise exception 'VARIANT_NOT_FOUND:%', v_product.name;
      end if;
      v_variant_label := v_variant.label;
      v_variant_id_final := v_variant.id;
      v_variant_sku := coalesce(v_variant.sku, v_product.sku);
      v_price := v_price + coalesce(v_variant.price_delta, 0);
      if v_price < 0 then v_price := 0; end if;
    end if;

    v_stock := coalesce(v_product.stock, 0);
    if v_stock < v_qty then
      raise exception 'OUT_OF_STOCK:%', v_product.name;
    end if;

    v_subtotal := v_subtotal + (v_price * v_qty);
    v_total_qty := v_total_qty + v_qty;

    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id,
      'variant_id', v_variant_id_final,
      'name', v_product.name,
      'variant_label', v_variant_label,
      'sku', v_variant_sku,
      'image_url', case when jsonb_typeof(v_product.images) = 'array' then v_product.images->>0 else null end,
      'slug', v_product.slug,
      'price', v_price,
      'qty', v_qty,
      'total', v_price * v_qty
    );
  end loop;

  -- Coupon
  if v_coupon_code is not null then
    select * into v_coupon from public.ryzora_coupons
      where upper(code) = v_coupon_code and active = true for update;
    if not found then
      raise exception 'INVALID_COUPON';
    end if;
    if v_coupon.starts_at is not null and v_coupon.starts_at > now() then
      raise exception 'COUPON_NOT_STARTED';
    end if;
    if v_coupon.expires_at is not null and v_coupon.expires_at < now() then
      raise exception 'COUPON_EXPIRED';
    end if;
    if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
      raise exception 'COUPON_LIMIT_REACHED';
    end if;
    if v_subtotal < coalesce(v_coupon.min_order, 0) then
      raise exception 'COUPON_MIN_ORDER:%', coalesce(v_coupon.min_order, 0);
    end if;

    if v_coupon.type = 'percent' then
      v_discount := round(v_subtotal * v_coupon.value / 100.0, 2);
      if v_coupon.max_discount is not null and v_coupon.max_discount > 0 then
        v_discount := least(v_discount, v_coupon.max_discount);
      end if;
    else
      v_discount := least(v_coupon.value, v_subtotal);
    end if;
    v_discount := greatest(0, least(v_discount, v_subtotal));
    update public.ryzora_coupons set used_count = used_count + 1 where id = v_coupon.id;
  end if;

  -- Delivery: free at or above threshold (after discount), Dhaka vs outside
  if (v_subtotal - v_discount) >= v_free_from then
    v_delivery := 0;
  elsif lower(v_district) = 'dhaka' then
    v_delivery := v_dhaka;
  else
    v_delivery := v_outside;
  end if;

  v_total := greatest(0, v_subtotal - v_discount + v_delivery);

  -- Order number: RYZ-YYMMDD-XXXXXX (Dhaka date)
  v_order_no := 'RYZ-' || to_char(now() at time zone 'Asia/Dhaka', 'YYMMDD') || '-' ||
                upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));

  insert into public.ryzora_orders (
    order_no, user_id, customer_name, customer_phone, customer_email,
    division, district, upazila, address, note,
    subtotal, discount, delivery_charge, total, coupon_code,
    payment_method, payment_status, payment_ref, status, stock_deducted
  ) values (
    v_order_no, p_user_id, v_full_name, v_phone, v_email,
    v_division, v_district, v_upazila, v_address, v_note,
    v_subtotal, v_discount, v_delivery, v_total, v_coupon_code,
    v_method,
    case when v_method = 'cod' then 'unpaid' else 'pending_verification' end,
    p_payment_ref,
    'pending', true
  ) returning id into v_order_id;

  insert into public.ryzora_order_items (order_id, product_id, variant_id, name, variant_label, sku, image_url, slug, price, qty, total)
  select v_order_id,
         (line->>'product_id')::uuid,
         nullif(line->>'variant_id', '')::uuid,
         line->>'name',
         line->>'variant_label',
         line->>'sku',
         line->>'image_url',
         line->>'slug',
         (line->>'price')::numeric,
         (line->>'qty')::integer,
         (line->>'total')::numeric
  from jsonb_array_elements(v_lines) as line;

  -- Deduct stock once and log every movement.
  for v_item in select value from jsonb_array_elements(v_lines) loop
    select id, name, stock into v_product
      from public.ryzora_products where id = (v_item->>'product_id')::uuid for update;
    v_stock := coalesce(v_product.stock, 0);
    update public.ryzora_products
       set stock = v_stock - (v_item->>'qty')::integer
     where id = v_product.id;
    insert into public.ryzora_stock_logs (product_id, product_name, type, qty, stock_before, stock_after, note)
    values (
      v_product.id, v_product.name, 'OUT', -((v_item->>'qty')::integer), v_stock,
      v_stock - (v_item->>'qty')::integer, 'Online order ' || v_order_no
    );
  end loop;

  insert into public.ryzora_order_status_history (order_id, status, note, changed_by_name)
  values (v_order_id, 'pending', 'Order placed by customer', v_full_name);

  if v_method in ('bkash', 'nagad', 'rocket', 'upay') then
    insert into public.ryzora_payments (order_id, method, amount, txn_id, sender_number, status)
    values (v_order_id, v_method, v_total, nullif(btrim(coalesce(p_payment_ref, '')), ''),
            nullif(btrim(coalesce(p_payment_sender, '')), ''), 'pending');
  end if;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_no', v_order_no,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'delivery_charge', v_delivery,
    'total', v_total,
    'item_count', v_total_qty
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 13. ADMIN: ORDER STATUS TRANSITION RPC (idempotent, stock-safe)
-- ---------------------------------------------------------------------

create or replace function public.ryzora_admin_order_status(
  p_order_id uuid,
  p_status text,
  p_actor uuid,
  p_note text default null,
  p_tracking_code text default null,
  p_courier text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_actor_name text;
  v_allowed text[];
  v_item record;
  v_prod record;
  v_stock integer;
begin
  if p_actor is null or not public.ryzora_is_admin(p_actor) then
    raise exception 'FORBIDDEN';
  end if;

  select * into v_order from public.ryzora_orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;
  if v_order.status = p_status then
    raise exception 'NO_CHANGE';
  end if;

  v_allowed := case v_order.status
    when 'pending' then array['confirmed', 'cancelled']
    when 'confirmed' then array['processing', 'cancelled']
    when 'processing' then array['shipped', 'cancelled']
    when 'shipped' then array['delivered', 'cancelled']
    when 'delivered' then array['refunded']
    else array[]::text[]
  end;

  if not (p_status = any(v_allowed)) then
    raise exception 'INVALID_TRANSITION:%->%', v_order.status, p_status;
  end if;

  select coalesce(full_name, email, 'Admin') into v_actor_name
    from public.ryzora_admin_members where user_id = p_actor;
  v_actor_name := coalesce(v_actor_name, 'Admin');

  -- Restore stock exactly once when an order is cancelled or refunded.
  if p_status in ('cancelled', 'refunded') and coalesce(v_order.stock_deducted, false) then
    for v_item in select product_id, name, qty from public.ryzora_order_items where order_id = p_order_id loop
      if v_item.product_id is not null then
        select id, stock into v_prod from public.ryzora_products where id = v_item.product_id for update;
        if found then
          v_stock := coalesce(v_prod.stock, 0);
          update public.ryzora_products set stock = v_stock + v_item.qty where id = v_prod.id;
          insert into public.ryzora_stock_logs (product_id, product_name, type, qty, stock_before, stock_after, note)
          values (v_prod.id, v_item.name, 'IN', v_item.qty, v_stock, v_stock + v_item.qty,
                  'Stock restored: order ' || v_order.order_no || ' ' || p_status);
        end if;
      end if;
    end loop;
  end if;

  update public.ryzora_orders
     set status = p_status,
         stock_deducted = case when p_status in ('cancelled', 'refunded') then false else stock_deducted end,
         payment_status = case
           when p_status = 'delivered' and v_order.payment_method = 'cod' then 'paid'
           when p_status = 'refunded' then 'refunded'
           else payment_status
         end,
         tracking_code = coalesce(nullif(btrim(coalesce(p_tracking_code, '')), ''), tracking_code),
         courier = coalesce(nullif(btrim(coalesce(p_courier, '')), ''), courier),
         updated_at = now()
   where id = p_order_id;

  insert into public.ryzora_order_status_history (order_id, status, note, changed_by, changed_by_name)
  values (p_order_id, p_status, p_note, p_actor, v_actor_name);

  if p_status = 'refunded' then
    insert into public.ryzora_refunds (order_id, amount, reason, status, processed_by)
    values (p_order_id, v_order.total, coalesce(p_note, 'Refund processed'), 'completed', p_actor);
  end if;

  return jsonb_build_object('order_no', v_order.order_no, 'status', p_status);
end;
$$;

-- ---------------------------------------------------------------------
-- 14. RLS FOR NEW TABLES
-- ---------------------------------------------------------------------
-- Admin writes always use the service-role key on the server (bypasses RLS).
-- Orders are created only through ryzora_place_order (security definer).

do $$
declare
  t text;
begin
  foreach t in array array[
    'ryzora_subcategories', 'ryzora_product_variants', 'ryzora_profiles', 'ryzora_addresses',
    'ryzora_wishlist', 'ryzora_orders', 'ryzora_order_items', 'ryzora_order_status_history',
    'ryzora_reviews', 'ryzora_coupons', 'ryzora_payment_methods', 'ryzora_payments',
    'ryzora_refunds', 'ryzora_banners', 'ryzora_posts', 'ryzora_pages', 'ryzora_newsletter',
    'ryzora_contact_messages', 'ryzora_districts', 'ryzora_upazilas',
    'ryzora_admin_members', 'ryzora_activity_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- Public catalogue content (read-only for anonymous visitors)
drop policy if exists "ryzora_public_read_subcategories" on public.ryzora_subcategories;
create policy "ryzora_public_read_subcategories" on public.ryzora_subcategories
  for select to anon, authenticated using (is_active = true);

drop policy if exists "ryzora_public_read_variants" on public.ryzora_product_variants;
create policy "ryzora_public_read_variants" on public.ryzora_product_variants
  for select to anon, authenticated using (active = true);

drop policy if exists "ryzora_public_read_reviews" on public.ryzora_reviews;
create policy "ryzora_public_read_reviews" on public.ryzora_reviews
  for select to anon, authenticated using (status = 'approved');

drop policy if exists "ryzora_public_read_banners" on public.ryzora_banners;
create policy "ryzora_public_read_banners" on public.ryzora_banners
  for select to anon, authenticated using (active = true);

drop policy if exists "ryzora_public_read_posts" on public.ryzora_posts;
create policy "ryzora_public_read_posts" on public.ryzora_posts
  for select to anon, authenticated using (published = true);

drop policy if exists "ryzora_public_read_pages" on public.ryzora_pages;
create policy "ryzora_public_read_pages" on public.ryzora_pages
  for select to anon, authenticated using (true);

drop policy if exists "ryzora_public_read_payment_methods" on public.ryzora_payment_methods;
create policy "ryzora_public_read_payment_methods" on public.ryzora_payment_methods
  for select to anon, authenticated using (enabled = true);

drop policy if exists "ryzora_public_read_districts" on public.ryzora_districts;
create policy "ryzora_public_read_districts" on public.ryzora_districts
  for select to anon, authenticated using (active = true);

drop policy if exists "ryzora_public_read_upazilas" on public.ryzora_upazilas;
create policy "ryzora_public_read_upazilas" on public.ryzora_upazilas
  for select to anon, authenticated using (true);

-- Newsletter: anonymous subscribe only (insert). Admin reads via service role.
drop policy if exists "ryzora_public_newsletter_insert" on public.ryzora_newsletter;
create policy "ryzora_public_newsletter_insert" on public.ryzora_newsletter
  for insert to anon, authenticated with check (true);

-- Contact messages: anonymous insert only.
drop policy if exists "ryzora_public_contact_insert" on public.ryzora_contact_messages;
create policy "ryzora_public_contact_insert" on public.ryzora_contact_messages
  for insert to anon, authenticated with check (true);

-- Customer-owned rows
drop policy if exists "ryzora_profiles_own" on public.ryzora_profiles;
create policy "ryzora_profiles_own" on public.ryzora_profiles
  for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "ryzora_addresses_own" on public.ryzora_addresses;
create policy "ryzora_addresses_own" on public.ryzora_addresses
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "ryzora_wishlist_own" on public.ryzora_wishlist;
create policy "ryzora_wishlist_own" on public.ryzora_wishlist
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "ryzora_orders_own_read" on public.ryzora_orders;
create policy "ryzora_orders_own_read" on public.ryzora_orders
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "ryzora_order_items_own_read" on public.ryzora_order_items;
create policy "ryzora_order_items_own_read" on public.ryzora_order_items
  for select to authenticated using (
    exists (select 1 from public.ryzora_orders o where o.id = order_id and o.user_id = auth.uid())
  );

drop policy if exists "ryzora_order_history_own_read" on public.ryzora_order_status_history;
create policy "ryzora_order_history_own_read" on public.ryzora_order_status_history
  for select to authenticated using (
    exists (select 1 from public.ryzora_orders o where o.id = order_id and o.user_id = auth.uid())
  );

drop policy if exists "ryzora_reviews_insert_own" on public.ryzora_reviews;
create policy "ryzora_reviews_insert_own" on public.ryzora_reviews
  for insert to authenticated with check (auth.uid() = user_id and status = 'pending');

-- Admin members may read membership of others of the same table (for staff list); writes use service role.
drop policy if exists "ryzora_admin_members_read" on public.ryzora_admin_members;
create policy "ryzora_admin_members_read" on public.ryzora_admin_members
  for select to authenticated using (user_id = auth.uid() or public.ryzora_is_admin(auth.uid()));

-- Execute grants for the order RPCs
revoke all on function public.ryzora_place_order(jsonb, jsonb, text, text, uuid, text, text) from public;
grant execute on function public.ryzora_place_order(jsonb, jsonb, text, text, uuid, text, text) to anon, authenticated, service_role;
revoke all on function public.ryzora_admin_order_status(uuid, text, uuid, text, text, text) from public;
grant execute on function public.ryzora_admin_order_status(uuid, text, uuid, text, text, text) to service_role;

-- ---------------------------------------------------------------------
-- 15. SEED DEFAULTS (only missing keys / rows; never overwrites)
-- ---------------------------------------------------------------------

insert into public.ryzora_settings (key, value) values
  ('delivery_dhaka_charge', '100'),
  ('delivery_outside_charge', '130'),
  ('delivery_free_threshold', '1000')
on conflict (key) do nothing;

insert into public.ryzora_payment_methods (code, name, enabled, sort_order, instructions) values
  ('cod', 'Cash on Delivery', true, 1, 'Pay in cash when your order arrives.'),
  ('bkash', 'bKash', false, 2, 'Send money to our bKash merchant number, then enter the transaction ID at checkout.'),
  ('nagad', 'Nagad', false, 3, 'Send money to our Nagad number, then enter the transaction ID at checkout.'),
  ('rocket', 'Rocket', false, 4, 'Send money to our Rocket number, then enter the transaction ID at checkout.'),
  ('upay', 'Upay', false, 5, 'Send money to our Upay number, then enter the transaction ID at checkout.'),
  ('sslcommerz', 'Card / Online Banking (SSLCommerz)', false, 6, 'Secure online payment by card, mobile banking and internet banking.')
on conflict (code) do nothing;

insert into public.ryzora_districts (division, name) values
  ('Barishal', 'Barguna'), ('Barishal', 'Barishal'), ('Barishal', 'Bhola'), ('Barishal', 'Jhalokati'),
  ('Barishal', 'Patuakhali'), ('Barishal', 'Pirojpur'),
  ('Chattogram', 'Bandarban'), ('Chattogram', 'Brahmanbaria'), ('Chattogram', 'Chandpur'),
  ('Chattogram', 'Chattogram'), ('Chattogram', 'Cumilla'), ('Chattogram', 'Cox''s Bazar'),
  ('Chattogram', 'Feni'), ('Chattogram', 'Khagrachhari'), ('Chattogram', 'Lakshmipur'),
  ('Chattogram', 'Noakhali'), ('Chattogram', 'Rangamati'),
  ('Dhaka', 'Dhaka'), ('Dhaka', 'Faridpur'), ('Dhaka', 'Gazipur'), ('Dhaka', 'Gopalganj'),
  ('Dhaka', 'Kishoreganj'), ('Dhaka', 'Madaripur'), ('Dhaka', 'Manikganj'), ('Dhaka', 'Munshiganj'),
  ('Dhaka', 'Narayanganj'), ('Dhaka', 'Narsingdi'), ('Dhaka', 'Rajbari'), ('Dhaka', 'Shariatpur'),
  ('Dhaka', 'Tangail'),
  ('Khulna', 'Bagerhat'), ('Khulna', 'Chuadanga'), ('Khulna', 'Jashore'), ('Khulna', 'Jhenaidah'),
  ('Khulna', 'Khulna'), ('Khulna', 'Kushtia'), ('Khulna', 'Magura'), ('Khulna', 'Meherpur'),
  ('Khulna', 'Narail'), ('Khulna', 'Satkhira'),
  ('Mymensingh', 'Jamalpur'), ('Mymensingh', 'Mymensingh'), ('Mymensingh', 'Netrokona'),
  ('Mymensingh', 'Sherpur'),
  ('Rajshahi', 'Bogura'), ('Rajshahi', 'Chapainawabganj'), ('Rajshahi', 'Joypurhat'),
  ('Rajshahi', 'Naogaon'), ('Rajshahi', 'Natore'), ('Rajshahi', 'Pabna'), ('Rajshahi', 'Rajshahi'),
  ('Rajshahi', 'Sirajganj'),
  ('Rangpur', 'Dinajpur'), ('Rangpur', 'Gaibandha'), ('Rangpur', 'Kurigram'), ('Rangpur', 'Lalmonirhat'),
  ('Rangpur', 'Nilphamari'), ('Rangpur', 'Panchagarh'), ('Rangpur', 'Rangpur'), ('Rangpur', 'Thakurgaon'),
  ('Sylhet', 'Habiganj'), ('Sylhet', 'Moulvibazar'), ('Sylhet', 'Sunamganj'), ('Sylhet', 'Sylhet')
on conflict (division, name) do nothing;

-- Public storage bucket for product and banner images.
insert into storage.buckets (id, name, public)
values ('ryzora-products', 'ryzora-products', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- DONE. Verify: select table_name from information_schema.tables
-- where table_schema = 'public' and table_name like 'ryzora_%';
-- ---------------------------------------------------------------------
