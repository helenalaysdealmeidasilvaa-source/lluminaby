import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import { LuminaStoreProvider } from '@/context/LuminaStoreContext';
import { ToastViewport } from '@/components/layout/ToastViewport';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'LUMINÁ Beauty & Accessories — Maquiagem, Skincare & Acessórios',
    template: '%s | LUMINÁ Beauty & Accessories',
  },
  description:
    'Descubra maquiagem, skincare e acessórios selecionados com carinho pela LUMINÁ Beauty & Accessories (@llumina.beautyy). Monte sua sacola e finalize seu pedido com atendimento personalizado.',
  keywords: [
    'LUMINÁ',
    'maquiagem',
    'skincare',
    'beleza',
    'acessórios',
    'gloss',
    'iluminador',
    'sérum',
  ],
  openGraph: {
    title: 'LUMINÁ Beauty & Accessories',
    description: 'Um toque de magia em cada detalhe. Maquiagem, skincare e acessórios.',
    locale: 'pt_BR',
    type: 'website',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'LUMINÁ',
  },
};

export const viewport: Viewport = {
  themeColor: '#FFF8F7',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      data-motion="full"
      className={`${cormorant.variable} ${manrope.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-blush-50 text-ink font-sans antialiased overflow-x-hidden">
        <LuminaStoreProvider>
          {children}
          <ToastViewport />
        </LuminaStoreProvider>
      </body>
    </html>
  );
}
