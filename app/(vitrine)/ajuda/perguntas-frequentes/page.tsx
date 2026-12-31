'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { FaqAccordion, FaqItem } from '@/components/home/FaqAccordion';
import { useLuminaStore } from '@/context/LuminaStoreContext';

export default function PerguntasFrequentesPage() {
  const { storeSettings } = useLuminaStore();

  const items: FaqItem[] = useMemo(
    () => [
      {
        id: 'pedido',
        question: 'Como faço um pedido na LUMINÁ?',
        answer:
          'Escolha seus produtos, adicione à sacola e clique em Finalizar. Você informa Nome, WhatsApp, escolha de entrega ou retirada e pagamento pretendido. Geramos um código LUM-XXXX e nossa lojista entra em contato pelo WhatsApp para confirmar tudo.',
      },
      {
        id: 'cobranca',
        question: 'Preciso pagar no site ou informar dados de cartão?',
        answer:
          'Não. Não há cobrança automática no site. A forma de pagamento escolhida na finalização é apenas uma preferência para agilizar o atendimento.',
      },
      {
        id: 'entrega',
        question: 'Como funcionam a entrega e a retirada local?',
        answer: storeSettings.deliveryPolicy,
      },
      {
        id: 'pagamento',
        question: 'Quais são as formas de pagamento aceitas?',
        answer:
          'Você pode indicar Pix, Cartão, Dinheiro ou Combinar no WhatsApp. Eventuais descontos ou condições de parcelamento são exibidos automaticamente somente quando confirmados pela loja.',
      },
      {
        id: 'trocas',
        question: 'Como funcionam trocas e devoluções?',
        answer: storeSettings.returnsPolicy,
      },
      {
        id: 'conta',
        question: 'Como entro na minha conta?',
        answer:
          'Basta cadastrar seu Nome completo, WhatsApp e criar um PIN de 6 dígitos. Nas próximas visitas, entre com WhatsApp + PIN para acompanhar pedidos em tempo real e acessar favoritos. Se esquecer o PIN, chame a loja que redefinimos para você na hora.',
      },
      {
        id: 'avaliacoes',
        question: 'Como ganhar o selo Compra Verificada nas avaliações?',
        answer:
          'Quando o seu pedido recebe o status Entregue no painel da loja, os produtos comprados aparecem na aba Minhas Avaliações prontos para receber sua nota com o selo Compra Verificada.',
      },
    ],
    [storeSettings.deliveryPolicy, storeSettings.returnsPolicy]
  );

  return (
    <div className="bg-blush-50 min-h-[70vh] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Central de ajuda
          </p>
          <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Perguntas <em className="italic font-medium">frequentes</em>
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            Tudo o que você precisa saber sobre pedidos, entrega, pagamento e
            avaliações.
          </p>
        </div>

        <FaqAccordion items={items} defaultOpenId="pedido" />

        <div className="lumina-card p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-ink">
            Ainda ficou com alguma dúvida?
          </p>
          <Link
            href="/contato"
            className="inline-flex h-11 items-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
          >
            Ver canais de atendimento
          </Link>
        </div>
      </div>
    </div>
  );
}
