'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, Instagram, MapPin, MessageCircle } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';

export default function ContatoPage() {
  const { storeSettings } = useLuminaStore();
  const instagramHandle = storeSettings.instagram || '@llumina.beautyy';
  const instagramUrl = `https://www.instagram.com/${instagramHandle.replace(/^@/, '')}/`;

  return (
    <div className="bg-blush-50 min-h-[70vh] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-4xl space-y-10">
        <div className="text-center space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Atendimento humanizado
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Fale com a <em className="italic font-medium">LUMINÁ</em>
          </h1>
          <p className="mx-auto max-w-xl text-sm text-ink-soft">
            Dúvidas sobre tons, produtos, disponibilidade ou entrega? Estamos à
            disposição pelos canais abaixo.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="lumina-card p-6 space-y-2">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              Atendimento no WhatsApp
            </h2>
            {storeSettings.hidePublicWhatsapp ? (
              <>
                <p className="text-sm font-bold text-plum">
                  Monte seu pedido pelo site
                </p>
                <p className="text-xs text-ink-soft">
                  Para proteger sua privacidade e a da loja, você envia sua
                  solicitação pelo catálogo e nossa equipe chama você
                  diretamente no WhatsApp informado.
                </p>
              </>
            ) : (
              <>
                <p className="text-base font-bold text-plum">
                  {storeSettings.whatsapp}
                </p>
                <p className="text-xs text-ink-soft">
                  Após enviar um pedido no site, nós também chamamos você por lá.
                </p>
              </>
            )}
          </div>

          <div className="lumina-card p-6 space-y-2">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
              <Instagram className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              Instagram
            </h2>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-base font-bold text-rose-500 hover:underline"
            >
              {instagramHandle}
            </a>
            <p className="text-xs text-ink-soft">
              Acompanhe novidades, reposições e combinações.
            </p>
          </div>

          <div className="lumina-card p-6 space-y-2">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              Cidade / Área atendida
            </h2>
            <p className="text-base font-bold text-plum">{storeSettings.city}</p>
            <p className="text-xs text-ink-soft">
              Consulte disponibilidade de entrega ou retirada em{' '}
              <Link href="/ajuda/entrega" className="text-rose-500 underline">
                Entrega e retirada
              </Link>
              .
            </p>
          </div>

          <div className="lumina-card p-6 space-y-2">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              Horário de atendimento
            </h2>
            <p className="text-base font-bold text-plum">
              {storeSettings.businessHours}
            </p>
            <p className="text-xs text-ink-soft">
              Pedidos enviados fora do horário são respondidos no próximo período
              útil.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
