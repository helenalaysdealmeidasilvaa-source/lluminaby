import React, { Suspense } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { CatalogView } from '@/components/catalog/CatalogView';

export const metadata = {
  title: 'Catálogo',
  description: 'Explore todos os produtos de maquiagem, skincare e acessórios da LUMINÁ.',
};

export default function CatalogoPage() {
  return (
    <div className="bg-blush-50 min-h-[70vh]">
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-ink-soft">
            Carregando catálogo...
          </div>
        }
      >
        <CatalogView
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
                <span className="text-ink">Catálogo</span>
              </nav>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
                Nosso <em className="italic font-medium">Catálogo</em>
              </h1>
            </div>
          }
          subheading="Maquiagem, skincare e acessórios escolhidos com carinho. Filtre por categoria, marca ou faixa de preço."
        />
      </Suspense>
    </div>
  );
}
