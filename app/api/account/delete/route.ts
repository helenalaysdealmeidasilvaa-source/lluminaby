import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import {
  deleteDemoCustomer,
  DEMO_CUSTOMER_COOKIE,
} from '@/lib/demoCustomersStore';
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
  let body: { confirmation?: unknown } = {};
  try {
    body = (await request.json()) as { confirmation?: unknown };
  } catch {
    return NextResponse.json(
      { error: 'Confirmação inválida.' },
      { status: 400 }
    );
  }

  if (body.confirmation !== 'EXCLUIR') {
    return NextResponse.json(
      { error: 'Digite EXCLUIR em letras maiúsculas para confirmar.' },
      { status: 400 }
    );
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient || !getSupabasePublicConfig()) {
    const cookieStore = await cookies();
    const demoId = cookieStore.get(DEMO_CUSTOMER_COOKIE)?.value;
    if (demoId) {
      deleteDemoCustomer(demoId);
    }
    const res = NextResponse.json({
      ok: true,
      mode: 'demo',
    });
    res.cookies.set(DEMO_CUSTOMER_COOKIE, '', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return res;
  }

  const userId = await resolveAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const { data: rpcData, error: rpcError } = await adminClient.rpc(
    'lgpd_delete_customer_data',
    { p_user_id: userId }
  );

  if (rpcError) {
    return NextResponse.json(
      { error: 'Não foi possível excluir os dados da conta.' },
      { status: 400 }
    );
  }

  await adminClient.auth.admin.deleteUser(userId);

  const ssrClient = await createServerSupabaseClient();
  if (ssrClient) {
    try {
      await ssrClient.auth.signOut();
    } catch {
      // Ignora erro de logout após remoção do usuário
    }
  }

  const ordersAnonymized =
    rpcData && typeof rpcData === 'object' && 'orders_anonymized' in rpcData
      ? Number((rpcData as { orders_anonymized?: number }).orders_anonymized ?? 0)
      : 0;

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    ordersAnonymized,
  });
}
