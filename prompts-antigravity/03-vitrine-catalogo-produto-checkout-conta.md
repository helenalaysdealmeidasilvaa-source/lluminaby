# ETAPA 3 — Vitrine Completa, Catálogo, Produto, Solicitação de Pedido e Conta

Leia `docs/01-especificacao-lumina.md` (seções 6 a 10 e 14) para garantir 100% de fidelidade às regras comerciais e de UX.

Construa todas as telas da área pública dentro de `app/(vitrine)/`:

1. **Home completa (`app/(vitrine)/page.tsx`):**
   Monte na ordem exata, mantendo `HeroShowcase` e `NecessaireSection` da Etapa 2:
   1. `HeroShowcase` (Hero 2.5D)
   2. Trilho horizontal arrastável de Categorias com ícones lineares e contagem real
   3. Faixa de Diferenciais reais do modelo (Catálogo organizado, Pedido pelo site, Atendimento no WhatsApp, Avaliações reais)
   4. Grade **Novidades** com `ProductCard` reutilizável
   5. `NecessaireSection` ("Monte sua Nécessaire" com GSAP)
   6. Grade **Favoritos / Mais Vendidos**
   7. Bloco **Feedbacks & Avaliações** (nota média real das avaliações aprovadas, cards com rótulo discreto "Exemplo do protótipo" quando `isDemo === true`, link para `/feedbacks`)
   8. Chamada editorial para o Instagram `@llumina.beautyy`
   9. Bloco **Sobre a LUMINÁ** com imagem em arco e texto vindo de `storeSettings.aboutText`
   10. **FAQ resumido** em acordeão (como funciona o pedido sem cobrança online, entrega/retirada, pagamento, trocas)
   11. **Clube LUMINÁ** (convite opcional para novidades no WhatsApp com checkbox de consentimento explícito)

2. **`ProductCard.tsx` (`src/components/product/ProductCard.tsx`):**
   - Mostra imagem original ou recortada sobre fundo `#FDECEA` suave com zoom leve no hover.
   - Selo (`Novo`, `Favorito`, `Promoção` ou `Últimas unidades` se `stock <= lowStockThreshold`).
   - Marca, nome, categoria, média de estrelas (se houver avaliações aprovadas), preço em Manrope 800, preço anterior se promocional, preço no Pix **somente se `storeSettings.pixDiscountPercent > 0`**.
   - Botão Favoritar e botão rápido **Adicionar** (se o produto tiver variações, ex: Máscara Vivai Preto/Marrom, abre mini-seletor rápido de tom antes de adicionar; dispara `flyToBag`).
   - Estado Esgotado claro quando `stock === 0`.

3. **Catálogo e Categorias (`app/(vitrine)/catalogo/page.tsx` e `app/(vitrine)/categoria/[slug]/page.tsx`):**
   - Busca com autocomplete por nome, marca e categoria.
   - Filtros combináveis refletidos na URL (`searchParams`): categoria, marca, faixa de preço, apenas disponíveis, apenas promoções.
   - Ordenação: relevância, mais vendidos, novidades, menor preço, maior preço, melhor avaliação.
   - Chips de filtros ativos + "Limpar filtros", contador de resultados, grade responsiva (2 cols mobile / 3 tablet / 4 desktop) e estado vazio amigável.

4. **Página do Produto (`app/(vitrine)/produto/[slug]/page.tsx`):**
   - Breadcrumb, galeria alternando foto recortada e foto original com zoom/lightbox modal.
   - Marca, nome, estrelas + link âncora para avaliações, preço e aviso de estoque.
   - Seletor de variações (bolinha de cor + nome + estoque por variação).
   - Seletor de quantidade limitado ao estoque, botões **"Adicionar à sacola"** (com `flyToBag`) e **"Pedir agora"**, Favoritar e Compartilhar.
   - Acordeões: Descrição, Como usar, Entrega/Retirada (`storeSettings.deliveryPolicy`) e Cuidados.
   - Avaliações deste produto + formulário para cliente logada enviar avaliação (entra como `pendente` para moderação no `/admin`).
   - Produtos relacionados e barra fixa de compra no rodapé mobile.

5. **Sacola e Finalização SEM Webhook de Pagamento:**
   - `app/(vitrine)/sacola/page.tsx`: revisão completa, alterar quantidade, remover/desfazer, cupom (`LUMINA10`), campo de observação, resumo.
   - `app/(vitrine)/finalizar/page.tsx`: fluxo em etapas claras com resumo fixo no desktop:
     1. **Identificação:** Nome completo + WhatsApp com máscara brasileira `(XX) XXXXX-XXXX` (pré-preenche se logada).
     2. **Recebimento:** Entrega (rua, número, complemento, bairro, cidade, referência, melhor horário) ou Retirada local (respeitando `storeSettings`).
     3. **Pagamento pretendido:** Pix, Cartão, Dinheiro ou Combinar — texto explícito de que é **apenas preferência**, sem cobrança automática no site.
     4. **Revisão + Consentimento obrigatório:** checkbox autorizando a LUMINÁ a chamar no WhatsApp sobre o pedido. Aviso claro de que estoque, taxa de entrega e total final serão confirmados pela lojista.
     5. Ao enviar: gera código `LUM-XXXX`, salva o pedido no contexto/`localStorage`, limpa a sacola e redireciona para `/pedido/[codigo]/confirmacao`.
   - `app/(vitrine)/pedido/[codigo]/confirmacao/page.tsx`: mostra código, resumo dos itens, status **"Aguardando contato da loja"**, explicação dos próximos passos e oferta de criar/entrar na conta com o mesmo Nome + WhatsApp.

6. **Conta Simples da Cliente (`app/(vitrine)/entrar/page.tsx` e `app/(vitrine)/minha-conta/page.tsx`):**
   - Login/cadastro sem senha: Nome + WhatsApp → campo de código de 6 dígitos (dica discreta no protótipo: `Código demonstrativo: 123456`).
   - Área da cliente com abas: **Meus Pedidos** (mostra status atualizado em tempo real conforme a dona muda no `/admin` + botão "Repetir pedido"), **Favoritos**, **Minhas Avaliações** (pendentes/publicadas e botão para avaliar itens de pedidos com status `entregue` ganhando selo **Compra Verificada**) e **Meus Dados / Sair**.

7. **Feedbacks e Institucionais:**
   - `app/(vitrine)/feedbacks/page.tsx`: nota média, distribuição 1–5 estrelas, filtro por produto/nota, cards e formulário de depoimento.
   - Páginas simples e limpas usando textos editáveis de `storeSettings`: `/sobre`, `/contato`, `/ajuda/entrega`, `/ajuda/trocas`, `/ajuda/perguntas-frequentes`, `/privacidade`, `/termos` e `app/not-found.tsx`.

Teste todos os fluxos no mobile (360px) e desktop e rode `npm run build`.
