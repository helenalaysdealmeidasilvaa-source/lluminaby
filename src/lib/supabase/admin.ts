import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseServiceConfig } from './config';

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
