'use client';

import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { Coupon, StoreSettings } from '@/types/lumina';
import {
  DbCouponRow,
  DbStoreSettingsRow,
  mapDbCouponToCoupon,
  mapDbSettingsToSettings,
} from './mappers';

// Lê da view segura public_store_settings (oculta whatsapp_number quando hide_public_whatsapp = true)
export async function fetchPublicStoreSettings(): Promise<StoreSettings | null> {
  const client = createBrowserSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from('public_store_settings')
    .select('*')
    .maybeSingle();

  if (error || !data) return null;
  return mapDbSettingsToSettings(data as DbStoreSettingsRow);
}

export async function fetchActiveCoupons(): Promise<Coupon[] | null> {
  const client = createBrowserSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from('coupons')
    .select('code, discount_percent, min_order_value, is_active')
    .eq('is_active', true);

  if (error || !data) return null;
  return (data as DbCouponRow[]).map(mapDbCouponToCoupon);
}

export async function fetchAdminSettings(): Promise<StoreSettings | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch('/api/admin/settings', { cache: 'no-store' });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    mode?: string;
    settings?: StoreSettings | null;
  };
  if (json.mode !== 'supabase' || !json.settings) return null;
  return json.settings;
}

export async function saveAdminSettingsRemote(
  partial: Partial<StoreSettings>
): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const res = await fetch('/api/admin/settings', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(partial),
  });
  return res.ok;
}

export async function fetchAdminCoupons(): Promise<Coupon[] | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch('/api/admin/coupons', { cache: 'no-store' });
  if (!res.ok) return null;
  const json = (await res.json()) as { mode?: string; coupons?: Coupon[] };
  if (json.mode !== 'supabase' || !Array.isArray(json.coupons)) return null;
  return json.coupons;
}

export async function upsertAdminCouponRemote(coupon: Coupon): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const res = await fetch('/api/admin/coupons', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(coupon),
  });
  return res.ok;
}

export async function toggleAdminCouponRemote(
  code: string,
  isActive: boolean
): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const res = await fetch('/api/admin/coupons', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, isActive }),
  });
  return res.ok;
}

export async function deleteAdminCouponRemote(code: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const res = await fetch(
    `/api/admin/coupons?code=${encodeURIComponent(code)}`,
    { method: 'DELETE' }
  );
  return res.ok;
}
