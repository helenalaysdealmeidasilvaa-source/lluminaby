import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/requireAdmin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { DbOrderRow, mapDbOrderToOrder } from '@/services/mappers';
import { OrderStatus } from '@/types/lumina';

const VALID_STATUSES: OrderStatus[] = [
  'novo',
  'aguardando_contato',
  'confirmado',
  'separando',
  'pronto_retirada',
  'saiu_entrega',
  'entregue',
  'cancelado',
];

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo', orders: [] });
  }

  const { data, error } = await client
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao listar pedidos.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    orders: (data as DbOrderRow[]).map(mapDbOrderToOrder),
  });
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

  let body: { orderId?: string; status?: OrderStatus; note?: string };
  try {
    body = (await request.json()) as {
      orderId?: string;
      status?: OrderStatus;
      note?: string;
    };
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  if (!body.orderId || !body.status || !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json(
      { error: 'Pedido ou status inválido.' },
      { status: 400 }
    );
  }

  const { error } = await client
    .from('orders')
    .update({ status: body.status })
    .eq('id', body.orderId);

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao atualizar status do pedido.' },
      { status: 400 }
    );
  }

  // O trigger trg_orders_status_log já registra automaticamente no Supabase;
  // caso haja uma nota manual adicional, salva em order_status_history.
  if (body.note?.trim()) {
    await client.from('order_status_history').insert({
      order_id: body.orderId,
      status: body.status,
      note: body.note.trim(),
      changed_by: session.sub !== 'demo-admin' ? session.sub : null,
    });
  }

  return NextResponse.json({ ok: true, mode: 'supabase' });
}
