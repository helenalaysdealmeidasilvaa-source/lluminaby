import { NextResponse } from 'next/server';
import { calculatePromoPriceFromPercent } from '@/lib/pricing';
import { requireAdminSession } from '@/lib/requireAdmin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

interface ApplyPromotionsBody {
  productIds?: unknown;
  mode?: unknown;
  value?: unknown;
  promoLabel?: unknown;
}

interface DeletePromotionsBody {
  productIds?: unknown;
}

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  let body: ApplyPromotionsBody;
  try {
    body = (await request.json()) as ApplyPromotionsBody;
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const productIds = Array.isArray(body.productIds)
    ? body.productIds.filter(
        (id): id is string => typeof id === 'string' && id.trim().length > 0
      )
    : [];

  if (productIds.length === 0) {
    return NextResponse.json(
      { error: 'Selecione pelo menos 1 produto.' },
      { status: 400 }
    );
  }

  const mode = body.mode === 'percent' || body.mode === 'fixed' ? body.mode : null;
  const value = Number(body.value);
  const rawLabel =
    typeof body.promoLabel === 'string' ? body.promoLabel.trim().slice(0, 24) : '';
  const promoLabel = rawLabel || 'Oferta';

  if (!mode || !Number.isFinite(value) || value <= 0) {
    return NextResponse.json(
      { error: 'Informe um valor promocional válido maior que zero.' },
      { status: 400 }
    );
  }

  if (mode === 'percent' && value >= 100) {
    return NextResponse.json(
      { error: 'O desconto em percentual deve ficar entre 1% e 99%.' },
      { status: 400 }
    );
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo', updatedIds: productIds });
  }

  const { data: rows, error: fetchError } = await client
    .from('products')
    .select('id, name, price')
    .in('id', productIds);

  if (fetchError || !rows || rows.length === 0) {
    return NextResponse.json(
      { error: 'Nenhum produto encontrado para aplicar promoção.' },
      { status: 404 }
    );
  }

  const updates: Array<{ id: string; promoPrice: number }> = [];
  for (const row of rows) {
    const price = Number(row.price);
    const nextPromo =
      mode === 'percent'
        ? calculatePromoPriceFromPercent(price, value)
        : Number(value.toFixed(2));

    if (!Number.isFinite(nextPromo) || nextPromo <= 0 || nextPromo >= price) {
      return NextResponse.json(
        {
          error: `O valor promocional para "${String(row.name)}" precisa ser maior que R$ 0,00 e menor que o preço original.`,
        },
        { status: 400 }
      );
    }

    updates.push({ id: String(row.id), promoPrice: nextPromo });
  }

  for (const item of updates) {
    const { error } = await client
      .from('products')
      .update({
        promo_active: true,
        promo_price: item.promoPrice,
        promo_label: promoLabel,
      })
      .eq('id', item.id);

    if (error) {
      return NextResponse.json(
        { error: 'Erro ao salvar promoção no banco.' },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    updatedCount: updates.length,
    updates,
  });
}

export async function DELETE(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  let body: DeletePromotionsBody;
  try {
    body = (await request.json()) as DeletePromotionsBody;
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const productIds = Array.isArray(body.productIds)
    ? body.productIds.filter(
        (id): id is string => typeof id === 'string' && id.trim().length > 0
      )
    : [];

  if (productIds.length === 0) {
    return NextResponse.json(
      { error: 'Informe pelo menos 1 produto para encerrar a promoção.' },
      { status: 400 }
    );
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo', clearedIds: productIds });
  }

  const { error } = await client
    .from('products')
    .update({
      promo_active: false,
      promo_price: null,
      promo_label: null,
    })
    .in('id', productIds);

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao encerrar promoção.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    clearedCount: productIds.length,
  });
}
