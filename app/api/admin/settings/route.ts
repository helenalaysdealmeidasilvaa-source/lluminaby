import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/requireAdmin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { DbStoreSettingsRow, mapDbSettingsToSettings } from '@/services/mappers';
import { StoreSettings } from '@/types/lumina';

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo', settings: null });
  }

  const { data, error } = await client
    .from('store_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: 'Configurações não encontradas.' },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    settings: mapDbSettingsToSettings(data as DbStoreSettingsRow),
  });
}

export async function PATCH(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo' });
  }

  let body: Partial<StoreSettings>;
  try {
    body = (await request.json()) as Partial<StoreSettings>;
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const updateObj: Record<string, unknown> = {};
  if (body.name !== undefined) updateObj.store_name = body.name;
  if (body.instagram !== undefined) updateObj.instagram_handle = body.instagram;
  if (body.whatsapp !== undefined) updateObj.whatsapp_number = body.whatsapp;
  if (body.hidePublicWhatsapp !== undefined)
    updateObj.hide_public_whatsapp = body.hidePublicWhatsapp;
  if (body.city !== undefined) updateObj.city_area = body.city;
  if (body.businessHours !== undefined)
    updateObj.business_hours = body.businessHours;
  if (body.announcementText !== undefined)
    updateObj.announcement_text = body.announcementText;
  if (body.pixDiscountPercent !== undefined) {
    const val = Number(body.pixDiscountPercent);
    if (Number.isFinite(val)) {
      updateObj.pix_discount_percent = Math.max(0, Math.min(50, val));
    }
  }
  if (body.freeDeliveryThreshold !== undefined) {
    if (body.freeDeliveryThreshold === null) {
      updateObj.free_delivery_threshold = null;
    } else {
      const val = Number(body.freeDeliveryThreshold);
      if (Number.isFinite(val) && val >= 0) {
        updateObj.free_delivery_threshold = val;
      }
    }
  }
  if (body.deliveryFee !== undefined) {
    if (body.deliveryFee === null) {
      updateObj.default_delivery_fee = null;
    } else {
      const val = Number(body.deliveryFee);
      if (Number.isFinite(val) && val >= 0) {
        updateObj.default_delivery_fee = val;
      }
    }
  }
  if (body.pickupEnabled !== undefined)
    updateObj.pickup_enabled = body.pickupEnabled;
  if (body.deliveryEnabled !== undefined)
    updateObj.delivery_enabled = body.deliveryEnabled;
  if (body.aboutText !== undefined) updateObj.about_text = body.aboutText;
  if (body.deliveryPolicy !== undefined)
    updateObj.delivery_policy = body.deliveryPolicy;
  if (body.returnsPolicy !== undefined)
    updateObj.returns_policy = body.returnsPolicy;
  if (body.demoMode !== undefined) updateObj.demo_mode = body.demoMode;

  const { error } = await client
    .from('store_settings')
    .update(updateObj)
    .eq('id', 1);

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao salvar configurações.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, mode: 'supabase' });
}
