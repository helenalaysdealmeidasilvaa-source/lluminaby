// Rate limiter server-side para proteger login do Admin, login de clientes e pedidos.
// Usa as RPCs PostgreSQL de supabase/supabase-03-seguranca-lgpd.sql quando
// NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY estiverem configurados;
// caso contrário, aplica a mesma regra em memória (4 tentativas -> 10 min de bloqueio).
// NUNCA importar este arquivo em componentes 'use client'.

export interface RateLimitCheckResult {
  allowed: boolean;
  attempts: number;
  retryAfterSeconds: number;
  blockedUntil?: string | null;
}

export interface RateLimitHitResult {
  blocked: boolean;
  attempts: number;
  remainingAttempts: number;
  retryAfterSeconds: number;
}

interface MemoryEntry {
  attempts: number;
  windowStartMs: number;
  blockedUntilMs: number | null;
}

const globalForRateLimit = globalThis as unknown as {
  __luminaRateLimitStore?: Map<string, MemoryEntry>;
};

function getMemoryStore(): Map<string, MemoryEntry> {
  if (!globalForRateLimit.__luminaRateLimitStore) {
    globalForRateLimit.__luminaRateLimitStore = new Map<string, MemoryEntry>();
  }
  return globalForRateLimit.__luminaRateLimitStore;
}

function getSupabaseAdminConfig(): { url: string; serviceRoleKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return { url: url.replace(/\/+$/, ''), serviceRoleKey };
}

export async function hashRateLimitValue(raw: string): Promise<string> {
  const normalized = raw.trim().toLowerCase();
  const bytes = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

async function callSupabaseRpc<T>(
  cfg: { url: string; serviceRoleKey: string },
  rpcName: string,
  body: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`${cfg.url}/rest/v1/rpc/${rpcName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${cfg.serviceRoleKey}`,
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Rate limit RPC ${rpcName} failed (${res.status})`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const raw = await res.text();
  if (raw.trim().length === 0) {
    return undefined as T;
  }

  return JSON.parse(raw) as T;
}

export async function checkRateLimit(
  rateKey: string,
  windowMinutes = 15
): Promise<RateLimitCheckResult> {
  const cfg = getSupabaseAdminConfig();
  if (cfg) {
    const data = await callSupabaseRpc<{
      allowed: boolean;
      attempts: number;
      retry_after_seconds: number;
      blocked_until?: string | null;
    }>(cfg, 'check_rate_limit', {
      p_key: rateKey,
      p_window_minutes: windowMinutes,
    });
    return {
      allowed: Boolean(data.allowed),
      attempts: Number(data.attempts ?? 0),
      retryAfterSeconds: Math.max(0, Number(data.retry_after_seconds ?? 0)),
      blockedUntil: data.blocked_until ?? null,
    };
  }

  const store = getMemoryStore();
  const entry = store.get(rateKey);
  if (!entry) {
    return { allowed: true, attempts: 0, retryAfterSeconds: 0 };
  }

  const now = Date.now();
  if (entry.blockedUntilMs !== null && entry.blockedUntilMs > now) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((entry.blockedUntilMs - now) / 1000)
    );
    return {
      allowed: false,
      attempts: entry.attempts,
      retryAfterSeconds,
      blockedUntil: new Date(entry.blockedUntilMs).toISOString(),
    };
  }

  if (
    (entry.blockedUntilMs !== null && entry.blockedUntilMs <= now) ||
    entry.windowStartMs + windowMinutes * 60_000 < now
  ) {
    store.delete(rateKey);
    return { allowed: true, attempts: 0, retryAfterSeconds: 0 };
  }

  return { allowed: true, attempts: entry.attempts, retryAfterSeconds: 0 };
}

export async function recordRateLimitHit(
  rateKey: string,
  maxAttempts = 4,
  blockMinutes = 10,
  windowMinutes = 15
): Promise<RateLimitHitResult> {
  const cfg = getSupabaseAdminConfig();
  if (cfg) {
    const data = await callSupabaseRpc<{
      blocked: boolean;
      attempts: number;
      remaining_attempts: number;
      retry_after_seconds: number;
    }>(cfg, 'record_rate_limit_hit', {
      p_key: rateKey,
      p_max_attempts: maxAttempts,
      p_block_minutes: blockMinutes,
      p_window_minutes: windowMinutes,
    });
    return {
      blocked: Boolean(data.blocked),
      attempts: Number(data.attempts ?? 1),
      remainingAttempts: Math.max(0, Number(data.remaining_attempts ?? 0)),
      retryAfterSeconds: Math.max(0, Number(data.retry_after_seconds ?? 0)),
    };
  }

  const store = getMemoryStore();
  const now = Date.now();
  const existing = store.get(rateKey);

  let attempts = 1;
  let windowStartMs = now;
  let blockedUntilMs: number | null = null;
  let retryAfterSeconds = 0;

  if (
    existing &&
    existing.windowStartMs + windowMinutes * 60_000 >= now &&
    (existing.blockedUntilMs === null || existing.blockedUntilMs > now)
  ) {
    attempts = existing.attempts + 1;
    windowStartMs = existing.windowStartMs;
    blockedUntilMs = existing.blockedUntilMs;
  }

  if (attempts >= maxAttempts) {
    blockedUntilMs = now + blockMinutes * 60_000;
    retryAfterSeconds = blockMinutes * 60;
  }

  store.set(rateKey, { attempts, windowStartMs, blockedUntilMs });

  return {
    blocked: blockedUntilMs !== null && blockedUntilMs > now,
    attempts,
    remainingAttempts: Math.max(0, maxAttempts - attempts),
    retryAfterSeconds,
  };
}

export async function resetRateLimit(rateKey: string): Promise<void> {
  const cfg = getSupabaseAdminConfig();
  if (cfg) {
    await callSupabaseRpc<void>(cfg, 'reset_rate_limit', { p_key: rateKey });
    return;
  }
  getMemoryStore().delete(rateKey);
}
