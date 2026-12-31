import React from 'react';
import { AccountView } from '@/components/account/AccountView';

export const metadata = {
  title: 'Meus Pedidos',
};

export default function MeusPedidosPage() {
  return <AccountView initialTab="pedidos" />;
}
