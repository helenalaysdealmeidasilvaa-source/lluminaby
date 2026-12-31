'use client';

import React from 'react';
import Link from 'next/link';
import { Instagram, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { DEMO_CATEGORIES } from '@/data/demo-data';
import { useLuminaStore } from '@/context/LuminaStoreContext';

export function Footer() {
  const { storeSettings } = useLuminaStore();

  const instagramHandle = storeSettings.instagram || '@llumina.beautyy';
  const instagramUrl = `https://www.instagram.com/${instagramHandle.replace(/^@/, '')}/`;

  return (
    <footer className="lumina-grain bg-plum text-pearl pb-24 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Coluna Marca */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex flex-col leading-none">
              <span className="font-serif text-3xl font-semibold tracking-[0.16em] text-pearl">
                LUMINÁ
              </span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.26em] text-gold-light">
                Beauty &amp; Accessories
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-blush-100/85">
              Um toque de magia em cada detalhe. Maquiagem, skincare e acessórios
              selecionados para realçar a sua beleza todos os dias.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-gold-light/30 bg-pearl/5 px-4 py-2 text-xs font-semibold text-pearl transition-colors hover:bg-pearl/15"
              >
                <Instagram className="h-3.5 w-3.5 text-gold-light" aria-hidden="true" />
                {instagramHandle}
              </a>
              {storeSettings.hidePublicWhatsapp ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/25 bg-pearl/5 px-3.5 py-2 text-xs font-medium text-blush-100/90">
                  <MessageCircle className="h-3.5 w-3.5 text-gold-light" aria-hidden="true" />
                  Atendimento via pedido no site
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/25 bg-pearl/5 px-3.5 py-2 text-xs font-medium text-blush-100/90">
                  <MessageCircle className="h-3.5 w-3.5 text-gold-light" aria-hidden="true" />
                  WhatsApp: {storeSettings.whatsapp}
                </span>
              )}
            </div>
            {storeSettings.demoMode && (
              <div className="pt-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/35 bg-gold-light/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-gold-light">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Protótipo demonstrativo
                </span>
              </div>
            )}
          </div>

          {/* Navegação */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-gold-light">
              Loja
            </h3>
            <ul className="space-y-2 text-sm text-blush-100/85">
              <li>
                <Link href="/" className="hover:text-pearl transition-colors">
                  Início
                </Link>
              </li>
              <li>
                <Link href="/catalogo" className="hover:text-pearl transition-colors">
                  Catálogo
                </Link>
              </li>
              <li>
                <Link href="/promocoes" className="hover:text-pearl transition-colors">
                  Promoções
                </Link>
              </li>
              <li>
                <Link href="/feedbacks" className="hover:text-pearl transition-colors">
                  Feedbacks
                </Link>
              </li>
              <li>
                <Link href="/sobre" className="hover:text-pearl transition-colors">
                  Sobre a LUMINÁ
                </Link>
              </li>
            </ul>
          </div>

          {/* Categorias */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-gold-light">
              Categorias
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-blush-100/85">
              {DEMO_CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/categoria/${cat.slug}`}
                    className="hover:text-pearl transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Ajuda */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-gold-light">
              Ajuda &amp; Atendimento
            </h3>
            <ul className="space-y-2 text-sm text-blush-100/85">
              <li>
                <Link href="/contato" className="hover:text-pearl transition-colors">
                  Contato
                </Link>
              </li>
              <li>
                <Link href="/ajuda/entrega" className="hover:text-pearl transition-colors">
                  Entrega e retirada
                </Link>
              </li>
              <li>
                <Link href="/ajuda/trocas" className="hover:text-pearl transition-colors">
                  Trocas e devoluções
                </Link>
              </li>
              <li>
                <Link
                  href="/ajuda/perguntas-frequentes"
                  className="hover:text-pearl transition-colors"
                >
                  Perguntas frequentes
                </Link>
              </li>
            </ul>
            <p className="pt-2 text-xs text-blush-100/65">
              Horário: {storeSettings.businessHours} · Cidade: {storeSettings.city}
            </p>
          </div>
        </div>

        {/* Rodapé inferior */}
        <div className="mt-12 flex flex-col gap-3 border-t border-pearl/12 pt-6 text-xs text-blush-100/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {storeSettings.name}.
            {storeSettings.demoMode
              ? ' Preços, políticas e avaliações demonstrativos até confirmação da loja.'
              : ' Todos os direitos reservados.'}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacidade" className="hover:text-pearl transition-colors">
              Privacidade
            </Link>
            <Link href="/termos" className="hover:text-pearl transition-colors">
              Termos
            </Link>
            {process.env.NODE_ENV === 'development' && storeSettings.demoMode && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded-full border border-pearl/15 px-3 py-1 text-[11px] font-semibold text-blush-100/75 transition-colors hover:border-gold-light/40 hover:text-pearl"
              >
                <ShieldCheck className="h-3 w-3 text-gold-light" aria-hidden="true" />
                Área da lojista
              </Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
