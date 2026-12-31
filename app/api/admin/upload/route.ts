import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/requireAdmin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { slugify } from '@/lib/format';

const ALLOWED_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const client = createAdminSupabaseClient();
  if (!client) {
    return NextResponse.json(
      { error: 'Storage Supabase não configurado neste ambiente.', mode: 'demo' },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: 'Requisição multipart inválida.' },
      { status: 400 }
    );
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Nenhum arquivo enviado.' },
      { status: 400 }
    );
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: 'Formato inválido. Envie apenas PNG, JPG ou WebP.' },
      { status: 400 }
    );
  }

  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json(
      { error: 'Arquivo muito grande. O limite máximo é 5 MB.' },
      { status: 400 }
    );
  }

  const baseName = slugify(file.name.replace(/\.[^.]+$/, '')) || 'produto';
  const safePath = `products/${Date.now()}-${baseName.slice(0, 48)}.${ext}`;
  const buffer = await file.arrayBuffer();

  const { error: uploadError } = await client.storage
    .from('lumina-media')
    .upload(safePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: 'Falha ao enviar imagem para o armazenamento.' },
      { status: 500 }
    );
  }

  const { data: pub } = client.storage
    .from('lumina-media')
    .getPublicUrl(safePath);

  return NextResponse.json({
    ok: true,
    url: pub.publicUrl,
    path: safePath,
  });
}
