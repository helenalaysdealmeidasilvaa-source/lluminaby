import React, { Suspense } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { DEMO_CATEGORIES } from '@/data/demo-data';
import { CatalogView } from '@/components/catalog/CatalogView';
import { cn } from '@/lib/format';

export default async function CategoriaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = DEMO_CATEGORIES.find((c) => c.slug === slug);
  const categoryName = category?.name ?? slug.charAt(0).toUpperCase() + slug.slice(1);

  return (
    <div className="bg-blush-50 min-h-[70vh]">
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-ink-soft">
            Carregando categoria...
          </div>
        }
      >
        <CatalogView
          lockedCategorySlug={slug}
          heading={
            <div>
              <nav
                aria-label="Breadcrumb"
                className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-ink-soft"
              >
                <Link href="/" className="hover:text-rose-500">
                  Início
                </Link>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <Link href="/catalogo" className="hover:text-rose-500">
                  Catálogo
                </Link>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="text-ink">{categoryName}</span>
              </nav>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
                {categoryName}
              </h1>
              {/* Categorias relacionadas */}
              <div className="mt-4 flex flex-wrap gap-2">
                {DEMO_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/categoria/${cat.slug}`}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors',
                      cat.slug === slug
                        ? 'bg-plum text-pearl'
                        : 'bg-pearl text-ink-soft lumina-border-rose-soft hover:bg-blush-100 hover:text-ink'
                    )}
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          }
          subheading={`Confira todos os produtos selecionados na categoria ${categoryName}.`}
        />
      </Suspense>
    </div>
  );
}
