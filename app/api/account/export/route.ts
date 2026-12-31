import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';

async function resolveAuthenticatedUserId(request: Request): Promise<string | null> {
  const ssrClient = await createServerSupabaseClient();
  if (ssrClient) {
    const {
      data: { user },
    } = await ssrClient.auth.getUser();
    if (user?.id) return user.id;
  }

  const authHeader = request.headers.get('authorization');
  const pubCfg = getSupabasePublicConfig();
  if (authHeader?.startsWith('Bearer ') && pubCfg) {
    const token = authHeader.slice(7).trim();
    const anon = createClient(pubCfg.url, pubCfg.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data } = await anon.auth.getUser(token);
    if (data.user?.id) return data.user.id;
  }

  return null;
}

export async function POST(request: Request) {
  const adminClient = createAdminSupabaseClient();
  if (!adminClient || !getSupabasePublicConfig()) {
    return NextResponse.json({
      ok: true,
      mode: 'demo',
      message: 'Exportação pronta no cliente para o modo demonstrativo.',
    });
  }

  const userId = await resolveAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const [profileRes, addressesRes, favoritesRes, ordersRes, reviewsRes] =
    await Promise.all([
      adminClient.from('profiles').select('*').eq('id', userId).maybeSingle(),
      adminClient.from('addresses').select('*').eq('user_id', userId),
      adminClient.from('favorites').select('*').eq('user_id', userId),
      adminClient
        .from('orders')
        .select('*, order_items(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      adminClient.from('reviews').select('*').eq('user_id', userId),
    ]);

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    exportedAt: new Date().toISOString(),
    data: {
      profile: profileRes.data ?? null,
      addresses: addressesRes.data ?? [],
      favorites: favoritesRes.data ?? [],
      orders: ordersRes.data ?? [],
      reviews: reviewsRes.data ?? [],
    },
  });
}
