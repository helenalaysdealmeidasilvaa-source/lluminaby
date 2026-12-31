-- ============================================================================
-- Setup White-Label — Schema Completo + RLS + Triggers + RPCs + LGPD + Storage
-- Compatível com Supabase (PostgreSQL 15+)
-- Arquivo único e idempotente para novos clientes (sem produtos nem textos fixos)
-- Sem webhook de pagamento: solicitação de pedido + contato via WhatsApp
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('customer', 'assistant', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum (
    'novo',
    'aguardando_contato',
    'confirmado',
    'separando',
    'pronto_retirada',
    'saiu_entrega',
    'entregue',
    'cancelado'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.delivery_type as enum ('entrega', 'retirada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_preference as enum ('pix', 'cartao', 'dinheiro', 'combinar');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.review_status as enum ('pendente', 'aprovada', 'recusada');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. FUNÇÕES AUXILIARES
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. TABELAS PRINCIPAIS
-- ----------------------------------------------------------------------------

-- Perfis de clientes e equipe admin
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  whatsapp text not null,
  whatsapp_verified boolean not null default false,
  role public.user_role not null default 'customer',
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_whatsapp on public.profiles(whatsapp);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'assistant')
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Categorias
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Marcas
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- Produtos
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  short_description text not null default '',
  description text not null default '',
  how_to_use text not null default '',
  ingredients text not null default '',
  care_notes text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  brand_id uuid references public.brands(id) on delete set null,
  price numeric(10,2) not null check (price >= 0),
  compare_at_price numeric(10,2) check (compare_at_price is null or compare_at_price >= 0),
  promo_price numeric(10,2) check (promo_price is null or promo_price > 0),
  promo_active boolean not null default false,
  promo_label text,
  cost_price numeric(10,2) check (cost_price is null or cost_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 3,
  badge text, -- ex: 'Novo', 'Favorito', 'Promoção'
  image_cutout_url text not null,
  image_original_url text not null,
  is_active boolean not null default true,
  is_featured_hero boolean not null default false,
  hero_order integer not null default 99,
  hero_keyword text,
  hero_theme jsonb,  -- { bgA, bgB, bgDeep, glow, accent, ink }
  necessaire_group text,
  is_bestseller boolean not null default false,
  is_new boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_active on public.products(is_active);
create index if not exists idx_products_hero on public.products(is_featured_hero, hero_order);

-- Garante colunas de promoção em bancos existentes
alter table public.products
  add column if not exists promo_price numeric(10,2) check (promo_price is null or promo_price > 0),
  add column if not exists promo_active boolean not null default false,
  add column if not exists promo_label text;

-- Variações de produto (tons, cores, tamanhos)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  sku text,
  color_hex text,
  price_override numeric(10,2) check (price_override is null or price_override >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create index if not exists idx_variants_product on public.product_variants(product_id);

-- Imagens extras da galeria
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null default '',
  sort_order integer not null default 0
);

-- Movimentações de estoque
create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  delta integer not null,
  reason text not null,
  order_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Favoritos
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

-- Endereços salvos da cliente
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Principal',
  street text not null,
  number text not null,
  complement text,
  neighborhood text not null,
  city text not null,
  reference text,
  best_time text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- Cupons
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_percent numeric(5,2) not null check (discount_percent > 0 and discount_percent <= 100),
  min_order_value numeric(10,2) not null default 0,
  max_uses integer,
  used_count integer not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Sequência para código amigável PED-0001
create sequence if not exists public.order_code_seq start 1;

-- Solicitações de Pedido (sem cobrança online / sem webhook)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('PED-' || lpad(nextval('public.order_code_seq')::text, 4, '0')),
  idempotency_key text unique,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_whatsapp text not null,
  whatsapp_consent boolean not null default false,
  delivery_type public.delivery_type not null default 'entrega',
  delivery_address jsonb, -- { street, number, complement, neighborhood, city, reference, bestTime }
  payment_preference public.payment_preference not null default 'pix',
  coupon_code text,
  subtotal numeric(10,2) not null check (subtotal >= 0),
  discount_amount numeric(10,2) not null default 0 check (discount_amount >= 0),
  delivery_fee numeric(10,2) not null default 0 check (delivery_fee >= 0),
  estimated_total numeric(10,2) not null check (estimated_total >= 0),
  final_total numeric(10,2),
  notes text,
  status public.order_status not null default 'novo',
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created on public.orders(created_at desc);

-- Itens do pedido (com snapshot imutável de nome/preço no momento da compra)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name_snapshot text not null,
  variant_name_snapshot text,
  image_url_snapshot text,
  unit_price_snapshot numeric(10,2) not null check (unit_price_snapshot >= 0),
  quantity integer not null check (quantity > 0),
  line_total numeric(10,2) not null check (line_total >= 0)
);

create index if not exists idx_order_items_order on public.order_items(order_id);

-- Histórico de status do pedido
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  note text,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Avaliações e Feedbacks (com moderação + Compra Verificada)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade, -- NULL = feedback geral da loja
  user_id uuid references public.profiles(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  title text,
  comment text not null,
  photo_url text,
  is_verified_purchase boolean not null default false,
  is_demo boolean not null default false,
  status public.review_status not null default 'pendente',
  store_reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reviews_product_status on public.reviews(product_id, status);

-- Configurações editáveis da loja (singleton id = 1)
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'Minha Loja',
  instagram_handle text not null default '@minhaloja',
  whatsapp_number text not null default '[CONFIRMAR]',
  hide_public_whatsapp boolean not null default true,
  city_area text not null default '[CONFIRMAR]',
  business_hours text not null default '[CONFIRMAR]',
  announcement_text text not null default 'Frete e entrega combinados pelo WhatsApp',
  pix_discount_percent numeric(5,2) not null default 0,
  free_delivery_threshold numeric(10,2),
  default_delivery_fee numeric(10,2),
  pickup_enabled boolean not null default true,
  delivery_enabled boolean not null default true,
  about_text text not null default 'Conte aqui a história da sua loja e o cuidado na curadoria dos produtos.',
  delivery_policy text not null default 'Regras de entrega e retirada local combinadas pelo WhatsApp após confirmação do pedido.',
  returns_policy text not null default 'Consulte prazos e condições de troca diretamente no nosso atendimento.',
  demo_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Garante a coluna em bancos que já possuíam a tabela store_settings
alter table public.store_settings
  add column if not exists hide_public_whatsapp boolean not null default true;

-- Auditoria administrativa
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  payload jsonb,
  created_at timestamptz not null default now()
);

-- Rate Limit server-side (invisível para anon/authenticated via RLS sem policies)
create table if not exists public.rate_limits (
  rate_key text primary key,
  attempts integer not null default 0,
  window_start timestamptz not null default now(),
  blocked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- Linha inicial genérica de configurações (id = 1)
insert into public.store_settings (
  id,
  store_name,
  instagram_handle,
  whatsapp_number,
  hide_public_whatsapp,
  city_area,
  business_hours,
  announcement_text,
  pix_discount_percent,
  pickup_enabled,
  delivery_enabled,
  about_text,
  delivery_policy,
  returns_policy,
  demo_mode
) values (
  1,
  'Minha Loja',
  '@minhaloja',
  '[CONFIRMAR]',
  true,
  '[CONFIRMAR]',
  '[CONFIRMAR]',
  'Frete e entrega combinados pelo WhatsApp',
  0,
  true,
  true,
  'Conte aqui a história da sua loja e o cuidado na curadoria dos produtos.',
  'Regras de entrega e retirada local combinadas pelo WhatsApp após confirmação do pedido.',
  'Consulte prazos e condições de troca diretamente no nosso atendimento.',
  false
)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. TRIGGERS
-- ----------------------------------------------------------------------------
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated before update on public.products
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_reviews_updated on public.reviews;
create trigger trg_reviews_updated before update on public.reviews
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_store_settings_updated on public.store_settings;
create trigger trg_store_settings_updated before update on public.store_settings
  for each row execute function public.handle_updated_at();

-- Registra histórico automaticamente ao criar/atualizar status do pedido
create or replace function public.log_order_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or old.status is distinct from new.status then
    insert into public.order_status_history(order_id, status, changed_by)
    values (new.id, new.status, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_status_log on public.orders;
create trigger trg_orders_status_log after insert or update on public.orders
  for each row execute function public.log_order_status();

-- Trava anti-escalação de privilégio na tabela profiles
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if auth.role() <> 'service_role' and not public.is_owner() then
      raise exception 'Permissão negada para alterar o nível de acesso.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- ----------------------------------------------------------------------------
-- 5. RPCs SEGURAS (PEDIDOS, RATE LIMIT E LGPD)
-- ----------------------------------------------------------------------------

-- Cria solicitação de pedido recalculando subtotal, cupom e entrega no servidor
create or replace function public.create_order_request(
  p_idempotency_key text,
  p_customer_name text,
  p_customer_whatsapp text,
  p_whatsapp_consent boolean,
  p_delivery_type public.delivery_type,
  p_delivery_address jsonb,
  p_payment_preference public.payment_preference,
  p_coupon_code text,
  p_notes text,
  p_items jsonb -- [{ "product_id": uuid, "variant_id": uuid|null, "quantity": int }]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.orders%rowtype;
  v_order_id uuid;
  v_order_code text;
  v_subtotal numeric(10,2) := 0;
  v_discount numeric(10,2) := 0;
  v_delivery_fee numeric(10,2) := 0;
  v_total numeric(10,2) := 0;
  v_coupon public.coupons%rowtype;
  v_settings public.store_settings%rowtype;
  v_item jsonb;
  v_prod public.products%rowtype;
  v_var public.product_variants%rowtype;
  v_unit_price numeric(10,2);
  v_qty integer;
begin
  if not p_whatsapp_consent then
    raise exception 'É obrigatório autorizar o contato pelo WhatsApp sobre o pedido.';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'A sacola não pode estar vazia.';
  end if;

  -- Idempotência: evita pedido duplicado por clique duplo
  if p_idempotency_key is not null then
    select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
    if found then
      return jsonb_build_object('order_id', v_existing.id, 'code', v_existing.code, 'duplicate', true);
    end if;
  end if;

  select * into v_settings from public.store_settings where id = 1;

  -- Calcula subtotal direto do banco (nunca confia no preço do front-end)
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := greatest(1, (v_item->>'quantity')::integer);
    select * into v_prod from public.products where id = (v_item->>'product_id')::uuid and is_active = true;
    if not found then
      raise exception 'Produto indisponível no catálogo.';
    end if;

    v_unit_price := case
      when v_prod.promo_active = true
        and v_prod.promo_price is not null
        and v_prod.promo_price > 0
        and v_prod.promo_price < v_prod.price
      then v_prod.promo_price
      else v_prod.price
    end;
    if (v_item->>'variant_id') is not null and (v_item->>'variant_id') <> '' then
      select * into v_var from public.product_variants
      where id = (v_item->>'variant_id')::uuid and product_id = v_prod.id and is_active = true;
      if found and v_var.price_override is not null then
        v_unit_price := v_var.price_override;
      end if;
    end if;

    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  end loop;

  -- Valida cupom no servidor
  if p_coupon_code is not null and trim(p_coupon_code) <> '' then
    select * into v_coupon from public.coupons
    where upper(code) = upper(trim(p_coupon_code))
      and is_active = true
      and (expires_at is null or expires_at > now())
      and (max_uses is null or used_count < max_uses);

    if found and v_subtotal >= v_coupon.min_order_value then
      v_discount := round((v_subtotal * v_coupon.discount_percent) / 100.0, 2);
      update public.coupons set used_count = used_count + 1 where id = v_coupon.id;
    end if;
  end if;

  -- Entrega estimada (se configurada)
  if p_delivery_type = 'entrega' and v_settings.default_delivery_fee is not null then
    if v_settings.free_delivery_threshold is not null and (v_subtotal - v_discount) >= v_settings.free_delivery_threshold then
      v_delivery_fee := 0;
    else
      v_delivery_fee := v_settings.default_delivery_fee;
    end if;
  end if;

  v_total := greatest(0, v_subtotal - v_discount + v_delivery_fee);

  insert into public.orders (
    idempotency_key, user_id, customer_name, customer_whatsapp, whatsapp_consent,
    delivery_type, delivery_address, payment_preference, coupon_code,
    subtotal, discount_amount, delivery_fee, estimated_total, notes, status
  ) values (
    p_idempotency_key, auth.uid(), trim(p_customer_name), trim(p_customer_whatsapp), p_whatsapp_consent,
    p_delivery_type, p_delivery_address, p_payment_preference,
    case when v_discount > 0 then upper(trim(p_coupon_code)) else null end,
    v_subtotal, v_discount, v_delivery_fee, v_total, p_notes, 'novo'
  ) returning id, code into v_order_id, v_order_code;

  -- Insere snapshots dos itens
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := greatest(1, (v_item->>'quantity')::integer);
    select * into v_prod from public.products where id = (v_item->>'product_id')::uuid;
    v_unit_price := case
      when v_prod.promo_active = true
        and v_prod.promo_price is not null
        and v_prod.promo_price > 0
        and v_prod.promo_price < v_prod.price
      then v_prod.promo_price
      else v_prod.price
    end;
    v_var := null;

    if (v_item->>'variant_id') is not null and (v_item->>'variant_id') <> '' then
      select * into v_var from public.product_variants where id = (v_item->>'variant_id')::uuid;
      if found and v_var.price_override is not null then
        v_unit_price := v_var.price_override;
      end if;
    end if;

    insert into public.order_items (
      order_id, product_id, variant_id,
      product_name_snapshot, variant_name_snapshot, image_url_snapshot,
      unit_price_snapshot, quantity, line_total
    ) values (
      v_order_id, v_prod.id, v_var.id,
      v_prod.name, v_var.name, v_prod.image_cutout_url,
      v_unit_price, v_qty, (v_unit_price * v_qty)
    );
  end loop;

  return jsonb_build_object(
    'order_id', v_order_id,
    'code', v_order_code,
    'estimated_total', v_total,
    'duplicate', false
  );
end;
$$;

-- Verifica se uma chave (IP ou e-mail com hash) está bloqueada
create or replace function public.check_rate_limit(
  p_key text,
  p_window_minutes integer default 15
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.rate_limits%rowtype;
  v_remaining integer := 0;
begin
  select * into v_row from public.rate_limits where rate_key = p_key;

  if not found then
    return jsonb_build_object('allowed', true, 'attempts', 0, 'retry_after_seconds', 0);
  end if;

  if v_row.blocked_until is not null and v_row.blocked_until > now() then
    v_remaining := ceil(extract(epoch from (v_row.blocked_until - now())))::integer;
    return jsonb_build_object(
      'allowed', false,
      'attempts', v_row.attempts,
      'retry_after_seconds', greatest(1, v_remaining),
      'blocked_until', v_row.blocked_until
    );
  end if;

  if v_row.blocked_until is not null and v_row.blocked_until <= now() then
    delete from public.rate_limits where rate_key = p_key;
    return jsonb_build_object('allowed', true, 'attempts', 0, 'retry_after_seconds', 0);
  end if;

  if v_row.window_start + make_interval(mins => p_window_minutes) < now() then
    delete from public.rate_limits where rate_key = p_key;
    return jsonb_build_object('allowed', true, 'attempts', 0, 'retry_after_seconds', 0);
  end if;

  return jsonb_build_object('allowed', true, 'attempts', v_row.attempts, 'retry_after_seconds', 0);
end;
$$;

-- Registra uma tentativa falha (ex: 4 falhas -> bloqueia por 10 minutos)
create or replace function public.record_rate_limit_hit(
  p_key text,
  p_max_attempts integer default 4,
  p_block_minutes integer default 10,
  p_window_minutes integer default 15
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.rate_limits%rowtype;
  v_new_attempts integer;
  v_blocked_until timestamptz := null;
  v_remaining integer := 0;
begin
  select * into v_row from public.rate_limits where rate_key = p_key for update;

  if not found or (v_row.window_start + make_interval(mins => p_window_minutes) < now()) then
    v_new_attempts := 1;
    if v_new_attempts >= p_max_attempts then
      v_blocked_until := now() + make_interval(mins => p_block_minutes);
      v_remaining := p_block_minutes * 60;
    end if;

    insert into public.rate_limits (rate_key, attempts, window_start, blocked_until, updated_at)
    values (p_key, v_new_attempts, now(), v_blocked_until, now())
    on conflict (rate_key) do update set
      attempts = excluded.attempts,
      window_start = excluded.window_start,
      blocked_until = excluded.blocked_until,
      updated_at = now();
  else
    v_new_attempts := v_row.attempts + 1;
    if v_new_attempts >= p_max_attempts then
      v_blocked_until := now() + make_interval(mins => p_block_minutes);
      v_remaining := p_block_minutes * 60;
    end if;

    update public.rate_limits
    set attempts = v_new_attempts,
        blocked_until = coalesce(v_blocked_until, blocked_until),
        updated_at = now()
    where rate_key = p_key;
  end if;

  return jsonb_build_object(
    'blocked', v_blocked_until is not null,
    'attempts', v_new_attempts,
    'remaining_attempts', greatest(0, p_max_attempts - v_new_attempts),
    'retry_after_seconds', v_remaining
  );
end;
$$;

-- Limpa o contador após login bem-sucedido (retorna jsonb para compatibilidade RPC/PostgREST)
drop function if exists public.reset_rate_limit(text);
create or replace function public.reset_rate_limit(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.rate_limits where rate_key = p_key;
  return jsonb_build_object('ok', true);
end;
$$;

-- Restringe execução das funções de rate limit APENAS para service_role (backend)
revoke all on function public.check_rate_limit(text, integer) from public, anon, authenticated;
revoke all on function public.record_rate_limit_hit(text, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.reset_rate_limit(text) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer) to service_role;
grant execute on function public.record_rate_limit_hit(text, integer, integer, integer) to service_role;
grant execute on function public.reset_rate_limit(text) to service_role;

-- LGPD — Exclusão e anonimização completa dos dados da cliente
create or replace function public.lgpd_delete_customer_data(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.user_role;
  v_orders_anonymized integer := 0;
begin
  select role into v_role from public.profiles where id = p_user_id;
  if v_role = 'admin' then
    raise exception 'Contas administrativas não podem ser excluídas pela área de cliente.';
  end if;

  delete from public.favorites where user_id = p_user_id;
  delete from public.addresses where user_id = p_user_id;

  update public.orders
  set user_id = null,
      customer_name = 'Conta excluída (LGPD)',
      customer_whatsapp = 'REMOVIDO',
      delivery_address = null,
      notes = null,
      whatsapp_consent = false
  where user_id = p_user_id;
  get diagnostics v_orders_anonymized = row_count;

  update public.reviews
  set user_id = null,
      author_name = 'Cliente',
      photo_url = null
  where user_id = p_user_id;

  delete from public.profiles where id = p_user_id;

  insert into public.audit_log (actor_id, action, entity, entity_id, payload)
  values (
    null,
    'lgpd_account_deleted',
    'profiles',
    'redacted',
    jsonb_build_object('orders_anonymized', v_orders_anonymized, 'deleted_at', now())
  );

  return jsonb_build_object(
    'success', true,
    'orders_anonymized', v_orders_anonymized
  );
end;
$$;

revoke all on function public.lgpd_delete_customer_data(uuid) from public, anon, authenticated;
grant execute on function public.lgpd_delete_customer_data(uuid) to service_role;

-- ----------------------------------------------------------------------------
-- 6. VISÃO PÚBLICA DE CONFIGURAÇÕES
-- Quando hide_public_whatsapp = true, nem o banco devolve o WhatsApp para anon
-- ----------------------------------------------------------------------------
create or replace view public.public_store_settings as
select
  id,
  store_name,
  instagram_handle,
  case when hide_public_whatsapp then null else whatsapp_number end as whatsapp_number,
  hide_public_whatsapp,
  city_area,
  business_hours,
  announcement_text,
  pix_discount_percent,
  free_delivery_threshold,
  default_delivery_fee,
  pickup_enabled,
  delivery_enabled,
  about_text,
  delivery_policy,
  returns_policy,
  demo_mode
from public.store_settings
where id = 1;

grant select on public.public_store_settings to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.favorites enable row level security;
alter table public.addresses enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.reviews enable row level security;
alter table public.store_settings enable row level security;
alter table public.audit_log enable row level security;
alter table public.rate_limits enable row level security;

-- Catálogo público
drop policy if exists "public_read_categories" on public.categories;
create policy "public_read_categories" on public.categories for select using (is_active = true or public.is_admin());
drop policy if exists "admin_all_categories" on public.categories;
create policy "admin_all_categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public_read_brands" on public.brands;
create policy "public_read_brands" on public.brands for select using (true);
drop policy if exists "admin_all_brands" on public.brands;
create policy "admin_all_brands" on public.brands for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public_read_products" on public.products;
create policy "public_read_products" on public.products for select using (is_active = true or public.is_admin());
drop policy if exists "admin_all_products" on public.products;
create policy "admin_all_products" on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public_read_variants" on public.product_variants;
create policy "public_read_variants" on public.product_variants for select using (is_active = true or public.is_admin());
drop policy if exists "admin_all_variants" on public.product_variants;
create policy "admin_all_variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public_read_product_images" on public.product_images;
create policy "public_read_product_images" on public.product_images for select using (true);
drop policy if exists "admin_all_product_images" on public.product_images;
create policy "admin_all_product_images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public_read_store_settings" on public.store_settings;
create policy "public_read_store_settings" on public.store_settings for select using (true);
drop policy if exists "owner_update_store_settings" on public.store_settings;
create policy "owner_update_store_settings" on public.store_settings for all using (public.is_owner()) with check (public.is_owner());

-- Perfis
drop policy if exists "user_read_own_profile" on public.profiles;
create policy "user_read_own_profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "user_update_own_profile" on public.profiles;
create policy "user_update_own_profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = 'customer');
drop policy if exists "user_insert_own_profile" on public.profiles;
create policy "user_insert_own_profile" on public.profiles for insert with check (id = auth.uid() and role = 'customer');
drop policy if exists "owner_manage_profiles" on public.profiles;
create policy "owner_manage_profiles" on public.profiles for all using (public.is_owner()) with check (public.is_owner());

-- Favoritos e endereços
drop policy if exists "user_manage_favorites" on public.favorites;
create policy "user_manage_favorites" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "user_manage_addresses" on public.addresses;
create policy "user_manage_addresses" on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Cupons
drop policy if exists "public_read_active_coupons" on public.coupons;
create policy "public_read_active_coupons" on public.coupons for select using (is_active = true or public.is_admin());
drop policy if exists "admin_manage_coupons" on public.coupons;
create policy "admin_manage_coupons" on public.coupons for all using (public.is_admin()) with check (public.is_admin());

-- Pedidos
drop policy if exists "user_read_own_orders" on public.orders;
create policy "user_read_own_orders" on public.orders for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admin_manage_orders" on public.orders;
create policy "admin_manage_orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "user_read_own_order_items" on public.order_items;
create policy "user_read_own_order_items" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
drop policy if exists "admin_manage_order_items" on public.order_items;
create policy "admin_manage_order_items" on public.order_items for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "user_read_own_order_history" on public.order_status_history;
create policy "user_read_own_order_history" on public.order_status_history for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
drop policy if exists "admin_manage_order_history" on public.order_status_history;
create policy "admin_manage_order_history" on public.order_status_history for all using (public.is_admin()) with check (public.is_admin());

-- Avaliações
drop policy if exists "public_read_approved_reviews" on public.reviews;
create policy "public_read_approved_reviews" on public.reviews for select using (
  status = 'aprovada' or user_id = auth.uid() or public.is_admin()
);
drop policy if exists "customer_create_review" on public.reviews;
create policy "customer_create_review" on public.reviews for insert with check (
  auth.uid() is not null and user_id = auth.uid() and status = 'pendente'
);
drop policy if exists "admin_manage_reviews" on public.reviews;
create policy "admin_manage_reviews" on public.reviews for all using (public.is_admin()) with check (public.is_admin());

-- Estoque e Auditoria
drop policy if exists "admin_only_inventory" on public.inventory_movements;
create policy "admin_only_inventory" on public.inventory_movements for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin_only_audit" on public.audit_log;
create policy "admin_only_audit" on public.audit_log for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 8. STORAGE BUCKET PARA FOTOS DE PRODUTOS E AVALIAÇÕES
-- Mantém o id 'lumina-media' usado em app/api/admin/upload/route.ts
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('lumina-media', 'lumina-media', true)
on conflict (id) do nothing;

drop policy if exists "public_view_lumina_media" on storage.objects;
create policy "public_view_lumina_media" on storage.objects
  for select using (bucket_id = 'lumina-media');

drop policy if exists "admin_upload_lumina_media" on storage.objects;
create policy "admin_upload_lumina_media" on storage.objects
  for insert with check (bucket_id = 'lumina-media' and public.is_admin());

drop policy if exists "admin_update_lumina_media" on storage.objects;
create policy "admin_update_lumina_media" on storage.objects
  for update using (bucket_id = 'lumina-media' and public.is_admin());

drop policy if exists "admin_delete_lumina_media" on storage.objects;
create policy "admin_delete_lumina_media" on storage.objects
  for delete using (bucket_id = 'lumina-media' and public.is_admin());
