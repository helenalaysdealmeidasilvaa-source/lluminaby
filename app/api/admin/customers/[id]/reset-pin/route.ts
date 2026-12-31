import { NextResponse } from 'next/server';
import {
  isValidPin,
  normalizeWhatsappWithDdi,
} from '@/lib/customerAuth';
import {
  findDemoCustomerById,
  hashDemoPin,
  updateDemoCustomerPin,
} from '@/lib/demoCustomersStore';
import { getClientIp, hashRateLimitValue, resetRateLimit } from '@/lib/rateLimit';
import { requireAdminSession } from '@/lib/requireAdmin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || id.startsWith('guest-')) {
    return NextResponse.json(
      { error: 'Cliente sem conta cadastrada para redefinir PIN.' },
      { status: 400 }
    );
  }

  let body: { newPin?: unknown };
  try {
    body = (await request.json()) as { newPin?: unknown };
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const newPin = typeof body.newPin === 'string' ? body.newPin.trim() : '';
  if (!isValidPin(newPin)) {
    return NextResponse.json(
      { error: 'O novo PIN deve conter exatamente 6 números.' },
      { status: 400 }
    );
  }

  const adminClient = createAdminSupabaseClient();
  if (adminClient) {
    const { data: profile, error: profileErr } = await adminClient
      .from('profiles')
      .select('id, whatsapp, role')
      .eq('id', id)
      .maybeSingle();

    if (profileErr || !profile || profile.role !== 'customer') {
      return NextResponse.json(
        { error: 'Cliente não encontrada.' },
        { status: 404 }
      );
    }

    const { error: updateErr } = await adminClient.auth.admin.updateUserById(
      id,
      { password: newPin }
    );

    if (updateErr) {
      return NextResponse.json(
        { error: 'Não foi possível atualizar o PIN agora.' },
        { status: 500 }
      );
    }

    const normalizedWa = normalizeWhatsappWithDdi(String(profile.whatsapp ?? ''));
    const ipHash = await hashRateLimitValue(getClientIp(request));
    try {
      const tasks: Array<Promise<void>> = [
        resetRateLimit(`customer_login:ip:${ipHash}`),
      ];
      if (normalizedWa) {
        const waHash = await hashRateLimitValue(normalizedWa);
        tasks.push(resetRateLimit(`customer_login:wa:${waHash}`));
      }
      await Promise.all(tasks);
    } catch {
      // Não bloqueia reset de PIN caso limpeza do rate limit falhe
    }

    // Registra apenas auditoria do evento — NUNCA grava o PIN no banco ou log
    await adminClient.from('audit_log').insert({
      actor_id: session.sub !== 'demo-admin' ? session.sub : null,
      action: 'admin_reset_customer_pin',
      entity: 'profiles',
      entity_id: id,
      payload: {
        reset_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({ ok: true, mode: 'supabase' });
  }

  // Modo demo local
  const record = findDemoCustomerById(id);
  if (!record) {
    return NextResponse.json(
      { error: 'Cliente não encontrada.' },
      { status: 404 }
    );
  }

  updateDemoCustomerPin(id, await hashDemoPin(newPin));

  try {
    const [waHash, ipHash] = await Promise.all([
      hashRateLimitValue(record.normalizedWhatsapp),
      hashRateLimitValue(getClientIp(request)),
    ]);
    await Promise.all([
      resetRateLimit(`customer_login:wa:${waHash}`),
      resetRateLimit(`customer_login:ip:${ipHash}`),
    ]);
  } catch {
    // Ignora falha ao limpar contador
  }

  return NextResponse.json({ ok: true, mode: 'demo' });
}
