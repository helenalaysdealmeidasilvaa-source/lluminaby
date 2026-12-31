import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { normalizeLocalWhatsapp } from '@/lib/customerAuth';
import {
  DEMO_CUSTOMER_COOKIE,
  findDemoCustomerById,
  toPublicDemoCustomer,
} from '@/lib/demoCustomersStore';
import { formatWhatsAppBR } from '@/lib/format';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { DbOrderRow, mapDbOrderToOrder } from '@/services/mappers';

export async function GET() {
  const pubCfg = getSupabasePublicConfig();
  const adminClient = createAdminSupabaseClient();

  if (pubCfg && adminClient) {
    const ssrClient = await createServerSupabaseClient();
    if (!ssrClient) {
      return NextResponse.json({ ok: true, mode: 'supabase', customer: null, orders: [] });
    }

    const {
      data: { user },
    } = await ssrClient.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: true, mode: 'supabase', customer: null, orders: [] });
    }

    const [profileRes, ordersRes] = await Promise.all([
      adminClient
        .from('profiles')
        .select('id, full_name, whatsapp, whatsapp_verified, marketing_opt_in')
        .eq('id', user.id)
        .maybeSingle(),
      adminClient
        .from('orders')
        .select('*, order_items(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    const rawWa = profileRes.data?.whatsapp ?? '';
    const formattedWa = rawWa
      ? formatWhatsAppBR(normalizeLocalWhatsapp(rawWa))
      : '';

    return NextResponse.json({
      ok: true,
      mode: 'supabase',
      customer: {
        id: user.id,
        fullName:
          profileRes.data?.full_name ||
          (typeof user.user_metadata?.full_name === 'string'
            ? user.user_metadata.full_name
            : 'Cliente'),
        whatsapp: formattedWa,
        verified: Boolean(profileRes.data?.whatsapp_verified ?? true),
        marketingOptIn: Boolean(profileRes.data?.marketing_opt_in ?? false),
      },
      orders: ((ordersRes.data ?? []) as DbOrderRow[]).map(mapDbOrderToOrder),
    });
  }

  // Modo demo local
  const cookieStore = await cookies();
  const demoId = cookieStore.get(DEMO_CUSTOMER_COOKIE)?.value;
  if (!demoId) {
    return NextResponse.json({ ok: true, mode: 'demo', customer: null, orders: [] });
  }
  const record = findDemoCustomerById(demoId);
  if (!record) {
    return NextResponse.json({ ok: true, mode: 'demo', customer: null, orders: [] });
  }

  return NextResponse.json({
    ok: true,
    mode: 'demo',
    customer: toPublicDemoCustomer(record),
    orders: [],
  });
}
