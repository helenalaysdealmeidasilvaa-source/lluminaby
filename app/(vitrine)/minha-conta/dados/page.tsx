import React from 'react';
import { AccountView } from '@/components/account/AccountView';

export const metadata = {
  title: 'Meus Dados',
};

export default function MeusDadosPage() {
  return <AccountView initialTab="dados" />;
}
