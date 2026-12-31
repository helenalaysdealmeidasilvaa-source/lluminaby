'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Store,
  Wallet,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { submitOrderRequest } from '@/services/ordersService';
import {
  cn,
  formatBRL,
  formatWhatsAppBR,
  isValidWhatsAppBR,
  PAYMENT_PREFERENCE_LABELS,
} from '@/lib/format';
import { DeliveryType, PaymentPreference } from '@/types/lumina';

const STEPS = [
  { id: 1, label: 'Identificação' },
  { id: 2, label: 'Recebimento' },
  { id: 3, label: 'Pagamento' },
  { id: 4, label: 'Revisão' },
] as const;

export default function FinalizarPage() {
  const router = useRouter();
  const {
    hydrated,
    supabaseEnabled,
    products,
    cart,
    cartSubtotal,
    cartDiscount,
    cartEstimatedTotal,
    cartNotes,
    setCartNotes,
    appliedCoupon,
    customerSession,
    storeSettings,
    getUnitPrice,
    getVariantLabel,
    createOrder,
  } = useLuminaStore();

  const [step, setStep] = useState<number>(1);
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(
    storeSettings.deliveryEnabled ? 'entrega' : 'retirada'
  );
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [reference, setReference] = useState('');
  const [bestTime, setBestTime] = useState('Qualquer horário');
  const [paymentPreference, setPaymentPreference] =
    useState<PaymentPreference>('pix');
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const idempotencyKeyRef = useRef<string>(
    `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  );

  // Pré-preenche dados se a cliente estiver logada
  useEffect(() => {
    if (!hydrated) return;
    if (customerSession) {
      setFullName((prev) => prev || customerSession.fullName);
      setWhatsapp((prev) => prev || customerSession.whatsapp);
    }
    if (storeSettings.city && storeSettings.city !== '[CONFIRMAR]') {
      setCity((prev) => prev || storeSettings.city);
    }
    if (!storeSettings.deliveryEnabled && storeSettings.pickupEnabled) {
      setDeliveryType('retirada');
    } else if (storeSettings.deliveryEnabled && !storeSettings.pickupEnabled) {
      setDeliveryType('entrega');
    }
  }, [
    hydrated,
    customerSession,
    storeSettings.city,
    storeSettings.deliveryEnabled,
    storeSettings.pickupEnabled,
  ]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-ink-soft">
        Carregando finalização...
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="bg-blush-50 min-h-[70vh] px-4 py-20">
        <div className="lumina-card mx-auto max-w-xl p-10 text-center">
          <ShoppingBag
            className="mx-auto h-12 w-12 text-rose-gold mb-4"
            aria-hidden="true"
          />
          <h1 className="font-serif text-3xl font-semibold text-ink">
            Sua sacola está vazia
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            Adicione produtos antes de enviar uma solicitação de pedido.
          </p>
          <Link
            href="/catalogo"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-plum px-7 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
          >
            Ir para o catálogo
          </Link>
        </div>
      </div>
    );
  }

  const estimatedDeliveryFee =
    deliveryType === 'retirada' ||
    (storeSettings.freeDeliveryThreshold !== null &&
      cartSubtotal >= storeSettings.freeDeliveryThreshold)
      ? 0
      : storeSettings.deliveryFee ?? 0;

  const finalEstimatedDisplay = Math.max(
    0,
    cartEstimatedTotal + estimatedDeliveryFee
  );

  const validateStep = (targetStep: number): boolean => {
    setError(null);
    if (targetStep >= 1) {
      if (fullName.trim().length < 3) {
        setError('Informe seu nome completo.');
        return false;
      }
      if (!isValidWhatsAppBR(whatsapp)) {
        setError('Informe um WhatsApp válido com DDD: (XX) XXXXX-XXXX.');
        return false;
      }
    }
    if (targetStep >= 2 && deliveryType === 'entrega') {
      if (!street.trim() || !number.trim() || !neighborhood.trim() || !city.trim()) {
        setError(
          'Preencha rua, número, bairro e cidade para entrega, ou escolha Retirada local.'
        );
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitOrder = async () => {
    if (submitting) return;
    if (!validateStep(3)) return;
    if (!whatsappConsent) {
      setError(
        'Marque a autorização para que a LUMINÁ entre em contato pelo WhatsApp sobre este pedido.'
      );
      return;
    }

    setSubmitting(true);
    setError(null);

    const addressPayload =
      deliveryType === 'entrega'
        ? {
            street: street.trim(),
            number: number.trim(),
            complement: complement.trim() || undefined,
            neighborhood: neighborhood.trim(),
            city: city.trim(),
            reference: reference.trim() || undefined,
            bestTime: bestTime.trim() || undefined,
          }
        : null;

    let serverOverride:
      | { id: string; code: string; estimatedTotal?: number }
      | undefined;

    if (supabaseEnabled) {
      try {
        const rpcRes = await submitOrderRequest({
          idempotencyKey: idempotencyKeyRef.current,
          customerName: fullName.trim(),
          customerWhatsapp: whatsapp.trim(),
          whatsappConsent: true,
          deliveryType,
          deliveryAddress: addressPayload,
          paymentPreference,
          couponCode: appliedCoupon?.code ?? null,
          notes: cartNotes.trim() || null,
          items: cart.map((line) => ({
            product_id: line.productId,
            variant_id: line.variantId ?? null,
            quantity: line.quantity,
          })),
        });
        if (rpcRes) {
          serverOverride = {
            id: rpcRes.orderId,
            code: rpcRes.code,
            estimatedTotal: rpcRes.estimatedTotal,
          };
        }
      } catch (err) {
        setSubmitting(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível registrar o pedido no servidor.'
        );
        return;
      }
    }

    const result = createOrder(
      {
        customerName: fullName.trim(),
        customerWhatsapp: whatsapp.trim(),
        whatsappConsent: true,
        deliveryType,
        address: addressPayload,
        paymentPreference,
        notes: cartNotes.trim() || undefined,
      },
      idempotencyKeyRef.current,
      serverOverride
    );

    if (!result) {
      setSubmitting(false);
      setError('Não foi possível enviar o pedido. Tente novamente.');
      return;
    }

    router.push(`/pedido/${encodeURIComponent(result.order.code)}/confirmacao`);
  };

  return (
    <div className="bg-blush-50 min-h-[75vh] overflow-x-clip">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-8">
          <Link
            href="/sacola"
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-rose-500 hover:text-plum"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Voltar para a sacola
          </Link>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Finalizar <em className="italic font-medium">solicitação</em>
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            Sem cobrança automática no site. Sua solicitação é enviada para a
            lojista confirmar tudo pelo WhatsApp.
          </p>
        </div>

        {/* Indicador de etapas */}
        <ol className="mb-8 flex flex-wrap items-center gap-2 sm:gap-3">
          {STEPS.map((s) => {
            const done = step > s.id;
            const current = step === s.id;
            return (
              <li key={s.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (s.id < step || validateStep(step)) setStep(s.id);
                  }}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer',
                    current
                      ? 'bg-plum text-pearl'
                      : done
                        ? 'bg-success/15 text-success'
                        : 'bg-pearl text-ink-soft lumina-border-rose-soft'
                  )}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-pearl/20 text-[11px] font-extrabold">
                    {done ? <Check className="h-3 w-3" aria-hidden="true" /> : s.id}
                  </span>
                  <span>{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Etapas */}
          <div className="min-w-0 lg:col-span-7 space-y-5">
            <div className="lumina-card-lg p-4 sm:p-8 space-y-6">
              {/* Etapa 1 */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-serif text-3xl font-semibold text-ink">
                      1. Identificação
                    </h2>
                    <p className="mt-1 text-sm text-ink-soft">
                      Informe seu nome e o WhatsApp onde a LUMINÁ falará com
                      você sobre este pedido.
                    </p>
                  </div>

                  {!customerSession && (
                    <div className="rounded-2xl bg-blush-50 px-4 py-3 text-xs text-ink-soft lumina-border-rose-soft">
                      Já tem cadastro?{' '}
                      <Link
                        href="/entrar?next=/finalizar"
                        className="font-bold text-rose-500 hover:underline"
                      >
                        Entrar com Nome + WhatsApp
                      </Link>{' '}
                      para preencher automaticamente.
                    </div>
                  )}

                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="checkout-name"
                        className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                      >
                        Nome completo *
                      </label>
                      <input
                        id="checkout-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex: Maria Clara Oliveira"
                        className="h-12 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="checkout-whatsapp"
                        className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                      >
                        WhatsApp *
                      </label>
                      <input
                        id="checkout-whatsapp"
                        type="tel"
                        inputMode="tel"
                        value={whatsapp}
                        onChange={(e) =>
                          setWhatsapp(formatWhatsAppBR(e.target.value))
                        }
                        placeholder="(XX) XXXXX-XXXX"
                        className="h-12 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Etapa 2 */}
              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-serif text-3xl font-semibold text-ink">
                      2. Recebimento
                    </h2>
                    <p className="mt-1 text-sm text-ink-soft">
                      {storeSettings.deliveryPolicy}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {storeSettings.deliveryEnabled && (
                      <button
                        type="button"
                        onClick={() => setDeliveryType('entrega')}
                        className={cn(
                          'flex items-start gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer',
                          deliveryType === 'entrega'
                            ? 'border-plum bg-blush-100/80 ring-1 ring-plum'
                            : 'border-rose-gold/25 bg-pearl hover:bg-blush-50'
                        )}
                      >
                        <MapPin
                          className="mt-0.5 h-5 w-5 shrink-0 text-rose-gold"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-bold text-ink">Entrega</p>
                          <p className="text-xs text-ink-soft">
                            {storeSettings.deliveryFee !== null
                              ? `Taxa estimada: ${formatBRL(storeSettings.deliveryFee)}`
                              : 'Taxa confirmada pela lojista'}
                          </p>
                        </div>
                      </button>
                    )}

                    {storeSettings.pickupEnabled && (
                      <button
                        type="button"
                        onClick={() => setDeliveryType('retirada')}
                        className={cn(
                          'flex items-start gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer',
                          deliveryType === 'retirada'
                            ? 'border-plum bg-blush-100/80 ring-1 ring-plum'
                            : 'border-rose-gold/25 bg-pearl hover:bg-blush-50'
                        )}
                      >
                        <Store
                          className="mt-0.5 h-5 w-5 shrink-0 text-rose-gold"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-bold text-ink">
                            Retirada local
                          </p>
                          <p className="text-xs text-ink-soft">
                            Sem taxa · Horário combinado no WhatsApp
                          </p>
                        </div>
                      </button>
                    )}
                  </div>

                  {deliveryType === 'entrega' ? (
                    <div className="grid gap-3 sm:grid-cols-6">
                      <div className="sm:col-span-4">
                        <label
                          htmlFor="addr-street"
                          className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                        >
                          Rua / Avenida *
                        </label>
                        <input
                          id="addr-street"
                          type="text"
                          value={street}
                          onChange={(e) => setStreet(e.target.value)}
                          className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="addr-number"
                          className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                        >
                          Número *
                        </label>
                        <input
                          id="addr-number"
                          type="text"
                          value={number}
                          onChange={(e) => setNumber(e.target.value)}
                          className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="addr-complement"
                          className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                        >
                          Complemento
                        </label>
                        <input
                          id="addr-complement"
                          type="text"
                          value={complement}
                          onChange={(e) => setComplement(e.target.value)}
                          placeholder="Apto, bloco..."
                          className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="addr-neighborhood"
                          className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                        >
                          Bairro *
                        </label>
                        <input
                          id="addr-neighborhood"
                          type="text"
                          value={neighborhood}
                          onChange={(e) => setNeighborhood(e.target.value)}
                          className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="addr-city"
                          className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                        >
                          Cidade *
                        </label>
                        <input
                          id="addr-city"
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="addr-besttime"
                          className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                        >
                          Melhor horário
                        </label>
                        <select
                          id="addr-besttime"
                          value={bestTime}
                          onChange={(e) => setBestTime(e.target.value)}
                          className="min-h-[44px] w-full rounded-full bg-blush-50 px-4 py-2 text-sm leading-normal text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                        >
                          <option value="Qualquer horário">Qualquer horário</option>
                          <option value="Manhã">Manhã</option>
                          <option value="Tarde">Tarde</option>
                          <option value="Noite">Noite</option>
                        </select>
                      </div>
                      <div className="sm:col-span-6">
                        <label
                          htmlFor="addr-reference"
                          className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                        >
                          Ponto de referência (opcional)
                        </label>
                        <input
                          id="addr-reference"
                          type="text"
                          value={reference}
                          onChange={(e) => setReference(e.target.value)}
                          placeholder="Próximo a..."
                          className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-blush-50 p-4 text-sm text-ink-soft lumina-border-rose-soft">
                      Você escolheu <strong className="text-ink">Retirada local</strong>.
                      Após o envio, combinaremos o endereço exato e o melhor
                      horário pelo WhatsApp.
                    </div>
                  )}
                </div>
              )}

              {/* Etapa 3 */}
              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-serif text-3xl font-semibold text-ink">
                      3. Pagamento pretendido
                    </h2>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl bg-warning/10 p-4 text-xs sm:text-sm text-ink border border-warning/25">
                    <Wallet
                      className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                      aria-hidden="true"
                    />
                    <p>
                      <strong>Apenas preferência:</strong> não há cobrança
                      automática no site. Nenhum dado de cartão é solicitado
                      aqui; o pagamento será combinado diretamente com a lojista
                      após a confirmação do pedido.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(['pix', 'cartao', 'dinheiro', 'combinar'] as PaymentPreference[]).map(
                      (method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentPreference(method)}
                          className={cn(
                            'flex items-center justify-between rounded-2xl border px-4 py-4 text-left text-sm font-bold transition-all cursor-pointer',
                            paymentPreference === method
                              ? 'border-plum bg-blush-100/80 text-plum ring-1 ring-plum'
                              : 'border-rose-gold/25 bg-pearl text-ink hover:bg-blush-50'
                          )}
                        >
                          <span>{PAYMENT_PREFERENCE_LABELS[method]}</span>
                          {paymentPreference === method && (
                            <Check className="h-4 w-4 text-plum" aria-hidden="true" />
                          )}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Etapa 4 */}
              {step === 4 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-serif text-3xl font-semibold text-ink">
                      4. Revisão e consentimento
                    </h2>
                    <p className="mt-1 text-sm text-ink-soft">
                      Confira seus dados antes de enviar a solicitação.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 text-sm">
                    <div className="rounded-2xl bg-blush-50 p-4 lumina-border-rose-soft">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-gold">
                        Cliente
                      </p>
                      <p className="mt-1 font-bold text-ink">{fullName}</p>
                      <p className="text-xs text-ink-soft">{whatsapp}</p>
                    </div>
                    <div className="rounded-2xl bg-blush-50 p-4 lumina-border-rose-soft">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-gold">
                        Recebimento &amp; Preferência
                      </p>
                      <p className="mt-1 font-bold text-ink">
                        {deliveryType === 'entrega' ? 'Entrega' : 'Retirada local'}
                      </p>
                      <p className="text-xs text-ink-soft">
                        Pagamento pretendido:{' '}
                        {PAYMENT_PREFERENCE_LABELS[paymentPreference]}
                      </p>
                    </div>
                  </div>

                  {deliveryType === 'entrega' && (
                    <div className="rounded-2xl bg-blush-50 p-4 text-xs text-ink-soft lumina-border-rose-soft">
                      <strong className="text-ink">Endereço:</strong> {street},{' '}
                      {number}
                      {complement ? ` · ${complement}` : ''} — {neighborhood},{' '}
                      {city}
                      {reference ? ` (Ref: ${reference})` : ''} · Melhor horário:{' '}
                      {bestTime}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="checkout-notes"
                      className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                    >
                      Observação do pedido (opcional)
                    </label>
                    <textarea
                      id="checkout-notes"
                      rows={2}
                      value={cartNotes}
                      onChange={(e) => setCartNotes(e.target.value)}
                      placeholder="Algum recado para a lojista?"
                      className="w-full rounded-2xl bg-blush-50 px-4 py-2.5 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                    />
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl bg-blush-100/70 p-4 text-xs text-ink lumina-border-rose-soft">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-gold"
                      aria-hidden="true"
                    />
                    <p>
                      <strong>Aviso importante:</strong> estoque, taxa de
                      entrega e total final serão confirmados pela lojista no
                      WhatsApp antes de qualquer pagamento.
                    </p>
                  </div>

                  <label className="flex items-start gap-3 rounded-2xl border border-rose-gold/30 bg-pearl p-4 text-sm text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={whatsappConsent}
                      onChange={(e) => setWhatsappConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-plum"
                    />
                    <span className="text-xs sm:text-sm leading-relaxed">
                      Autorizo a <strong>LUMINÁ</strong> a entrar em contato
                      pelo meu WhatsApp (<strong>{whatsapp}</strong>) sobre este
                      pedido.
                    </span>
                  </label>
                </div>
              )}

              {error && (
                <p className="rounded-xl bg-danger/10 px-4 py-2.5 text-xs font-bold text-danger">
                  {error}
                </p>
              )}

              {/* Navegação das etapas */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rose-gold/12 pt-5">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStep((s) => s - 1);
                    }}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-rose-gold/30 px-5 text-xs font-bold text-ink hover:bg-blush-50 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Voltar
                  </button>
                ) : (
                  <span />
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-plum px-7 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink cursor-pointer"
                  >
                    Continuar
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitOrder}
                    className="lumina-sheen-btn inline-flex h-12 items-center gap-2 rounded-full bg-plum px-7 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink disabled:opacity-55 cursor-pointer lumina-shadow"
                  >
                    <MessageCircle
                      className="h-4 w-4 relative z-10"
                      aria-hidden="true"
                    />
                    <span className="relative z-10">
                      {submitting ? 'Enviando pedido...' : 'Enviar pedido'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Resumo fixo */}
          <aside className="min-w-0 lg:col-span-5">
            <div className="lumina-card sticky top-24 p-4 sm:p-6 space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Resumo da sacola
              </h2>

              <ul className="max-h-72 space-y-3 overflow-y-auto lumina-scroll pr-1">
                {cart.map((line) => {
                  const product = products.find((p) => p.id === line.productId);
                  if (!product) return null;
                  const unitPrice = getUnitPrice(product, line.variantId);
                  const variantLabel = getVariantLabel(product, line.variantId);
                  return (
                    <li
                      key={`${line.productId}-${line.variantId ?? 'base'}`}
                      className="flex items-center gap-3"
                    >
                      <img
                        src={product.imageOriginal || product.imageCutout}
                        alt={product.name}
                        className="h-14 w-12 rounded-xl object-cover bg-blush-100 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-ink">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-ink-soft whitespace-nowrap tabular-nums">
                          {line.quantity}x {formatBRL(unitPrice)}
                          {variantLabel ? ` · ${variantLabel}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-plum shrink-0 whitespace-nowrap tabular-nums">
                        {formatBRL(unitPrice * line.quantity)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="space-y-1.5 border-t border-rose-gold/12 pt-4 text-sm">
                <div className="flex justify-between gap-2 text-ink-soft">
                  <span>Subtotal</span>
                  <span className="font-bold text-ink whitespace-nowrap tabular-nums shrink-0">
                    {formatBRL(cartSubtotal)}
                  </span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between gap-2 text-success">
                    <span>Cupom ({appliedCoupon?.code})</span>
                    <span className="font-bold whitespace-nowrap tabular-nums shrink-0">
                      - {formatBRL(cartDiscount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2 text-xs text-ink-soft">
                  <span>
                    {deliveryType === 'retirada' ? 'Retirada' : 'Entrega'}
                  </span>
                  <span className="whitespace-nowrap tabular-nums shrink-0">
                    {deliveryType === 'retirada'
                      ? 'Grátis'
                      : storeSettings.deliveryFee !== null
                        ? formatBRL(estimatedDeliveryFee)
                        : 'A confirmar'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 border-t border-rose-gold/12 pt-3">
                  <span className="text-sm font-bold text-ink">
                    Total estimado
                  </span>
                  <span className="text-2xl font-extrabold text-plum whitespace-nowrap tabular-nums shrink-0">
                    {formatBRL(finalEstimatedDisplay)}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
