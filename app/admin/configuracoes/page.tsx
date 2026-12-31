'use client';

import React, { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { CouponsManager } from '@/components/admin/CouponsManager';

export default function AdminConfiguracoesPage() {
  const { hydrated, storeSettings, updateStoreSettings, resetDemoData } =
    useLuminaStore();

  const [name, setName] = useState(storeSettings.name);
  const [instagram, setInstagram] = useState(storeSettings.instagram);
  const [whatsapp, setWhatsapp] = useState(storeSettings.whatsapp);
  const [hidePublicWhatsapp, setHidePublicWhatsapp] = useState(
    storeSettings.hidePublicWhatsapp
  );
  const [city, setCity] = useState(storeSettings.city);
  const [businessHours, setBusinessHours] = useState(storeSettings.businessHours);
  const [announcementText, setAnnouncementText] = useState(
    storeSettings.announcementText
  );
  const [deliveryEnabled, setDeliveryEnabled] = useState(
    storeSettings.deliveryEnabled
  );
  const [pickupEnabled, setPickupEnabled] = useState(storeSettings.pickupEnabled);
  const [deliveryFee, setDeliveryFee] = useState(
    storeSettings.deliveryFee !== null ? String(storeSettings.deliveryFee) : ''
  );
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(
    storeSettings.freeDeliveryThreshold !== null
      ? String(storeSettings.freeDeliveryThreshold)
      : ''
  );
  const [pixDiscountPercent, setPixDiscountPercent] = useState(
    String(storeSettings.pixDiscountPercent)
  );
  const [aboutText, setAboutText] = useState(storeSettings.aboutText);
  const [deliveryPolicy, setDeliveryPolicy] = useState(
    storeSettings.deliveryPolicy
  );
  const [returnsPolicy, setReturnsPolicy] = useState(storeSettings.returnsPolicy);

  useEffect(() => {
    setName(storeSettings.name);
    setInstagram(storeSettings.instagram);
    setWhatsapp(storeSettings.whatsapp);
    setHidePublicWhatsapp(storeSettings.hidePublicWhatsapp);
    setCity(storeSettings.city);
    setBusinessHours(storeSettings.businessHours);
    setAnnouncementText(storeSettings.announcementText);
    setDeliveryEnabled(storeSettings.deliveryEnabled);
    setPickupEnabled(storeSettings.pickupEnabled);
    setDeliveryFee(
      storeSettings.deliveryFee !== null ? String(storeSettings.deliveryFee) : ''
    );
    setFreeDeliveryThreshold(
      storeSettings.freeDeliveryThreshold !== null
        ? String(storeSettings.freeDeliveryThreshold)
        : ''
    );
    setPixDiscountPercent(String(storeSettings.pixDiscountPercent));
    setAboutText(storeSettings.aboutText);
    setDeliveryPolicy(storeSettings.deliveryPolicy);
    setReturnsPolicy(storeSettings.returnsPolicy);
  }, [storeSettings]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedFee = deliveryFee.trim()
      ? Math.max(0, Number(deliveryFee.replace(',', '.')))
      : null;
    const parsedThreshold = freeDeliveryThreshold.trim()
      ? Math.max(0, Number(freeDeliveryThreshold.replace(',', '.')))
      : null;
    const parsedPix = Math.max(
      0,
      Math.min(50, Number(pixDiscountPercent.replace(',', '.')) || 0)
    );

    updateStoreSettings({
      name: name.trim() || 'LUMINÁ Beauty & Accessories',
      instagram: instagram.trim() || '@llumina.beautyy',
      whatsapp: whatsapp.trim() || '[CONFIRMAR]',
      hidePublicWhatsapp,
      city: city.trim() || '[CONFIRMAR]',
      businessHours: businessHours.trim() || '[CONFIRMAR]',
      announcementText: announcementText.trim(),
      deliveryEnabled,
      pickupEnabled,
      deliveryFee: parsedFee !== null && Number.isFinite(parsedFee) ? parsedFee : null,
      freeDeliveryThreshold:
        parsedThreshold !== null && Number.isFinite(parsedThreshold)
          ? parsedThreshold
          : null,
      pixDiscountPercent: parsedPix,
      aboutText: aboutText.trim(),
      deliveryPolicy: deliveryPolicy.trim(),
      returnsPolicy: returnsPolicy.trim(),
    });
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl py-10 text-sm text-ink-soft">
        Carregando configurações...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
          Identidade e regras comerciais
        </p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink">
          Configurações da Loja
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Todas as informações e textos abaixo atualizam automaticamente a
          barra superior, os cards de produto, o checkout e as páginas
          institucionais.
        </p>
      </div>

      {/* Formulário principal */}
      <form
        onSubmit={handleSaveSettings}
        className="lumina-card p-5 sm:p-8 space-y-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
              Nome da loja
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
              Instagram
            </label>
            <input
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
              WhatsApp oficial da loja
            </label>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="[CONFIRMAR] ou (XX) XXXXX-XXXX"
              className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
              Cidade / Bairros atendidos
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
              Horário de atendimento
            </label>
            <input
              type="text"
              value={businessHours}
              onChange={(e) => setBusinessHours(e.target.value)}
              className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
              Frase da barra superior
            </label>
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>
        </div>

        {/* Entrega / Retirada / Pix */}
        <div className="rounded-2xl bg-blush-50/70 p-4 space-y-4 lumina-border-rose-soft">
          <div className="flex flex-wrap gap-5 text-sm font-bold text-ink">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={deliveryEnabled}
                onChange={(e) => setDeliveryEnabled(e.target.checked)}
                className="h-4 w-4 accent-plum"
              />
              Entrega ativa
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pickupEnabled}
                onChange={(e) => setPickupEnabled(e.target.checked)}
                className="h-4 w-4 accent-plum"
              />
              Retirada local ativa
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hidePublicWhatsapp}
                onChange={(e) => setHidePublicWhatsapp(e.target.checked)}
                className="h-4 w-4 accent-plum"
              />
              Ocultar WhatsApp da dona na vitrine pública
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                Taxa padrão (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                placeholder="Vazio = combinar"
                className="h-10 w-full rounded-full bg-pearl px-3.5 text-xs font-bold text-ink lumina-border-rose focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                Entrega grátis a partir (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={freeDeliveryThreshold}
                onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
                placeholder="Vazio = desativado"
                className="h-10 w-full rounded-full bg-pearl px-3.5 text-xs font-bold text-ink lumina-border-rose focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                Desconto Pix (%)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="50"
                value={pixDiscountPercent}
                onChange={(e) => setPixDiscountPercent(e.target.value)}
                placeholder="0 = ocultar"
                className="h-10 w-full rounded-full bg-pearl px-3.5 text-xs font-bold text-ink lumina-border-rose focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Textos institucionais */}
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
              Texto Sobre a LUMINÁ
            </label>
            <textarea
              rows={3}
              value={aboutText}
              onChange={(e) => setAboutText(e.target.value)}
              className="w-full rounded-2xl bg-blush-50 px-4 py-3 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
              Política de Entrega e Retirada
            </label>
            <textarea
              rows={2}
              value={deliveryPolicy}
              onChange={(e) => setDeliveryPolicy(e.target.value)}
              className="w-full rounded-2xl bg-blush-50 px-4 py-3 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
              Política de Trocas e Devoluções
            </label>
            <textarea
              rows={2}
              value={returnsPolicy}
              onChange={(e) => setReturnsPolicy(e.target.value)}
              className="w-full rounded-2xl bg-blush-50 px-4 py-3 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-plum px-8 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          Salvar configurações
        </button>
      </form>

      {/* Seção Cupons de Desconto */}
      <section id="cupons" className="lumina-card p-5 sm:p-8 space-y-4">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-ink">
            Cupons de Desconto
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Crie, ative/desative ou remova cupons aceitos na sacola.
          </p>
        </div>
        <CouponsManager />
      </section>

      {/* Reset discreto (apenas em desenvolvimento) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-gold/20 bg-pearl/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-ink">
              Restaurar dados de demonstração
            </p>
            <p className="text-xs text-ink-soft">
              Volta produtos, pedidos, avaliações, cupons e configurações ao estado
              inicial do protótipo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Deseja restaurar todos os dados de demonstração?'
                )
              ) {
                resetDemoData();
              }
            }}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-rose-gold/30 bg-blush-50 px-4 text-xs font-bold text-ink-soft hover:bg-blush-100 hover:text-ink cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restaurar demo
          </button>
        </div>
      )}
    </div>
  );
}
