// Edge + Node compatible HMAC-SHA256 admin session token helper
// NUNCA importar este arquivo em componentes 'use client'.

export const ADMIN_SESSION_COOKIE = 'lumina_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 horas

export interface AdminSessionPayload {
  sub: string;
  email: string;
  role: 'admin';
  exp: number; // unix timestamp in seconds
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  const hasSupabase =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const hasProductionHosts =
    Boolean(process.env.NEXT_PUBLIC_STORE_HOST) &&
    Boolean(process.env.ADMIN_HOST || process.env.NEXT_PUBLIC_ADMIN_HOST);

  if (hasSupabase || hasProductionHosts) {
    throw new Error(
      'ADMIN_SESSION_SECRET precisa estar configurado (mínimo 16 caracteres).'
    );
  }
  // Fallback apenas para modo demo/local sem Supabase nem subdomínios de produção
  return 'lumina-local-demo-session-secret-change-in-prod-2026';
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const binary = atob(normalized);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function signAdminSession(
  input: Omit<AdminSessionPayload, 'exp'> & { maxAgeSeconds?: number }
): Promise<string> {
  const secret = getSessionSecret();
  const payload: AdminSessionPayload = {
    sub: input.sub,
    email: input.email,
    role: 'admin',
    exp:
      Math.floor(Date.now() / 1000) +
      (input.maxAgeSeconds ?? ADMIN_SESSION_MAX_AGE_SECONDS),
  };

  const payloadB64 = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(payloadB64)
  );
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuffer));
  return `${payloadB64}.${sigB64}`;
}

export async function verifyAdminSession(
  token: string | undefined | null
): Promise<AdminSessionPayload | null> {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const secret = getSessionSecret();
    const key = await importHmacKey(secret);
    const expectedBuffer = await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(payloadB64)
    );
    const expectedBytes = new Uint8Array(expectedBuffer);
    const receivedBytes = base64UrlToBytes(sigB64);

    if (!timingSafeEqual(expectedBytes, receivedBytes)) {
      return null;
    }

    const decoded = JSON.parse(
      decoder.decode(base64UrlToBytes(payloadB64))
    ) as Partial<AdminSessionPayload>;

    if (
      decoded.role !== 'admin' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }

    if (decoded.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }

    return decoded as AdminSessionPayload;
  } catch {
    return null;
  }
}
