import React, { Suspense } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { CatalogView } from '@/components/catalog/CatalogView';

export const metadata = {
  title: 'Promoções',
  description: 'Ofertas e oportunidades reais disponíveis na LUMINÁ.',
};

export default function PromocoesPage() {
  return (
    <div className="bg-blush-50 min-h-[70vh]">
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-ink-soft">
            Carregando promoções...
          </div>
        }
      >
        <CatalogView
          defaultPromoOnly
          heading={
            <div>
              <nav
                aria-label="Breadcrumb"
                className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-ink-soft"
              >
                <Link href="/" className="hover:text-rose-500">
                  Início
                </Link>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="text-ink">Promoções</span>
              </nav>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
                <em className="italic font-medium">Promoções</em> reais
              </h1>
            </div>
          }
          subheading="Ofertas especiais ativas no momento. Use também o cupom LUMINA10 na sacola em pedidos a partir de R$ 50,00."
        />
      </Suspense>
    </div>
  );
}
