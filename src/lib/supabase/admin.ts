import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function getSupabaseServiceConfig(): {
  url: string;
  serviceRoleKey: string;
} | null {
  if (typeof window !== 'undefined') return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

export function isSupabaseAdminConfigured(): boolean {
  return getSupabaseServiceConfig() !== null;
}

// Cliente exclusivo de servidor (service_role). NUNCA importar em 'use client'.
export function createAdminSupabaseClient(): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    throw new Error(
      'createAdminSupabaseClient não pode ser executado no navegador.'
    );
  }

  const cfg = getSupabaseServiceConfig();
  if (!cfg) return null;

  return createClient(cfg.url, cfg.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
