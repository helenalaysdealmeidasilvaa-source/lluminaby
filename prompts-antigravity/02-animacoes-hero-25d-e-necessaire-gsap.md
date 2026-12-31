# ETAPA 2 — Motor de Animações 2.5D / 3D (Hero Aero Drift + Nécessaire GSAP)

Leia os dois arquivos de referência dentro da pasta `docs/`:
- `docs/02-referencia-hero-aero-drift.html` (engenharia do Hero)
- `docs/03-referencia-necessaire-cluley.md` (engenharia da Nécessaire com GSAP)

NÃO copie marcas, textos, cores, tênis, balas ou latinhas das referências. Extraia **exclusivamente a engenharia de movimento, física, parallax e timelines** e aplique na identidade **Blush Pearl** da LUMINÁ usando as **13 fotos PNG recortadas** em `public/produtos/recortados/` (puxando dinamicamente de `LuminaStoreContext`).

### Componente 1: `src/components/home/HeroShowcase.tsx` (Base: Aero Drift)
Palco de destaque na primeira dobra da Home (`min-h-[92svh]` no desktop, vertical limpo e fluido no mobile, zero rolagem horizontal):
- **Produtos dinâmicos:** exibe todos os produtos com `isFeaturedHero === true` ordenados por `heroOrder` (inicialmente os 5 destaques reais: Vivai Baby `GLOW`, Cute Cat `OLHAR`, LipHoney `LÁBIOS`, Primer Glass `BLUR`, Choco Eyes `CHOCO`).
- **Interpolação de tema com `@property`:** ao trocar de produto, o gradiente radial/linear de fundo interpola suavemente (`1.1s cubic-bezier(.45,0,.25,1)`) usando `product.heroTheme` dentro da família Blush Pearl.
- **Palavra gigante mascarada (`swapGiant`):** `product.heroKeyword` gigante atrás do produto em **Cormorant Garamond** maiúscula/itálica, com cada letra em `span` mascarado (`overflow-hidden`). Na troca, a palavra antiga desce letra por letra (`16ms` de stagger, `320ms`) e a nova sobe letra por letra (`34ms` de stagger, `820ms`, `cubic-bezier(.16,1,.3,1)`).
- **Produto 2.5D/3D flutuante:** wrapper com `perspective: 1400px` e `transform-style: preserve-3d`. Um único loop `requestAnimationFrame` aplica:
  - flutuação senoidal suave (`Math.sin(t * Math.PI * 2 / 4.2) * -7px`);
  - inclinação 3D reativa ao mouse no desktop (`rotateY(mx * 9deg) rotateX(-my * 5deg) translate3d(mx * 8px, bob, 0)`);
  - sombra rosada difusa embaixo que respira sincronizada (`scaleX: 1 + bob * 0.05`) e suaviza durante a troca;
  - pérolas e brilhos SVG ao redor em camadas com profundidades parallax diferentes.
- **Troca sequencial limpa (sem crossfade):** o produto atual sai deslizando e girando (`translateX(-dir * 34%) rotate(-dir * 7deg)`, `380ms`), e só depois o próximo entra (`820ms`, `cubic-bezier(.22,1,.36,1)`).
- **UI ao redor:**
  - Esquerda: selo circular pérola (`Novo`/`Favorito`), categoria, nome, descrição curta, preço em Manrope 800, botão pílula **"Adicionar à sacola"** e link **"Ver detalhes"**.
  - Direita/Inferior: miniaturas circulares dos destaques com **pílula branca/pérola deslizante** que acompanha o ativo (`750ms`), setas anterior/próxima, indicador `01 / 05` e botão Favoritar.
- **Voar para a sacola (Bezier Flyer):** crie um helper reutilizável `src/lib/flyToBag.ts`. Ao clicar em "Adicionar à sacola", um clone da imagem PNG recortada voa numa curva Bézier quadrática (arco para cima `-160px`) até `#header-bag-target`, diminuindo até `scale(0.1)` e girando `-18deg` em `950ms`. Ao chegar, o botão da sacola no Header faz squash-and-stretch (`scale(1.28,.8) -> scale(.9,1.1) -> 1`) e o contador pula.
- **UX obrigatória:** autoplay a cada `4.8s` **somente até a primeira interação** (pausa em hover/foco/aba oculta). **NUNCA sequestre o evento `wheel`** — o scroll vertical da loja deve funcionar livremente! Aceite miniaturas, setas, teclado quando focado e swipe horizontal no celular.

### Componente 2: `src/components/home/NecessaireSection.tsx` (Base: Cluley + GSAP 3.12)
Seção editorial interativa no meio da Home:
- **Palco da Nécessaire:** uma nécessaire/bolsa de maquiagem aberta desenhada em SVG/CSS premium (rosa blush `#F7C7C7`, textura matelassê sutil, detalhes e zíper dourado rosé `#B76E58`, com camada separada para a aba/tampa que abre e fecha) posicionada na parte inferior direita no desktop e centralizada embaixo no mobile.
- **4 Categorias interativas** (puxando produtos reais do contexto pelo campo `necessaireGroup`):
  1. `Skincare` (3 Séruns Alleva Skin) — fundo suave lavanda blush `#F6EEFA` → `#EEDAF5`
  2. `Pele Glow` (Vivai Baby, Primer Glass, Iluminador Compacto, Pó Banana) — fundo blush pérola `#FFF2EF` → `#F7C7C7`
  3. `Olhos` (Delineador Cute Cat, Máscara Sobrancelhas, Kit Choco Eyes) — fundo rosa cacau suave `#FAF0EC` → `#EBC8C2`
  4. `Lábios` (LipHoney, Lip Oil Ruby Rose, Kit Bobbi Rara) — fundo pêssego rosé `#FFF5EC` → `#F4C8B8`
- **Timeline GSAP fiel à referência Cluley:**
  1. **Pull-back:** os produtos flutuantes voltam sugados para a boca da nécessaire (`power2.in`, `0.42s`, `scale: 0.25`, rotação e `opacity: 0`), pérolas encolhem, título inclinado (`-7deg`, Cormorant Garamond itálico) sai para cima letra por letra, selo giratório encolhe e a aba da nécessaire fecha.
  2. **Color Flood + Giro:** camada circular com o novo gradiente expande via `clip-path: circle(0px at X Y)` a partir da boca da nécessaire até cobrir toda a seção (`0.85s power2.inOut`), enquanto a nécessaire dá um leve giro/pulso (`scale: 0.94 -> 1`).
  3. **Burst-in:** a aba reabre (`back.out(1.6)`), os produtos PNG recortados da nova categoria explodem suavemente para posições distribuídas (`back.out(1.25)`), pérolas e brilhos entram em cascata, e o novo título entra letra por letra (`power4.out`).
- **Interações extras:**
  - Wrapper interno separado com loop `requestAnimationFrame` para flutuação contínua + parallax leve do mouse (sem conflitar com GSAP).
  - Clicar na nécessaire faz ela balançar (`elastic.out`) e todos os produtos darem um pulinho.
  - Hover/toque em qualquer produto flutuante mostra mini-card flutuante com nome, preço e botão rápido **"+"** (disparando `flyToBag`) ou clique para abrir `/produto/[slug]`.
  - No mobile, altura natural sem travar rolagem e seletor horizontal em pílulas.
  - Com `prefers-reduced-motion: reduce`, desliga explosões, parallax e flutuação, fazendo troca instantânea e limpa.

Plugue os dois componentes na `app/(vitrine)/page.tsx` para testar imediatamente no navegador e valide `npm run build`.
