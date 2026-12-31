import type { Metadata } from 'next';
import React from 'react';
import { DEMO_PRODUCTS } from '@/data/demo-data';
import { ProductDetailView } from '@/components/product/ProductDetailView';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  let productTitle = 'Produto | LUMINÁ Beauty & Accessories';
  let description =
    'Confira detalhes, tons disponíveis e avaliações na LUMINÁ Beauty & Accessories.';
  let imageUrl = '/logo-lumina.png';

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from('products')
      .select('name, short_description, image_original_url, image_cutout_url')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (data) {
      productTitle = data.name;
      description = data.short_description || description;
      imageUrl = data.image_original_url || data.image_cutout_url || imageUrl;
    }
  } else {
    const demo = DEMO_PRODUCTS.find((p) => p.slug === slug && p.isActive);
    if (demo) {
      productTitle = demo.name;
      description = demo.shortDescription || description;
      imageUrl = demo.imageOriginal || demo.imageCutout || imageUrl;
    }
  }

  return {
    title: productTitle,
    description,
    openGraph: {
      title: `${productTitle} | LUMINÁ Beauty & Accessories`,
      description,
      type: 'website',
      locale: 'pt_BR',
      images: [{ url: imageUrl, alt: productTitle }],
    },
  };
}

export default async function ProdutoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailView slug={slug} />;
}
