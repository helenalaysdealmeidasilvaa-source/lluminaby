'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';

export default function PrivacidadePage() {
  const { storeSettings } = useLuminaStore();

  return (
    <div className="bg-blush-50 min-h-[70vh] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <article className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            LGPD &amp; Privacidade
          </p>
          <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Política de <em className="italic font-medium">Privacidade</em>
          </h1>
        </div>

        <div className="lumina-card p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-ink-soft">
          <div className="flex items-start gap-3 rounded-2xl bg-blush-50 p-4 lumina-border-rose-soft">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-success"
              aria-hidden="true"
            />
            <p className="text-xs sm:text-sm text-ink">
              <strong>Compromisso de sigilo:</strong> a {storeSettings.name} não
              vende, aluga nem compartilha seus dados pessoais com terceiros
              para fins comerciais ou publicitários.
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              1. Quais dados coletamos
            </h2>
            <p>
              Coletamos apenas o mínimo necessário para organizar sua
              solicitação de pedido e atendimento: nome completo, WhatsApp e,
              quando você escolhe entrega, o endereço informado. Não solicitamos
              CPF nem dados de cartão nesta etapa.
            </p>
            <p>
              Em avaliações públicas, exibimos sempre seu nome abreviado (ex.:
              &ldquo;Mariana S.&rdquo;) e nunca divulgamos WhatsApp, endereço ou
              sobrenome completo.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              2. Consentimentos separados
            </h2>
            <p>
              A autorização para entrarmos em contato sobre um pedido específico
              é coletada de forma independente do convite opcional para novidades
              no Clube LUMINÁ.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              3. Seus direitos pela LGPD
            </h2>
            <p>
              De acordo com a Lei Geral de Proteção de Dados (Lei nº
              13.709/2018), você tem direito a:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Acesso e portabilidade:</strong> baixar uma cópia
                completa dos seus dados em formato <code>.json</code>{' '}
                diretamente em{' '}
                <Link
                  href="/minha-conta/dados"
                  className="font-bold text-rose-500 hover:underline"
                >
                  Minha Conta → Meus Dados
                </Link>
                .
              </li>
              <li>
                <strong>Correção:</strong> atualizar seu nome e preferências de
                comunicação a qualquer momento.
              </li>
              <li>
                <strong>Autoexclusão imediata:</strong> excluir sua conta e
                apagar nome, WhatsApp, favoritos e endereços pela área{' '}
                <Link
                  href="/minha-conta/dados"
                  className="font-bold text-rose-500 hover:underline"
                >
                  Meus Dados
                </Link>
                . Pedidos antigos são anonimizados automaticamente (nome
                substituído por &ldquo;Conta excluída (LGPD)&rdquo;, sem
                telefone nem endereço) para preservar apenas a integridade
                financeira da loja.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              4. Canal de privacidade
            </h2>
            <p>
              Para dúvidas ou solicitações adicionais sobre seus dados, entre em
              contato pelo nosso Instagram oficial (
              <strong>{storeSettings.instagram}</strong>)
              {!storeSettings.hidePublicWhatsapp ? (
                <>
                  {' '}
                  ou pelo WhatsApp <strong>{storeSettings.whatsapp}</strong>
                </>
              ) : (
                ' ou respondendo ao contato do seu pedido no WhatsApp'
              )}
              .
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
