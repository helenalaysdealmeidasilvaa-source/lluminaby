'use client';

import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { Product } from '@/types/lumina';
import { DbProductRow, mapDbProductToProduct } from './mappers';

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function fetchPublicProducts(): Promise<Product[] | null> {
  const client = createBrowserSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from('products')
    .select('*, categories(name, slug), brands(name, slug), product_variants(*)')
    .eq('is_active', true)
    .order('is_featured_hero', { ascending: false })
    .order('hero_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error || !data) return null;
  return (data as DbProductRow[]).map(mapDbProductToProduct);
}

export async function fetchAdminProducts(): Promise<Product[] | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch('/api/admin/products', { cache: 'no-store' });
  if (!res.ok) return null;
  const json = (await res.json()) as { mode?: string; products?: Product[] };
  if (json.mode !== 'supabase' || !Array.isArray(json.products)) return null;
  return json.products;
}

export async function createAdminProductRemote(
  product: Omit<Product, 'id'>
): Promise<Product | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { product?: Product | null };
  return json.product ?? null;
}

export async function updateAdminProductRemote(
  id: string,
  partial: Partial<Product>
): Promise<Product | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch('/api/admin/products', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, partial }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { product?: Product | null };
  return json.product ?? null;
}

export async function deleteAdminProductRemote(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return res.ok;
}

export async function uploadProductMedia(file: File): Promise<{
  ok: boolean;
  url?: string;
  error?: string;
}> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      ok: false,
      error: 'Formato inválido. Envie apenas PNG, JPG ou WebP.',
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'Imagem muito grande. O tamanho máximo é 5 MB.',
    };
  }

  if (isSupabaseConfigured()) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      body: formData,
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      url?: string;
      error?: string;
    };
    if (!res.ok || !json.url) {
      return {
        ok: false,
        error: json.error || 'Falha ao enviar imagem para o Supabase Storage.',
      };
    }
    return { ok: true, url: json.url };
  }

  // Fallback modo demo: DataURL local
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve({ ok: true, url: reader.result });
      } else {
        resolve({ ok: false, error: 'Não foi possível ler o arquivo.' });
      }
    };
    reader.onerror = () =>
      resolve({ ok: false, error: 'Não foi possível ler o arquivo.' });
    reader.readAsDataURL(file);
  });
}
