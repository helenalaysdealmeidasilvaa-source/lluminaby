import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const storeHost =
    process.env.NEXT_PUBLIC_STORE_HOST?.trim().replace(/^https?:\/\//, '') ||
    'localhost:3000';
  const baseUrl = storeHost.startsWith('localhost')
    ? `http://${storeHost}`
    : `https://${storeHost}`;

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/',
          '/api',
          '/api/',
          '/minha-conta',
          '/minha-conta/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
