import React from 'react';
import { OrderConfirmationView } from '@/components/order/OrderConfirmationView';

export default async function PedidoConfirmacaoPage({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;
  return <OrderConfirmationView codigo={codigo} />;
}
