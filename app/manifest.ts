import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LUMINÁ Beauty & Accessories',
    short_name: 'LUMINÁ',
    description:
      'Maquiagem, skincare e acessórios selecionados com carinho pela LUMINÁ Beauty & Accessories.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FFF8F7',
    theme_color: '#FFF8F7',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512-maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
