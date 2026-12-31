import type { MetadataRoute } from 'next';
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from '@/data/demo-data';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const storeHost =
    process.env.NEXT_PUBLIC_STORE_HOST?.trim().replace(/^https?:\/\//, '') ||
    'localhost:3000';
  const baseUrl = storeHost.startsWith('localhost')
    ? `http://${storeHost}`
    : `https://${storeHost}`;

  const now = new Date();

  const staticRoutes = [
    '/',
    '/catalogo',
    '/promocoes',
    '/feedbacks',
    '/sobre',
    '/contato',
    '/ajuda/entrega',
    '/ajuda/trocas',
    '/ajuda/perguntas-frequentes',
    '/privacidade',
    '/termos',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === '/' || route === '/catalogo' ? ('daily' as const) : ('weekly' as const),
    priority: route === '/' ? 1 : 0.7,
  }));

  const categoryRoutes = DEMO_CATEGORIES.map((cat) => ({
    url: `${baseUrl}/categoria/${cat.slug}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  let productSlugs: string[] = DEMO_PRODUCTS.filter((p) => p.isActive).map(
    (p) => p.slug
  );

  const client = createAdminSupabaseClient();
  if (client) {
    const { data } = await client
      .from('products')
      .select('slug')
      .eq('is_active', true);
    if (Array.isArray(data) && data.length > 0) {
      productSlugs = data.map((row) => String(row.slug));
    }
  }

  const productRoutes = productSlugs.map((slug) => ({
    url: `${baseUrl}/produto/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
