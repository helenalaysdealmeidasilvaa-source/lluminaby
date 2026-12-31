import { NextResponse } from 'next/server';
import {
  isValidNormalizedWhatsapp,
  isValidPin,
  normalizeLocalWhatsapp,
  normalizeWhatsappWithDdi,
  toInternalCustomerEmail,
} from '@/lib/customerAuth';
import {
  createDemoCustomer,
  DEMO_CUSTOMER_COOKIE,
  findDemoCustomerByWhatsapp,
  hashDemoPin,
  toPublicDemoCustomer,
} from '@/lib/demoCustomersStore';
import { formatWhatsAppBR } from '@/lib/format';
import {
  checkRateLimit,
  getClientIp,
  hashRateLimitValue,
  recordRateLimitHit,
} from '@/lib/rateLimit';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';

const REGISTER_MAX_ATTEMPTS = 10;
const REGISTER_BLOCK_MINUTES = 15;
const REGISTER_WINDOW_MINUTES = 15;

async function linkGuestOrders(
  adminClient: SupabaseClient,
  userId: string,
  localWhatsapp: string
): Promise<void> {
  if (!localWhatsapp) return;
  try {
    const { data: unlinked } = await adminClient
      .from('orders')
      .select('id, customer_whatsapp')
      .is('user_id', null);

    if (!unlinked || unlinked.length === 0) return;
    const matchingIds = unlinked
      .filter((row) => normalizeLocalWhatsapp(String(row.customer_whatsapp ?? '')) === localWhatsapp)
      .map((row) => row.id as string);

    if (matchingIds.length > 0) {
      await adminClient
        .from('orders')
        .update({ user_id: userId })
        .in('id', matchingIds)
        .is('user_id', null);
    }
  } catch {
    // Não bloqueia cadastro se vínculo de pedidos antigos falhar
  }
}

export async function POST(request: Request) {
  let body: {
    fullName?: unknown;
    whatsapp?: unknown;
    pin?: unknown;
    confirmPin?: unknown;
    marketingOptIn?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const fullName = typeof body.fullName === 'string' ? body.fullName.trim().replace(/\s+/g, ' ') : '';
  const rawWhatsapp = typeof body.whatsapp === 'string' ? body.whatsapp : '';
  const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
  const confirmPin =
    typeof body.confirmPin === 'string' ? body.confirmPin.trim() : undefined;
  const marketingOptIn = Boolean(body.marketingOptIn);

  if (fullName.length < 2 || fullName.length > 120) {
    return NextResponse.json(
      { error: 'Informe seu nome completo (mínimo 2 caracteres).' },
      { status: 400 }
    );
  }

  const normalizedWhatsapp = normalizeWhatsappWithDdi(rawWhatsapp);
  if (!isValidNormalizedWhatsapp(normalizedWhatsapp)) {
    return NextResponse.json(
      { error: 'Informe um WhatsApp válido com DDD: (XX) XXXXX-XXXX.' },
      { status: 400 }
    );
  }

  if (!isValidPin(pin)) {
    return NextResponse.json(
      { error: 'O PIN deve conter exatamente 6 números.' },
      { status: 400 }
    );
  }

  if (confirmPin !== undefined && confirmPin !== pin) {
    return NextResponse.json(
      { error: 'Os PINs digitados não coincidem.' },
      { status: 400 }
    );
  }

  const ipHash = await hashRateLimitValue(getClientIp(request));
  const ipKey = `customer_register:ip:${ipHash}`;

  try {
    const check = await checkRateLimit(ipKey, REGISTER_WINDOW_MINUTES);
    if (!check.allowed) {
      return NextResponse.json(
        {
          error: 'Muitas tentativas de cadastro. Aguarde alguns minutos.',
          retryAfterSeconds: Math.max(check.retryAfterSeconds, 1),
        },
        {
          status: 429,
          headers: { 'Retry-After': String(Math.max(check.retryAfterSeconds, 1)) },
        }
      );
    }
    await recordRateLimitHit(
      ipKey,
      REGISTER_MAX_ATTEMPTS,
      REGISTER_BLOCK_MINUTES,
      REGISTER_WINDOW_MINUTES
    );
  } catch {
    // Segue caso o rate limit auxiliar falhe pontualmente
  }

  const localWhatsapp = normalizeLocalWhatsapp(normalizedWhatsapp);
  const formattedWhatsapp = formatWhatsAppBR(localWhatsapp);
  const pubCfg = getSupabasePublicConfig();
  const adminClient = createAdminSupabaseClient();

  if (pubCfg && adminClient) {
    const internalEmail = toInternalCustomerEmail(normalizedWhatsapp);

    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email: internalEmail,
        password: pin,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          whatsapp: formattedWhatsapp,
        },
      });

    if (createError || !created.user) {
      const msg = (createError?.message || '').toLowerCase();
      if (msg.includes('already') || msg.includes('exists') || msg.includes('registered')) {
        return NextResponse.json(
          { error: 'Já existe uma conta com este WhatsApp. Entre com seu PIN.' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: 'Não foi possível criar sua conta agora. Tente novamente.' },
        { status: 400 }
      );
    }

    const userId = created.user.id;
    const { error: profileError } = await adminClient.from('profiles').insert({
      id: userId,
      full_name: fullName,
      whatsapp: normalizedWhatsapp,
      whatsapp_verified: true,
      role: 'customer',
      marketing_opt_in: marketingOptIn,
    });

    if (profileError) {
      await adminClient.auth.admin.deleteUser(userId).catch(() => {});
      return NextResponse.json(
        { error: 'Não foi possível finalizar o cadastro do perfil.' },
        { status: 500 }
      );
    }

    await linkGuestOrders(adminClient, userId, localWhatsapp);

    const ssrClient = await createServerSupabaseClient();
    if (ssrClient) {
      await ssrClient.auth.signInWithPassword({
        email: internalEmail,
        password: pin,
      });
    }

    return NextResponse.json({
      ok: true,
      mode: 'supabase',
      customer: {
        id: userId,
        fullName,
        whatsapp: formattedWhatsapp,
        verified: true,
        marketingOptIn,
      },
    });
  }

  // Fallback gracioso em modo demo local (sem Supabase)
  const existingDemo = findDemoCustomerByWhatsapp(normalizedWhatsapp);
  if (existingDemo) {
    return NextResponse.json(
      { error: 'Já existe uma conta com este WhatsApp. Entre com seu PIN.' },
      { status: 409 }
    );
  }

  const demoRecord = createDemoCustomer({
    id: `demo-cli-${crypto.randomUUID()}`,
    fullName,
    whatsapp: formattedWhatsapp,
    normalizedWhatsapp,
    pinHash: await hashDemoPin(pin),
    marketingOptIn,
    createdAt: new Date().toISOString(),
  });

  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase() ?? '';
  const isLocalhost =
    host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local');
  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.url.startsWith('https://');

  const response = NextResponse.json({
    ok: true,
    mode: 'demo',
    customer: toPublicDemoCustomer(demoRecord),
  });

  response.cookies.set(DEMO_CUSTOMER_COOKIE, demoRecord.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps || (process.env.NODE_ENV === 'production' && !isLocalhost),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
