import React from 'react';
import { AccountView } from '@/components/account/AccountView';

export const metadata = {
  title: 'Minha Conta',
};

export default function MinhaContaPage() {
  return <AccountView initialTab="pedidos" />;
}
