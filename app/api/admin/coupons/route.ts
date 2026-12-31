import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/requireAdmin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { DbCouponRow, mapDbCouponToCoupon } from '@/services/mappers';
import { Coupon } from '@/types/lumina';

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo', coupons: [] });
  }

  const { data, error } = await client
    .from('coupons')
    .select('code, discount_percent, min_order_value, is_active')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao listar cupons.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    coupons: (data as DbCouponRow[]).map(mapDbCouponToCoupon),
  });
}

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo' });
  }

  let body: Partial<Coupon>;
  try {
    body = (await request.json()) as Partial<Coupon>;
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const code = body.code?.trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: 'Código obrigatório.' }, { status: 400 });
  }

  const { error } = await client.from('coupons').upsert(
    {
      code,
      discount_percent: Number(body.discountPercent ?? 10),
      min_order_value: Number(body.minOrderValue ?? 0),
      is_active: body.isActive ?? true,
    },
    { onConflict: 'code' }
  );

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao salvar cupom.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, mode: 'supabase' });
}

export async function PATCH(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo' });
  }

  let body: { code?: string; isActive?: boolean };
  try {
    body = (await request.json()) as { code?: string; isActive?: boolean };
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  if (!body.code || typeof body.isActive !== 'boolean') {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const { error } = await client
    .from('coupons')
    .update({ is_active: body.isActive })
    .eq('code', body.code.toUpperCase());

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao atualizar cupom.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, mode: 'supabase' });
}

export async function DELETE(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo' });
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code')?.toUpperCase();
  if (!code) {
    return NextResponse.json({ error: 'Código obrigatório.' }, { status: 400 });
  }

  const { error } = await client.from('coupons').delete().eq('code', code);
  if (error) {
    return NextResponse.json(
      { error: 'Erro ao excluir cupom.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, mode: 'supabase' });
}
