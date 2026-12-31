import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/requireAdmin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { DbReviewRow, mapDbReviewToReview } from '@/services/mappers';
import { ReviewStatus } from '@/types/lumina';

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json({ ok: true, mode: 'demo', reviews: [] });
  }

  const { data, error } = await client
    .from('reviews')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao listar avaliações.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    reviews: (data as DbReviewRow[]).map(mapDbReviewToReview),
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

  let body: { reviewId?: string; status?: ReviewStatus; storeReply?: string | null };
  try {
    body = (await request.json()) as {
      reviewId?: string;
      status?: ReviewStatus;
      storeReply?: string | null;
    };
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  if (!body.reviewId) {
    return NextResponse.json(
      { error: 'ID da avaliação obrigatório.' },
      { status: 400 }
    );
  }

  const updateObj: Record<string, unknown> = {};
  if (
    body.status &&
    ['pendente', 'aprovada', 'recusada'].includes(body.status)
  ) {
    updateObj.status = body.status;
  }
  if (body.storeReply !== undefined) {
    const clean = body.storeReply?.trim() || null;
    updateObj.store_reply = clean;
    updateObj.replied_at = clean ? new Date().toISOString() : null;
  }

  if (Object.keys(updateObj).length === 0) {
    return NextResponse.json({ ok: true, mode: 'supabase' });
  }

  const { error } = await client
    .from('reviews')
    .update(updateObj)
    .eq('id', body.reviewId);

  if (error) {
    return NextResponse.json(
      { error: 'Erro ao atualizar avaliação.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, mode: 'supabase' });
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

  const { error } = await client.from('reviews').delete().eq('id', id);
  if (error) {
    return NextResponse.json(
      { error: 'Erro ao excluir avaliação.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, mode: 'supabase' });
}
