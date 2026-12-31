-- ============================================================================
-- LUMINÁ Beauty & Accessories — Patch de Blindagem, Rate Limit e LGPD
-- Rodar no SQL Editor do Supabase LOGO APÓS o supabase-lumina-completo.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. OPÇÃO PARA OCULTAR O WHATSAPP DA DONA NA VITRINE PÚBLICA
-- (Proteção extra: cliente pede no site e a dona chama no WhatsApp pelo admin)
-- ----------------------------------------------------------------------------
alter table public.store_settings
  add column if not exists hide_public_whatsapp boolean not null default true;

-- ----------------------------------------------------------------------------
-- 2. TRAVA ANTI-ESCALAÇÃO DE PRIVILÉGIO NA TABELA PROFILES
-- Impede que qualquer cliente tente mudar o próprio role para 'admin' via API
-- ----------------------------------------------------------------------------
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Só permite alterar role se for service_role (SQL Editor/Backend) ou owner já autenticado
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
-- 3. RATE LIMIT SERVER-SIDE (PERSISTENTE EM POSTGRESQL — FUNCIONA NA VERCEL)
-- Bloqueia força bruta no login do Admin, login da Cliente e criação de pedidos
-- ----------------------------------------------------------------------------
create table if not exists public.rate_limits (
  rate_key text primary key,
  attempts integer not null default 0,
  window_start timestamptz not null default now(),
  blocked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- RLS ativada SEM nenhuma policy = 100% invisível para anon e authenticated.
-- Apenas o servidor (service_role) e funções SECURITY DEFINER acessam esta tabela.
alter table public.rate_limits enable row level security;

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

  -- Se ainda estiver dentro do bloqueio
  if v_row.blocked_until is not null and v_row.blocked_until > now() then
    v_remaining := ceil(extract(epoch from (v_row.blocked_until - now())))::integer;
    return jsonb_build_object(
      'allowed', false,
      'attempts', v_row.attempts,
      'retry_after_seconds', greatest(1, v_remaining),
      'blocked_until', v_row.blocked_until
    );
  end if;

  -- Se a janela expirou ou o bloqueio já passou, reseta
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

-- Limpa o contador após login bem-sucedido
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

-- ----------------------------------------------------------------------------
-- 4. LGPD — EXCLUSÃO E ANONIMIZAÇÃO COMPLETA DOS DADOS DA CLIENTE
-- Apaga perfil, favoritos e endereços; anonimiza pedidos e avaliações para
-- não corromper histórico de vendas da loja, removendo 100% dos dados pessoais.
-- ----------------------------------------------------------------------------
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
  -- Impede que a dona exclua a própria conta admin por acidente pela área de cliente
  select role into v_role from public.profiles where id = p_user_id;
  if v_role = 'admin' then
    raise exception 'Contas administrativas não podem ser excluídas pela área de cliente.';
  end if;

  -- 1. Apaga dados pessoais diretos
  delete from public.favorites where user_id = p_user_id;
  delete from public.addresses where user_id = p_user_id;

  -- 2. Anonimiza pedidos (mantém valores/itens sem nenhum dado pessoal identificável)
  update public.orders
  set user_id = null,
      customer_name = 'Conta excluída (LGPD)',
      customer_whatsapp = 'REMOVIDO',
      delivery_address = null,
      notes = null,
      whatsapp_consent = false
  where user_id = p_user_id;
  get diagnostics v_orders_anonymized = row_count;

  -- 3. Anonimiza avaliações publicadas (remove vínculo com a conta e foto opcional)
  update public.reviews
  set user_id = null,
      author_name = 'Cliente LUMINÁ',
      photo_url = null
  where user_id = p_user_id;

  -- 4. Remove o perfil público
  delete from public.profiles where id = p_user_id;

  -- 5. Registra apenas o evento de conformidade LGPD (sem salvar dados pessoais)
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

-- Só o backend (service_role) pode invocar a exclusão após validar o JWT da cliente
revoke all on function public.lgpd_delete_customer_data(uuid) from public, anon, authenticated;
grant execute on function public.lgpd_delete_customer_data(uuid) to service_role;

-- ----------------------------------------------------------------------------
-- 5. PROTEÇÃO EXTRA NA VISÃO PÚBLICA DE CONFIGURAÇÕES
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
