'use client';

import React from 'react';
import { useLuminaStore } from '@/context/LuminaStoreContext';

export default function TermosPage() {
  const { storeSettings } = useLuminaStore();

  return (
    <div className="bg-blush-50 min-h-[70vh] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <article className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Condições de uso
          </p>
          <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Termos de <em className="italic font-medium">Uso</em>
          </h1>
        </div>

        <div className="lumina-card p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-ink-soft">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            1. Solicitação de pedido
          </h2>
          <p>
            Ao concluir o envio na página de finalização, é gerada uma
            solicitação de pedido com código único (<code>LUM-XXXX</code>). O
            valor exibido é <strong>estimado</strong> até a confirmação de
            estoque, taxa de entrega e pagamento pela equipe da{' '}
            {storeSettings.name}.
          </p>

          <h2 className="font-serif text-2xl font-semibold text-ink">
            2. Pagamento
          </h2>
          <p>
            O site não processa cobranças automáticas nem solicita dados
            bancários ou de cartão. A escolha feita no checkout representa
            apenas a preferência da cliente.
          </p>

          <h2 className="font-serif text-2xl font-semibold text-ink">
            3. Avaliações e moderação
          </h2>
          <p>
            Avaliações enviadas passam por moderação antes de serem publicadas,
            para evitar spam, ofensas ou dados pessoais. O selo{' '}
            <strong>Compra Verificada</strong> é concedido apenas quando há
            pedido entregue contendo o produto avaliado.
          </p>

          <h2 className="font-serif text-2xl font-semibold text-ink">
            4. Dados demonstrativos
          </h2>
          <p>
            Enquanto o modo protótipo estiver ativo, informações marcadas como{' '}
            <code>[CONFIRMAR]</code> ou &ldquo;Exemplo do protótipo&rdquo; são
            ilustrativas e serão substituídas pelos dados oficiais confirmados
            pela lojista.
          </p>
        </div>
      </article>
    </div>
  );
}
