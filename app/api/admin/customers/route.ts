import { NextResponse } from 'next/server';
import { normalizeLocalWhatsapp } from '@/lib/customerAuth';
import {
  listDemoCustomers,
  toPublicDemoCustomer,
} from '@/lib/demoCustomersStore';
import { formatWhatsAppBR } from '@/lib/format';
import { requireAdminSession } from '@/lib/requireAdmin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { DbOrderRow, mapDbOrderToOrder } from '@/services/mappers';
import { Order } from '@/types/lumina';

export interface AdminCustomerSummary {
  id: string;
  fullName: string;
  whatsapp: string;
  localWhatsapp: string;
  createdAt: string;
  hasAccount: boolean;
  orderCount: number;
  deliveredCount: number;
  inProgressCount: number;
  totalSpent: number;
  averageTicket: number;
  lastOrderAt: string | null;
  orders: Order[];
}

function buildMetrics(orders: Order[]) {
  const nonCanceled = orders.filter((o) => o.status !== 'cancelado');
  const totalSpent = Number(
    nonCanceled.reduce((sum, o) => sum + o.estimatedTotal, 0).toFixed(2)
  );
  const deliveredCount = orders.filter((o) => o.status === 'entregue').length;
  const inProgressCount = orders.filter(
    (o) => o.status !== 'entregue' && o.status !== 'cancelado'
  ).length;
  const averageTicket =
    nonCanceled.length > 0
      ? Number((totalSpent / nonCanceled.length).toFixed(2))
      : 0;
  const sorted = [...orders].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  return {
    orderCount: orders.length,
    deliveredCount,
    inProgressCount,
    totalSpent,
    averageTicket,
    lastOrderAt: sorted[0]?.createdAt ?? null,
    orders: sorted,
  };
}

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({
      ok: true,
      mode: 'demo',
      demoAccounts: listDemoCustomers().map(toPublicDemoCustomer),
      customers: [],
    });
  }

  const [profilesRes, ordersRes] = await Promise.all([
    client
      .from('profiles')
      .select('id, full_name, whatsapp, role, created_at')
      .eq('role', 'customer')
      .order('created_at', { ascending: false }),
    client
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false }),
  ]);

  if (profilesRes.error || ordersRes.error) {
    return NextResponse.json(
      { error: 'Erro ao carregar clientes.' },
      { status: 500 }
    );
  }

  const rawOrders = (ordersRes.data ?? []) as Array<
    DbOrderRow & { user_id?: string | null }
  >;
  const mappedOrders = rawOrders.map((row) => ({
    userId: row.user_id ?? null,
    order: mapDbOrderToOrder(row),
  }));

  const matchedOrderIds = new Set<string>();
  const customers: AdminCustomerSummary[] = [];

  for (const profile of profilesRes.data ?? []) {
    const localWa = normalizeLocalWhatsapp(String(profile.whatsapp ?? ''));
    const customerOrders: Order[] = [];

    for (const entry of mappedOrders) {
      const orderLocalWa = normalizeLocalWhatsapp(entry.order.customerWhatsapp);
      if (
        entry.userId === profile.id ||
        (localWa &&
          entry.order.customerWhatsapp !== 'REMOVIDO' &&
          orderLocalWa === localWa)
      ) {
        customerOrders.push(entry.order);
        matchedOrderIds.add(entry.order.id);
      }
    }

    customers.push({
      id: profile.id as string,
      fullName: String(profile.full_name ?? 'Cliente'),
      whatsapp: localWa ? formatWhatsAppBR(localWa) : String(profile.whatsapp ?? ''),
      localWhatsapp: localWa,
      createdAt: String(profile.created_at),
      hasAccount: true,
      ...buildMetrics(customerOrders),
    });
  }

  // Agrupa pedidos de clientes sem conta cadastrada (excluindo anonimizados LGPD)
  const guestBuckets = new Map<
    string,
    { fullName: string; whatsapp: string; localWa: string; createdAt: string; orders: Order[] }
  >();

  for (const entry of mappedOrders) {
    if (matchedOrderIds.has(entry.order.id)) continue;
    if (
      entry.order.customerWhatsapp === 'REMOVIDO' ||
      entry.order.customerName === 'Conta excluída (LGPD)'
    ) {
      continue;
    }
    const localWa = normalizeLocalWhatsapp(entry.order.customerWhatsapp);
    if (!localWa) continue;
    const existing = guestBuckets.get(localWa);
    if (existing) {
      existing.orders.push(entry.order);
      if (entry.order.createdAt < existing.createdAt) {
        existing.createdAt = entry.order.createdAt;
      }
    } else {
      guestBuckets.set(localWa, {
        fullName: entry.order.customerName,
        whatsapp: formatWhatsAppBR(localWa),
        localWa,
        createdAt: entry.order.createdAt,
        orders: [entry.order],
      });
    }
  }

  for (const bucket of guestBuckets.values()) {
    customers.push({
      id: `guest-${bucket.localWa}`,
      fullName: bucket.fullName,
      whatsapp: bucket.whatsapp,
      localWhatsapp: bucket.localWa,
      createdAt: bucket.createdAt,
      hasAccount: false,
      ...buildMetrics(bucket.orders),
    });
  }

  customers.sort((a, b) => {
    const aRef = a.lastOrderAt ?? a.createdAt;
    const bRef = b.lastOrderAt ?? b.createdAt;
    return bRef.localeCompare(aRef);
  });

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    customers,
  });
}
