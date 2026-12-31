import React from 'react';
import { AccountView } from '@/components/account/AccountView';

export const metadata = {
  title: 'Minhas Avaliações',
};

export default function MinhasAvaliacoesPage() {
  return <AccountView initialTab="avaliacoes" />;
}
