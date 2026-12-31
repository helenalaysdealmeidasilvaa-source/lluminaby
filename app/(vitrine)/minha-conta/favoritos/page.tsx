import React from 'react';
import { AccountView } from '@/components/account/AccountView';

export const metadata = {
  title: 'Favoritos',
};

export default function FavoritosPage() {
  return <AccountView initialTab="favoritos" />;
}
