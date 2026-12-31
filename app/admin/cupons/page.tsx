'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CouponsManager } from '@/components/admin/CouponsManager';

export default function AdminCuponsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/admin/configuracoes"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-rose-500 hover:text-plum"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Ir para Configurações gerais
        </Link>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
          Cupons de Desconto
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Gerencie os cupons promocionais válidos na sacola e na finalização.
        </p>
      </div>

      <div className="lumina-card p-5 sm:p-8">
        <CouponsManager />
      </div>
    </div>
  );
}
