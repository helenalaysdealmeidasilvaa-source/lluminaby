# ETAPA 5 — Integração Real com Supabase (Banco, Auth, Storage, RLS) e Deploy Vercel

Só execute esta etapa depois de aprovar o visual das Etapas 1 a 4 (e criar o projeto no Supabase).

Os arquivos SQL oficiais já estão prontos dentro da pasta `supabase/`:
- `supabase/01_schema_e_rls.sql` (tabelas, triggers, RPC `create_order_request` com recálculo server-side e idempotência, RLS completa e bucket `lumina-media`)
- `supabase/02_seed_13_produtos.sql` (categorias, marcas, configurações e os 13 produtos reais)

### Tarefas de integração para executar agora:

1. **Dependências e Variáveis de Ambiente:**
   - Instale `@supabase/supabase-js` e `@supabase/ssr`.
   - Crie `.env.example` com:
     ```env
     NEXT_PUBLIC_SUPABASE_URL=
     NEXT_PUBLIC_SUPABASE_ANON_KEY=
     ```
   - Crie `src/lib/supabase/client.ts` (browser client), `src/lib/supabase/server.ts` (server client) e `middleware.ts` protegendo `/admin/*` (redirecionando para `/admin/login` se não autenticado ou se `profiles.role` não for `'admin'` ou `'assistant'`).

2. **Camada de Serviços (`src/services/`):**
   - Mantenha fallback gracioso: se `NEXT_PUBLIC_SUPABASE_URL` não estiver configurada, o app continua rodando no modo `DEMO_DATA`; se estiver configurada, usa Supabase 100% real.
   - `productsService.ts`: busca catálogo, variações e categorias do Supabase; no admin, salva/edita produtos e faz upload real de imagens no bucket público `lumina-media` (validando tipo PNG/JPG/WebP e limite de 5MB).
   - `ordersService.ts`: finalização do pedido chama a RPC `supabase.rpc('create_order_request', ...)` (garantindo recálculo de preço/cupom no servidor e idempotência). No admin, lista pedidos, altera status e atualiza histórico.
   - `reviewsService.ts`: envia avaliação como `pendente`, valida automaticamente se existe pedido `entregue` com aquele produto para marcar `is_verified_purchase = true`, e permite moderação/resposta no admin.
   - `settingsService.ts`: lê e atualiza `store_settings` e `coupons`.

3. **Autenticação Real:**
   - Crie `app/admin/login/page.tsx` para a dona entrar com e-mail e senha do Supabase Auth (com verificação de papel `admin` na tabela `profiles`).
   - Para as clientes em `/entrar`: conecte ao fluxo configurado (OTP via SMS/WhatsApp quando provedor estiver ativo, ou autenticação simplificada por WhatsApp + PIN/e-mail compatível com Supabase Auth, mantendo o perfil sincronizado em `public.profiles`).

4. **Checklist de Produção / Vercel:**
   - Remova o selo de protótipo automaticamente quando `store_settings.demo_mode === false`.
   - Adicione `sitemap.ts`, `robots.ts` e Open Graph dinâmico em `app/(vitrine)/produto/[slug]/page.tsx`.
   - Verifique `npm run build` sem warnings críticos ou vazamento de chaves privadas no client bundle.
