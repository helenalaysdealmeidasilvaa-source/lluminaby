import { NextResponse } from 'next/server';
import { DEMO_CUSTOMER_COOKIE } from '@/lib/demoCustomersStore';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function POST() {
  const ssrClient = await createServerSupabaseClient();
  if (ssrClient) {
    try {
      await ssrClient.auth.signOut();
    } catch {
      // Ignora erro de logout remoto e limpa cookies locais
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(DEMO_CUSTOMER_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
