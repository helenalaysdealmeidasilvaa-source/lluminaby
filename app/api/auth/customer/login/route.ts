import { NextResponse } from 'next/server';
import {
  isValidNormalizedWhatsapp,
  isValidPin,
  normalizeLocalWhatsapp,
  normalizeWhatsappWithDdi,
  toInternalCustomerEmail,
} from '@/lib/customerAuth';
import {
  DEMO_CUSTOMER_COOKIE,
  findDemoCustomerByWhatsapp,
  toPublicDemoCustomer,
  verifyDemoPin,
} from '@/lib/demoCustomersStore';
import { formatWhatsAppBR } from '@/lib/format';
import {
  checkRateLimit,
  getClientIp,
  hashRateLimitValue,
  recordRateLimitHit,
  resetRateLimit,
} from '@/lib/rateLimit';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';

const MAX_ATTEMPTS = 4;
const BLOCK_MINUTES = 10;
const WINDOW_MINUTES = 15;
const GENERIC_ERROR = 'WhatsApp ou PIN inválidos.';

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
    // Não bloqueia login caso vínculo auxiliar falhe
  }
}

export async function POST(request: Request) {
  let body: { whatsapp?: unknown; pin?: unknown };
  try {
    body = (await request.json()) as { whatsapp?: unknown; pin?: unknown };
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const rawWhatsapp = typeof body.whatsapp === 'string' ? body.whatsapp : '';
  const pin = typeof body.pin === 'string' ? body.pin.trim() : '';

  const normalizedWhatsapp = normalizeWhatsappWithDdi(rawWhatsapp);
  if (!isValidNormalizedWhatsapp(normalizedWhatsapp) || !isValidPin(pin)) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const ipHash = await hashRateLimitValue(getClientIp(request));
  const waHash = await hashRateLimitValue(normalizedWhatsapp);
  const ipKey = `customer_login:ip:${ipHash}`;
  const waKey = `customer_login:wa:${waHash}`;

  try {
    const [ipCheck, waCheck] = await Promise.all([
      checkRateLimit(ipKey, WINDOW_MINUTES),
      checkRateLimit(waKey, WINDOW_MINUTES),
    ]);

    if (!ipCheck.allowed || !waCheck.allowed) {
      const retryAfterSeconds = Math.max(
        ipCheck.retryAfterSeconds,
        waCheck.retryAfterSeconds,
        1
      );
      return NextResponse.json(
        {
          error: 'Muitas tentativas. Aguarde antes de tentar novamente.',
          retryAfterSeconds,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(retryAfterSeconds) },
        }
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Serviço temporariamente indisponível. Tente novamente.' },
      { status: 503 }
    );
  }

  const localWhatsapp = normalizeLocalWhatsapp(normalizedWhatsapp);
  const formattedWhatsapp = formatWhatsAppBR(localWhatsapp);
  const pubCfg = getSupabasePublicConfig();
  const adminClient = createAdminSupabaseClient();

  if (pubCfg && adminClient) {
    const internalEmail = toInternalCustomerEmail(normalizedWhatsapp);
    const ssrClient = await createServerSupabaseClient();
    if (!ssrClient) {
      return NextResponse.json(
        { error: 'Serviço temporariamente indisponível.' },
        { status: 503 }
      );
    }

    const { data, error } = await ssrClient.auth.signInWithPassword({
      email: internalEmail,
      password: pin,
    });

    if (error || !data.user) {
      const [ipHit, waHit] = await Promise.all([
        recordRateLimitHit(ipKey, MAX_ATTEMPTS, BLOCK_MINUTES, WINDOW_MINUTES),
        recordRateLimitHit(waKey, MAX_ATTEMPTS, BLOCK_MINUTES, WINDOW_MINUTES),
      ]);

      if (ipHit.blocked || waHit.blocked) {
        const retryAfterSeconds = Math.max(
          ipHit.retryAfterSeconds,
          waHit.retryAfterSeconds,
          BLOCK_MINUTES * 60
        );
        return NextResponse.json(
          {
            error: 'Muitas tentativas. Aguarde antes de tentar novamente.',
            retryAfterSeconds,
          },
          {
            status: 429,
            headers: { 'Retry-After': String(retryAfterSeconds) },
          }
        );
      }

      const remainingAttempts = Math.min(
        ipHit.remainingAttempts,
        waHit.remainingAttempts
      );
      return NextResponse.json(
        { error: GENERIC_ERROR, remainingAttempts },
        { status: 401 }
      );
    }

    try {
      await Promise.all([resetRateLimit(ipKey), resetRateLimit(waKey)]);
    } catch {
      // Falha ao limpar rate limit não deve bloquear login válido
    }

    await linkGuestOrders(adminClient, data.user.id, localWhatsapp);

    const { data: profile } = await adminClient
      .from('profiles')
      .select('id, full_name, whatsapp, whatsapp_verified, marketing_opt_in, role')
      .eq('id', data.user.id)
      .maybeSingle();

    const displayName =
      profile?.full_name ||
      (typeof data.user.user_metadata?.full_name === 'string'
        ? data.user.user_metadata.full_name
        : 'Cliente');

    return NextResponse.json({
      ok: true,
      mode: 'supabase',
      customer: {
        id: data.user.id,
        fullName: displayName,
        whatsapp: formattedWhatsapp,
        verified: profile ? Boolean(profile.whatsapp_verified) : true,
        marketingOptIn: profile ? Boolean(profile.marketing_opt_in) : false,
      },
    });
  }

  // Fallback gracioso em modo demo local (sem Supabase)
  const record = findDemoCustomerByWhatsapp(normalizedWhatsapp);
  const validPin = record ? await verifyDemoPin(pin, record.pinHash) : false;

  if (!record || !validPin) {
    const [ipHit, waHit] = await Promise.all([
      recordRateLimitHit(ipKey, MAX_ATTEMPTS, BLOCK_MINUTES, WINDOW_MINUTES),
      recordRateLimitHit(waKey, MAX_ATTEMPTS, BLOCK_MINUTES, WINDOW_MINUTES),
    ]);

    if (ipHit.blocked || waHit.blocked) {
      const retryAfterSeconds = Math.max(
        ipHit.retryAfterSeconds,
        waHit.retryAfterSeconds,
        BLOCK_MINUTES * 60
      );
      return NextResponse.json(
        {
          error: 'Muitas tentativas. Aguarde antes de tentar novamente.',
          retryAfterSeconds,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(retryAfterSeconds) },
        }
      );
    }

    const remainingAttempts = Math.min(
      ipHit.remainingAttempts,
      waHit.remainingAttempts
    );
    return NextResponse.json(
      { error: GENERIC_ERROR, remainingAttempts },
      { status: 401 }
    );
  }

  try {
    await Promise.all([resetRateLimit(ipKey), resetRateLimit(waKey)]);
  } catch {
    // Ignora falha ao limpar contador
  }

  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase() ?? '';
  const isLocalhost =
    host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local');
  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.url.startsWith('https://');

  const response = NextResponse.json({
    ok: true,
    mode: 'demo',
    customer: toPublicDemoCustomer(record),
  });

  response.cookies.set(DEMO_CUSTOMER_COOKIE, record.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps || (process.env.NODE_ENV === 'production' && !isLocalhost),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
