'use client';

import React from 'react';
import Link from 'next/link';
import { RefreshCcw } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';

export default function TrocasPage() {
  const { storeSettings } = useLuminaStore();

  return (
    <div className="bg-blush-50 min-h-[70vh] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Central de ajuda
          </p>
          <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Trocas e <em className="italic font-medium">devoluções</em>
          </h1>
        </div>

        <div className="lumina-card p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-ink-soft">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
            <RefreshCcw className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-base font-semibold text-ink">
            {storeSettings.returnsPolicy}
          </p>
          <p>
            Por questões de higiene e segurança em produtos de maquiagem e
            skincare, recomendamos verificar sempre o tom e a descrição antes de
            confirmar seu pedido com a loja.
          </p>
          <p>
            Caso receba algum item com avaria ou divergência,{' '}
            {storeSettings.hidePublicWhatsapp ? (
              <>
                envie uma mensagem pelo nosso Instagram oficial (
                <strong>{storeSettings.instagram}</strong>) ou responda a
                conversa do seu pedido no WhatsApp
              </>
            ) : (
              <>
                fale com a nossa equipe pelo WhatsApp (
                <strong>{storeSettings.whatsapp}</strong>)
              </>
            )}{' '}
            informando o código do seu pedido (<code>LUM-XXXX</code>).
          </p>
        </div>

        <Link
          href="/contato"
          className="inline-flex h-11 items-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
        >
          Falar com a loja
        </Link>
      </div>
    </div>
  );
}
