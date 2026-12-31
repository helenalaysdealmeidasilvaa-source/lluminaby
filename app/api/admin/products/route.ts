import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/requireAdmin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { slugify } from '@/lib/format';
import { DbProductRow, mapDbProductToProduct } from '@/services/mappers';
import { Product } from '@/types/lumina';

const PRODUCT_SELECT =
  '*, categories(name, slug), brands(name, slug), product_variants(*)';

async function resolveCategoryId(
  client: NonNullable<ReturnType<typeof createAdminSupabaseClient>>,
  categorySlug: string,
  categoryName: string
): Promise<string | null> {
  const safeSlug = slugify(categorySlug || categoryName || 'maquiagem');
  const { data: existing } = await client
    .from('categories')
    .select('id')
    .eq('slug', safeSlug)
    .maybeSingle();
  if (existing?.id) return existing.id;

  const { data: created } = await client
    .from('categories')
    .insert({ name: categoryName || safeSlug, slug: safeSlug, is_active: true })
    .select('id')
    .maybeSingle();
  return created?.id ?? null;
}

async function resolveBrandId(
  client: NonNullable<ReturnType<typeof createAdminSupabaseClient>>,
  brandName: string
): Promise<string | null> {
  const cleanName = brandName.trim() || 'LUMINÁ';
  const safeSlug = slugify(cleanName);
  const { data: existing } = await client
    .from('brands')
    .select('id')
    .eq('slug', safeSlug)
    .maybeSingle();
  if (existing?.id) return existing.id;

  const { data: created } = await client
    .from('brands')
    .insert({ name: cleanName, slug: safeSlug })
    .select('id')
    .maybeSingle();
  return created?.id ?? null;
}

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo', products: [] });
  }

  const { data, error } = await client
    .from('products')
    .select(PRODUCT_SELECT)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao listar produtos.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    products: (data as DbProductRow[]).map(mapDbProductToProduct),
  });
}

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo' });
  }

  let body: Partial<Product>;
  try {
    body = (await request.json()) as Partial<Product>;
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  if (!body.name || typeof body.price !== 'number') {
    return NextResponse.json(
      { error: 'Nome e preço são obrigatórios.' },
      { status: 400 }
    );
  }

  const [categoryId, brandId] = await Promise.all([
    resolveCategoryId(
      client,
      body.categorySlug ?? 'maquiagem',
      body.category ?? 'Maquiagem'
    ),
    resolveBrandId(client, body.brand ?? 'LUMINÁ'),
  ]);

  const safeSlug =
    slugify(body.slug || body.name) ||
    `produto-${Date.now().toString(36)}`;

  const basePrice = Number(body.price);
  const wantPromo = Boolean(body.promoActive);
  const rawPromoPrice =
    body.promoPrice !== undefined && body.promoPrice !== null
      ? Number(body.promoPrice)
      : null;

  if (wantPromo) {
    if (
      rawPromoPrice === null ||
      !Number.isFinite(rawPromoPrice) ||
      rawPromoPrice <= 0 ||
      rawPromoPrice >= basePrice
    ) {
      return NextResponse.json(
        {
          error:
            'O preço promocional deve ser maior que R$ 0,00 e menor que o preço normal.',
        },
        { status: 400 }
      );
    }
  }

  const { data: inserted, error } = await client
    .from('products')
    .insert({
      slug: safeSlug,
      name: body.name.trim(),
      short_description: body.shortDescription ?? '',
      description: body.description ?? '',
      how_to_use: body.howToUse ?? '',
      ingredients: body.ingredients ?? '',
      care_notes: body.careNotes ?? '',
      category_id: categoryId,
      brand_id: brandId,
      price: body.price,
      compare_at_price: body.compareAtPrice ?? null,
      promo_active: wantPromo,
      promo_price: wantPromo ? Number(rawPromoPrice!.toFixed(2)) : null,
      promo_label: wantPromo
        ? (body.promoLabel?.trim().slice(0, 24) || 'Oferta')
        : null,
      stock: Math.max(0, Math.floor(Number(body.stock ?? 0))),
      low_stock_threshold: Math.max(
        0,
        Math.floor(Number(body.lowStockThreshold ?? 3))
      ),
      badge: body.badge ?? null,
      image_cutout_url: body.imageCutout ?? body.imageOriginal ?? '',
      image_original_url: body.imageOriginal ?? body.imageCutout ?? '',
      is_active: body.isActive ?? true,
      is_featured_hero: body.isFeaturedHero ?? false,
      hero_order: body.heroOrder ?? 99,
      hero_keyword: body.heroKeyword ?? null,
      hero_theme: body.heroTheme ?? null,
      necessaire_group: body.necessaireGroup ?? null,
      is_bestseller: body.isBestseller ?? false,
      is_new: body.isNew ?? false,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return NextResponse.json(
      { error: 'Erro ao criar produto no banco.' },
      { status: 400 }
    );
  }

  if (Array.isArray(body.variants) && body.variants.length > 0) {
    await client.from('product_variants').insert(
      body.variants.map((v, idx) => ({
        product_id: inserted.id,
        name: v.name,
        sku: v.sku ?? null,
        color_hex: v.colorHex ?? null,
        price_override: v.priceOverride ?? null,
        stock: Math.max(0, Math.floor(Number(v.stock ?? 0))),
        is_active: true,
        sort_order: idx,
      }))
    );
  }

  const { data: fullRow } = await client
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('id', inserted.id)
    .single();

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    product: fullRow ? mapDbProductToProduct(fullRow as DbProductRow) : null,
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

  let body: { id?: string; partial?: Partial<Product> };
  try {
    body = (await request.json()) as { id?: string; partial?: Partial<Product> };
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  if (!body.id || !body.partial) {
    return NextResponse.json(
      { error: 'ID e campos de atualização são obrigatórios.' },
      { status: 400 }
    );
  }

  const p = body.partial;
  const updateObj: Record<string, unknown> = {};

  if (p.name !== undefined) updateObj.name = p.name.trim();
  if (p.slug !== undefined) updateObj.slug = slugify(p.slug);
  if (p.shortDescription !== undefined)
    updateObj.short_description = p.shortDescription;
  if (p.description !== undefined) updateObj.description = p.description;
  if (p.howToUse !== undefined) updateObj.how_to_use = p.howToUse;
  if (p.ingredients !== undefined) updateObj.ingredients = p.ingredients ?? '';
  if (p.careNotes !== undefined) updateObj.care_notes = p.careNotes ?? '';
  if (p.price !== undefined) updateObj.price = p.price;
  if (p.compareAtPrice !== undefined)
    updateObj.compare_at_price = p.compareAtPrice ?? null;
  if (
    p.promoActive !== undefined ||
    p.promoPrice !== undefined ||
    p.promoLabel !== undefined
  ) {
    const { data: existingProd } = await client
      .from('products')
      .select('price, promo_active, promo_price, promo_label')
      .eq('id', body.id)
      .maybeSingle();

    const effectiveBase =
      p.price !== undefined
        ? Number(p.price)
        : Number(existingProd?.price ?? 0);
    const nextActive =
      p.promoActive !== undefined
        ? Boolean(p.promoActive)
        : Boolean(existingProd?.promo_active);
    const nextPromo =
      p.promoPrice !== undefined
        ? p.promoPrice !== null
          ? Number(p.promoPrice)
          : null
        : existingProd?.promo_price !== null &&
            existingProd?.promo_price !== undefined
          ? Number(existingProd.promo_price)
          : null;

    if (nextActive) {
      if (
        nextPromo === null ||
        !Number.isFinite(nextPromo) ||
        nextPromo <= 0 ||
        nextPromo >= effectiveBase
      ) {
        return NextResponse.json(
          {
            error:
              'O preço promocional deve ser maior que R$ 0,00 e menor que o preço normal.',
          },
          { status: 400 }
        );
      }
      updateObj.promo_active = true;
      updateObj.promo_price = Number(nextPromo.toFixed(2));
      if (p.promoLabel !== undefined) {
        updateObj.promo_label = p.promoLabel?.trim().slice(0, 24) || 'Oferta';
      } else if (!existingProd?.promo_label) {
        updateObj.promo_label = 'Oferta';
      }
    } else {
      updateObj.promo_active = false;
      if (p.promoPrice === null) updateObj.promo_price = null;
      if (p.promoLabel === null) updateObj.promo_label = null;
    }
  }
  if (p.stock !== undefined)
    updateObj.stock = Math.max(0, Math.floor(Number(p.stock)));
  if (p.lowStockThreshold !== undefined)
    updateObj.low_stock_threshold = Math.max(
      0,
      Math.floor(Number(p.lowStockThreshold))
    );
  if (p.badge !== undefined) updateObj.badge = p.badge ?? null;
  if (p.imageCutout !== undefined) updateObj.image_cutout_url = p.imageCutout;
  if (p.imageOriginal !== undefined)
    updateObj.image_original_url = p.imageOriginal;
  if (p.isActive !== undefined) updateObj.is_active = p.isActive;
  if (p.isFeaturedHero !== undefined)
    updateObj.is_featured_hero = p.isFeaturedHero;
  if (p.heroOrder !== undefined) updateObj.hero_order = p.heroOrder ?? 99;
  if (p.heroKeyword !== undefined) updateObj.hero_keyword = p.heroKeyword ?? null;
  if (p.heroTheme !== undefined) updateObj.hero_theme = p.heroTheme ?? null;
  if (p.necessaireGroup !== undefined)
    updateObj.necessaire_group = p.necessaireGroup ?? null;
  if (p.isBestseller !== undefined) updateObj.is_bestseller = p.isBestseller;
  if (p.isNew !== undefined) updateObj.is_new = p.isNew;

  if (p.categorySlug !== undefined || p.category !== undefined) {
    updateObj.category_id = await resolveCategoryId(
      client,
      p.categorySlug ?? 'maquiagem',
      p.category ?? 'Maquiagem'
    );
  }
  if (p.brand !== undefined) {
    updateObj.brand_id = await resolveBrandId(client, p.brand);
  }

  if (Object.keys(updateObj).length > 0) {
    const { error } = await client
      .from('products')
      .update(updateObj)
      .eq('id', body.id);
    if (error) {
      return NextResponse.json(
        { error: 'Erro ao atualizar produto.' },
        { status: 400 }
      );
    }
  }

  if (Array.isArray(p.variants)) {
    await client.from('product_variants').delete().eq('product_id', body.id);
    if (p.variants.length > 0) {
      await client.from('product_variants').insert(
        p.variants.map((v, idx) => ({
          product_id: body.id,
          name: v.name,
          sku: v.sku ?? null,
          color_hex: v.colorHex ?? null,
          price_override: v.priceOverride ?? null,
          stock: Math.max(0, Math.floor(Number(v.stock ?? 0))),
          is_active: true,
          sort_order: idx,
        }))
      );
    }
  }

  const { data: fullRow } = await client
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('id', body.id)
    .maybeSingle();

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    product: fullRow ? mapDbProductToProduct(fullRow as DbProductRow) : null,
  });
}

export async function DELETE(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo' });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });
  }

  const { error } = await client.from('products').delete().eq('id', id);
  if (error) {
    return NextResponse.json(
      { error: 'Erro ao excluir produto.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, mode: 'supabase' });
}
