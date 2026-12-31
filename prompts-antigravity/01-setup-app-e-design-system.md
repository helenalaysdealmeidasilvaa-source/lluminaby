# ETAPA 1 — Setup do Projeto (`app/`), Design System Blush Pearl e Shell Global

Leia primeiro `docs/01-especificacao-lumina.md`, `src/types/lumina.ts` e `src/data/demo-data.ts` que já estão nesta pasta.

Inicialize e configure um projeto **Next.js (App Router) + TypeScript + Tailwind CSS + GSAP (`gsap`) + Lucide React (`lucide-react`)** nesta mesma pasta, preservando as pastas `public/produtos/`, `src/types/`, `src/data/`, `docs/` e `supabase/`.

### O que você deve construir agora nesta Etapa 1:

1. **Estrutura definitiva da pasta `app/`:**
   - `app/layout.tsx`: carrega Google Fonts **Cormorant Garamond** (500, 600, 700, normal e italic) e **Manrope** (400, 500, 600, 700, 800), envolve o app com `LuminaStoreProvider`, define metadata PT-BR da **LUMINÁ Beauty & Accessories**.
   - `app/globals.css`: registra todos os tokens do Design System **Blush Pearl**:
     ```css
     --blush-50:#FFF8F7; --blush-100:#FDECEA; --blush-200:#FBDCD9;
     --blush-300:#F7C7C7; --blush-400:#EFA9AD; --rose-500:#C96F7B;
     --rose-gold:#B76E58; --gold-light:#E8C39E; --pearl:#FFFDF9;
     --ink:#3B2226; --ink-soft:#6B4A50; --plum:#4A2530;
     --success:#2F7D5B; --warning:#9A6A12; --danger:#B3261E;
     ```
     Inclui utilitários para cards arredondados (`20px–28px`), imagens em arco (`rounded-t-full`), sombras rosadas difusas, bordas dourado rosé sutis, grain SVG sutil para seções editoriais e `@property` tipadas (`--bgA`, `--bgB`, `--bgDeep`, `--glow`, `--accent`) para interpolação suave do Hero. Respeite `prefers-reduced-motion: reduce`.
   - `app/(vitrine)/layout.tsx`: renderiza a Barra Superior de Anúncio (editável via `storeSettings.announcementText`), o `Header` fixo (ganha fundo pérola translúcido + backdrop blur ao rolar), o `CartDrawer` global e o `Footer` completo.
   - `app/admin/layout.tsx`: layout separado e limpo para o painel da lojista (sidebar no desktop, drawer no mobile, topo com botão "Ver Vitrine" e aviso discreto "Modo Demo — na versão final protegido por login da lojista").

2. **Estado Global (`src/context/LuminaStoreContext.tsx`):**
   - Carrega inicialmente de `src/data/demo-data.ts` e persiste automaticamente em `localStorage` (com botão de resetar demo no admin se quiser).
   - Gerencia: `products`, `cart`, `favorites`, `customerSession`, `orders`, `reviews`, `coupons`, `storeSettings`, `cartDrawerOpen` e `toast`.
   - Qualquer alteração feita no `/admin` (novo produto, mudança de preço, estoque, aprovação de avaliação, mudança de status do pedido, alteração de configuração) deve atualizar o estado global na hora e refletir na vitrine.
   - Inclua `idempotencyKey` simples ao criar pedido para impedir clique duplo.

3. **Componentes do Shell Público (`src/components/layout/`):**
   - `Header.tsx`: Logo LUMINÁ (tenta `/logo-lumina.png` com fallback tipográfico elegante em Cormorant Garamond), links (Início, Catálogo, menu dropdown real de Categorias com contagem, Feedbacks, Sobre), busca expansível com autocomplete em tempo real nos 13 produtos, botões de Favoritos, Conta e Sacola com badge animado (`id="header-bag-target"` para receber o efeito "voar para a sacola").
   - `CartDrawer.tsx`: gaveta lateral direita com itens, foto, variação, controle de quantidade respeitando estoque, botão remover com **Desfazer**, cupom `LUMINA10`, subtotal e CTA "Finalizar pedido".
   - `Footer.tsx`: navegação completa, Instagram `@llumina.beautyy`, WhatsApp `[CONFIRMAR]`, selo "Protótipo demonstrativo" e link discreto **"Área da lojista"** apontando para `/admin`.
   - `MobileBottomNav.tsx`: barra inferior opcional no mobile (Início, Catálogo, Busca, Sacola, Conta) sem sobrepor CTAs nem quebrar em 360px.

Valide `npm run build` sem erros de TypeScript antes de finalizar esta etapa.
