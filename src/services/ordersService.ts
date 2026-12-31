'use client';

import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  DeliveryType,
  Order,
  OrderAddress,
  OrderStatus,
  PaymentPreference,
} from '@/types/lumina';

export interface SubmitOrderRpcInput {
  idempotencyKey: string;
  customerName: string;
  customerWhatsapp: string;
  whatsappConsent: boolean;
  deliveryType: DeliveryType;
  deliveryAddress: OrderAddress | null;
  paymentPreference: PaymentPreference;
  couponCode: string | null;
  notes: string | null;
  items: Array<{
    product_id: string;
    variant_id: string | null;
    quantity: number;
  }>;
}

export interface SubmitOrderRpcResult {
  orderId: string;
  code: string;
  estimatedTotal?: number;
  duplicate: boolean;
}

export async function submitOrderRequest(
  input: SubmitOrderRpcInput
): Promise<SubmitOrderRpcResult | null> {
  const client = createBrowserSupabaseClient();
  if (!client) return null;

  const { data, error } = await client.rpc('create_order_request', {
    p_idempotency_key: input.idempotencyKey,
    p_customer_name: input.customerName,
    p_customer_whatsapp: input.customerWhatsapp,
    p_whatsapp_consent: input.whatsappConsent,
    p_delivery_type: input.deliveryType,
    p_delivery_address: input.deliveryAddress,
    p_payment_preference: input.paymentPreference,
    p_coupon_code: input.couponCode,
    p_notes: input.notes,
    p_items: input.items,
  });

  if (error || !data || typeof data !== 'object') {
    throw new Error(error?.message || 'Não foi possível registrar o pedido.');
  }

  const parsed = data as {
    order_id?: string;
    code?: string;
    estimated_total?: number;
    duplicate?: boolean;
  };

  if (!parsed.order_id || !parsed.code) {
    throw new Error('Resposta inválida ao criar pedido.');
  }

  return {
    orderId: parsed.order_id,
    code: parsed.code,
    estimatedTotal:
      typeof parsed.estimated_total === 'number'
        ? parsed.estimated_total
        : undefined,
    duplicate: Boolean(parsed.duplicate),
  };
}

export async function fetchAdminOrders(): Promise<Order[] | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch('/api/admin/orders', { cache: 'no-store' });
  if (!res.ok) return null;
  const json = (await res.json()) as { mode?: string; orders?: Order[] };
  if (json.mode !== 'supabase' || !Array.isArray(json.orders)) return null;
  return json.orders;
}

export async function updateAdminOrderStatusRemote(
  orderId: string,
  status: OrderStatus,
  note?: string
): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const res = await fetch('/api/admin/orders', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId, status, note }),
  });
  return res.ok;
}
