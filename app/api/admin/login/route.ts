import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  signAdminSession,
} from '@/lib/adminSession';
import {
  checkRateLimit,
  getClientIp,
  hashRateLimitValue,
  recordRateLimitHit,
  resetRateLimit,
} from '@/lib/rateLimit';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getSupabasePublicConfig } from '@/lib/supabase/config';

const MAX_ATTEMPTS = 4;
const BLOCK_MINUTES = 10;
const WINDOW_MINUTES = 15;
const GENERIC_AUTH_ERROR = 'E-mail ou senha inválidos.';

async function safeEquals(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const ba = new Uint8Array(ha);
  const bb = new Uint8Array(hb);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i += 1) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

async function authenticateWithSupabase(
  email: string,
  password: string
): Promise<{ ok: true; userId: string; email: string } | { ok: false }> {
  const pubCfg = getSupabasePublicConfig();
  const adminClient = createAdminSupabaseClient();
  if (!pubCfg || !adminClient) {
    return { ok: false };
  }

  const anonClient = createClient(pubCfg.url, pubCfg.anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data, error } = await anonClient.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { ok: false };
  }

  // Valida profiles.role in ('admin', 'assistant') via service_role
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .maybeSingle();

  if (
    profileError ||
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'assistant')
  ) {
    return { ok: false };
  }

  return {
    ok: true,
    userId: data.user.id,
    email: data.user.email ?? email,
  };
}

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 400 });
  }

  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 400 });
  }

  const ipHash = await hashRateLimitValue(getClientIp(request));
  const emailHash = await hashRateLimitValue(email);
  const ipKey = `admin_login:ip:${ipHash}`;
  const emailKey = `admin_login:email:${emailHash}`;

  try {
    const [ipCheck, emailCheck] = await Promise.all([
      checkRateLimit(ipKey, WINDOW_MINUTES),
      checkRateLimit(emailKey, WINDOW_MINUTES),
    ]);

    if (!ipCheck.allowed || !emailCheck.allowed) {
      const retryAfterSeconds = Math.max(
        ipCheck.retryAfterSeconds,
        emailCheck.retryAfterSeconds,
        1
      );
      return NextResponse.json(
        {
          error: 'Muitas tentativas. Aguarde antes de tentar novamente.',
          retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(retryAfterSeconds),
            'X-Robots-Tag': 'noindex, nofollow, noarchive',
          },
        }
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Serviço temporariamente indisponível. Tente novamente.' },
      { status: 503 }
    );
  }

  const hasSupabase =
    Boolean(getSupabasePublicConfig()) && Boolean(createAdminSupabaseClient());

  let authUser: { userId: string; email: string } | null = null;

  if (hasSupabase) {
    const supaResult = await authenticateWithSupabase(email, password);
    if (supaResult.ok) {
      authUser = { userId: supaResult.userId, email: supaResult.email };
    }
  } else {
    // Modo demo local (sem Supabase)
    const hasProductionHosts =
      Boolean(process.env.NEXT_PUBLIC_STORE_HOST) &&
      Boolean(process.env.ADMIN_HOST || process.env.NEXT_PUBLIC_ADMIN_HOST);
    const demoEmail =
      process.env.ADMIN_DEMO_EMAIL?.trim().toLowerCase() ||
      (!hasProductionHosts ? 'admin@lumina.demo' : '');
    const demoPassword =
      process.env.ADMIN_DEMO_PASSWORD ||
      (!hasProductionHosts ? 'LuminaDemo#2026' : '');

    if (demoEmail && demoPassword) {
      const [emailOk, passOk] = await Promise.all([
        safeEquals(email, demoEmail),
        safeEquals(password, demoPassword),
      ]);
      if (emailOk && passOk) {
        authUser = { userId: 'demo-admin', email: demoEmail };
      }
    }
  }

  if (!authUser) {
    const [ipHit, emailHit] = await Promise.all([
      recordRateLimitHit(ipKey, MAX_ATTEMPTS, BLOCK_MINUTES, WINDOW_MINUTES),
      recordRateLimitHit(emailKey, MAX_ATTEMPTS, BLOCK_MINUTES, WINDOW_MINUTES),
    ]);

    if (ipHit.blocked || emailHit.blocked) {
      const retryAfterSeconds = Math.max(
        ipHit.retryAfterSeconds,
        emailHit.retryAfterSeconds,
        BLOCK_MINUTES * 60
      );
      return NextResponse.json(
        {
          error: 'Muitas tentativas. Aguarde antes de tentar novamente.',
          retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(retryAfterSeconds),
            'X-Robots-Tag': 'noindex, nofollow, noarchive',
          },
        }
      );
    }

    const remainingAttempts = Math.min(
      ipHit.remainingAttempts,
      emailHit.remainingAttempts
    );
    return NextResponse.json(
      {
        error: GENERIC_AUTH_ERROR,
        remainingAttempts,
      },
      {
        status: 401,
        headers: {
          'X-Robots-Tag': 'noindex, nofollow, noarchive',
        },
      }
    );
  }

  try {
    await Promise.all([resetRateLimit(ipKey), resetRateLimit(emailKey)]);
  } catch {
    // Falha ao limpar rate limit não deve bloquear login já autenticado
  }

  const token = await signAdminSession({
    sub: authUser.userId,
    email: authUser.email,
    role: 'admin',
  });

  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase() ?? '';
  const isLocalhost =
    host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local');
  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.url.startsWith('https://');

  const response = NextResponse.json(
    { ok: true },
    {
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
      },
    }
  );

  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps || (process.env.NODE_ENV === 'production' && !isLocalhost),
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });

  return response;
}
