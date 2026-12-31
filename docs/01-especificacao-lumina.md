# LUMINÁ Beauty & Accessories — análise e especificação da loja-vitrine

Preparado para Cauan em 30/12/2026.

## 1. Resumo da decisão

A melhor estrutura não é copiar o site de referência nem transformar a loja inteira numa tela única sem rolagem. A proposta é combinar três camadas:

1. **Base comercial completa**, inspirada na arquitetura observada em `vitrinebeauty.com.br`: home, catálogo com busca/filtros/ordenação, página de produto, sacola, checkout, conta, pedidos e páginas institucionais.
2. **Hero de produto em destaque**, adaptado da referência dos tênis: palavra gigante atrás do produto, produto flutuando no centro, troca de tema, miniaturas com pílula deslizante, setas, swipe, parallax e animação de “voar para a sacola”.
3. **Seção interativa “Monte sua nécessaire”**, adaptada da referência da latinha de balas: os produtos saem de uma nécessaire, flutuam com pérolas e brilhos, voltam para dentro ao trocar de categoria, uma onda de cor se expande e os novos produtos surgem.

O restante da loja precisa ser rápido, claro e fácil de comprar, principalmente no celular. Animação forte fica concentrada no hero e numa seção editorial; catálogo, produto, sacola e checkout priorizam conversão.

> Regra de ouro: referências servem para estrutura e movimento. Não copiar marca, textos, fotos, preços, produtos ou assets dos sites/arquivos de referência.

---

## 2. O que foi observado no site de referência

Auditoria feita em 30/12/2026, sem finalizar pedido, criar conta, enviar formulário ou abrir WhatsApp.

### 2.1 Estrutura aproveitável

- Barra superior de anúncios rotativa.
- Cabeçalho global com navegação, busca, conta e carrinho com contador; cabeçalho fixo ao rolar.
- Home com hero em tela cheia, categorias em trilho horizontal, novidades, diferenciais, bloco sobre a loja, rodapé completo e botão flutuante de WhatsApp.
- Catálogo com contador, filtros laterais, ordenação e grade de produtos.
- Páginas de categoria com breadcrumb e categorias relacionadas.
- “Novidades” e “Mais vendidos” como visões ordenadas do mesmo catálogo, não páginas duplicadas.
- Página de produto com galeria, lightbox, preço, preço no Pix, botão de adicionar, cálculo de frete por CEP, descrição/entrega em acordeões, compartilhamento e produtos relacionados.
- Sacola lateral que abre ao adicionar, com quantidade, remoção, desfazer, subtotal e atalhos para finalizar/continuar/ver carrinho.
- Página de carrinho com cupom, CEP e resumo.
- Checkout em três etapas: contato, entrega e pagamento, com resumo fixo.
- Conta com login, cadastro, recuperação de senha e pedidos.
- Páginas institucionais: sobre, contato, trocas, entrega, perguntas frequentes, privacidade e termos.
- Página 404 útil, com busca e categorias.
- Estados vazios para busca, filtro e sacola.

### 2.2 Funcionalidades observadas

- Busca pelo cabeçalho levando ao catálogo filtrado.
- Filtros por árvore de categorias, faixa de preço e disponibilidade, refletidos na URL.
- Ordenação por relevância, menor preço, maior preço e mais recentes.
- Card com galeria interna de fotos, categoria, preço, preço no Pix e adição rápida.
- Produto com galeria ampliável, selos de confiança e relacionados.
- Sacola persistente durante a navegação.
- Cupom e estimativa de frete no carrinho.
- Cadastro com nome, e-mail, WhatsApp/telefone e senha.
- WhatsApp como canal de atendimento e pós-venda.

### 2.3 Lacunas que a LUMINÁ deve corrigir

Não foram encontrados, nas páginas percorridas:

- avaliações/feedbacks de clientes;
- favoritos;
- página de promoções;
- seletor de quantidade e variações na página do produto;
- autocomplete na busca;
- menu de categorias realmente aberto, apesar do indicador visual;
- aviso de estoque baixo ou “avise-me quando voltar”;
- newsletter/captura clara;
- painel administrativo público, o que é correto: painel não deve ficar exposto como link da loja.

Também não foi possível verificar checkout completo, pagamento, cálculo real de frete, interior da conta ou comportamento mobile da referência. Portanto, essas partes entram na LUMINÁ como especificação própria, não como cópia confirmada.

### 2.4 Regras comerciais da referência que NÃO devem ser assumidas

A referência exibe desconto no Pix, parcelamento, frete grátis condicional, envio amplo, rastreio e política de trocas. Nada disso deve ser publicado na LUMINÁ até a dona confirmar:

- percentual de desconto no Pix;
- parcelamento e juros;
- valor mínimo para frete/entrega grátis;
- cidades atendidas e taxas;
- prazo de separação e entrega;
- retirada local;
- formas de pagamento;
- trocas e devoluções;
- horário de atendimento;
- WhatsApp oficial da loja.

No protótipo, esses itens ficam em configuração editável e marcados como demonstrativos.

---

## 3. Instagram e identidade da LUMINÁ

Perfil analisado: [@llumina.beautyy](https://www.instagram.com/llumina.beautyy/)

### 3.1 O que o perfil comunica

- Conta comercial chamada **LUMINÁ Beauty & Accessories**.
- Posicionamento delicado e feminino: magia nos detalhes, maquiagem, beleza e acessórios.
- Pedidos atualmente direcionados ao Direct.
- Conteúdo recente mistura maquiagem, skincare/séruns e acessórios.
- As legendas usam tom carinhoso, emojis de brilho/coração e convite para chamar no Direct.
- Preços não aparecem de forma consistente nas legendas analisadas; a cliente precisa perguntar.
- Não há link de site nem telefone público no perfil analisado.

### 3.2 Oportunidade do site

O site resolve exatamente o gargalo do Direct:

- catálogo com foto, variação, estoque e preço visíveis;
- sacola para montar o pedido sem mandar várias mensagens;
- pedido registrado dentro do site;
- nome e WhatsApp da cliente enviados junto;
- dona recebe o pedido organizado e chama a cliente;
- avaliações verdadeiras aumentam confiança;
- link do site pode entrar na bio do Instagram;
- produtos esgotados, promoções e novidades ficam atualizados num lugar só.

### 3.3 Leitura visual da logo e das fotos enviadas

- Fundo rosa blush dominante, aproximadamente `#F7C7C7` nas fotos e `#FACBCB` na logo.
- Logo em dourado rosé metálico, serifada clássica, com “L” ornamental, batom, pó compacto e pérolas.
- Fotos de produto verticais, centralizadas, com muito respiro e fundo rosa uniforme.
- Clima: romântico, premium acessível, feminino, luminoso e delicado.
- Produtos identificáveis nas fotos:
  - iluminador em bastão Vivai Baby;
  - delineador líquido Febella Liquid Liner Cute Cat;
  - máscara para sobrancelhas Vivai, aparentemente em preto e marrom;
  - iluminador compacto glow, com marca a confirmar porque o texto da foto está espelhado/pouco legível.

### 3.4 Cuidados com as fotos

As fotos atuais funcionam bem em cards rosa e no hero se o fundo combinar. Para o efeito de produto flutuando e troca de tema, o ideal é produzir também versões recortadas em PNG/WebP transparente. Sem recorte, o retângulo rosa aparece sobre fundos diferentes.

Padrão recomendado para novas fotos:

- produto centralizado, ocupando 65% a 80% da altura;
- fundo `#F7C7C7` ou transparente;
- sombra suave e consistente;
- uma foto principal, uma de detalhe/textura, uma de uso/escala e, quando houver, foto dos tons;
- arquivo nomeado por produto/variação;
- não usar foto de fornecedor sem autorização.

---

## 4. Design system proposto

### 4.1 Direção visual

**Nome interno:** Blush Pearl.

Mistura de boutique de beleza com editorial de moda: rosa blush, pérola, dourado rosé, serifada elegante, arcos, linhas finas, brilhos discretos e movimento suave. Nada de rosa neon, roxo genérico, gradiente chamativo ou visual infantil.

### 4.2 Cores

| Token | Valor | Uso |
|---|---:|---|
| `--blush-50` | `#FFF8F7` | fundo geral claro |
| `--blush-100` | `#FDECEA` | superfícies suaves |
| `--blush-200` | `#FBDCD9` | cards e faixas |
| `--blush-300` | `#F7C7C7` | rosa da marca/fotos |
| `--blush-400` | `#EFA9AD` | destaques e estados |
| `--rose-500` | `#C96F7B` | CTA secundário, links, ícones |
| `--rose-gold` | `#B76E58` | linhas, selos, detalhes premium |
| `--gold-light` | `#E8C39E` | brilho, bordas, pérola dourada |
| `--pearl` | `#FFFDF9` | cards e texto sobre fundo escuro |
| `--ink` | `#3B2226` | texto principal |
| `--ink-soft` | `#6B4A50` | texto secundário |
| `--plum` | `#4A2530` | rodapé e seções profundas |
| `--success` | `#2F7D5B` | confirmação e estoque |
| `--warning` | `#9A6A12` | estoque baixo |
| `--danger` | `#B3261E` | erro e esgotado |

Contraste: dourado rosé é detalhe, não cor de texto pequeno sobre rosa. Texto corrido usa `--ink` ou `--ink-soft` sobre fundos claros.

Temas do hero por produto/categoria, sempre dentro da família da marca:

- **Glow:** `#F7C7C7` → `#FDECEA`, acento dourado rosé.
- **Olhar:** `#EFC3CB` → `#FFF1F2`, acento ameixa suave.
- **Pele:** `#F3D2C2` → `#FFF4EC`, acento terracota rosé.
- **Lábios:** `#F4B8C1` → `#FDE8EC`, acento rosa queimado.
- **Acessórios:** `#EAD9C8` → `#FFF8EF`, acento champanhe.

### 4.3 Tipografia

- **Display:** Cormorant Garamond, pesos 500/600/700, com itálico para palavras de destaque.
- **Interface e texto:** Manrope, pesos 400/500/600/700/800.
- **Rótulos:** Manrope 700/800, caixa alta, espaçamento entre letras.
- Preços em Manrope 800, nunca em fonte decorativa.
- Palavra gigante do hero em Cormorant Garamond maiúscula ou itálica, com máscara por letra.

### 4.4 Formas e superfícies

- Cards com raio de 20 a 28 px.
- Imagens editoriais em arco: topo totalmente arredondado.
- Botões em pílula.
- Bordas finas em dourado rosé com baixa opacidade.
- Sombras rosadas e difusas, sem sombra preta dura.
- Pérolas e brilhos em SVG/CSS, pequenos e com parallax.
- Grão visual quase imperceptível apenas em seções editoriais.
- Ícones lineares consistentes; não usar emoji como ícone de interface.

### 4.5 Movimento

- Duração base: 250 a 450 ms para interface; 700 a 1.100 ms para hero.
- Easing principal: `cubic-bezier(.22, 1, .36, 1)`.
- Entradas com máscara, deslocamento curto e fade.
- Parallax leve por camadas, desligado em telas de toque e com `prefers-reduced-motion`.
- Autoplay do hero apenas até a primeira interação; pausar em hover, foco, aba oculta e quando fora da tela.
- Não sequestrar a rolagem da página inteira. Wheel não troca produto na loja; troca por setas, miniaturas, arrastar/swipe e teclado quando o hero está focado.
- Toda animação precisa ter estado final legível mesmo se JavaScript falhar.


---

## 5. Como adaptar as duas referências de movimento

### 5.1 Referência dos tênis → hero “Favorito em destaque”

O que aproveitar:

- palco em tela cheia na primeira dobra;
- palavra gigante atrás do produto;
- produto central flutuando, com sombra que respira;
- troca completa de tema por produto;
- nome, categoria e benefícios ao lado;
- trilho de miniaturas com pílula deslizante;
- setas anterior/próxima;
- descrição, preço e CTA;
- barra de progresso para benefício, como entrega grátis ou brinde, somente se a regra existir;
- favorito;
- produto voando em curva até o ícone da sacola;
- contador da sacola com pequeno salto;
- parallax do mouse e flutuação ociosa;
- intro com letras subindo por máscara;
- swipe, teclado e autoplay interrompível;
- movimento reduzido respeitado.

Adaptações para a LUMINÁ:

- Tênis vira produto de beleza recortado.
- Palavra gigante vira `GLOW`, `OLHAR`, `PELE`, `LÁBIOS` ou nome curto do destaque.
- Hexágonos viram pérolas, arcos ou selos circulares.
- “Pontos de membro” não deve ser inventado. No lugar, usar saudação da cliente logada ou selo real, como “Novidade”/“Favorito”.
- “Guia de tamanhos” vira “Ver detalhes” ou “Como usar”.
- Preço e benefício precisam vir do cadastro real do produto.
- No celular, hero vira composição vertical com produto, nome, preço, CTA e miniaturas sem esconder a rolagem.

### 5.2 Referência da latinha → seção “Monte sua nécessaire”

O que aproveitar:

- objeto central inferior de onde os itens saem;
- explosão controlada de itens flutuantes;
- troca com retorno dos itens, fechamento, giro e nova explosão;
- onda circular de cor a partir do objeto;
- seletor lateral/inferior;
- título grande inclinado;
- selo circular girando;
- quantidade e adicionar com preço;
- itens voando para a sacola;
- parallax em profundidades diferentes;
- interação ao clicar no objeto.

Adaptações para a LUMINÁ:

- Latinha vira nécessaire/bolsa de maquiagem aberta.
- Balas e splash viram produtos, pérolas, brilhos, pétalas e fitas de luz.
- Sabores viram categorias: Pele, Olhos, Lábios e Acessórios.
- Título inclinado usa serifada itálica elegante, não fonte esportiva pesada.
- Selo vira pérola/disco dourado com `NOVO`, `FAVORITO` ou `GLOW`.
- Cada item flutuante é clicável e abre o produto ou adiciona à sacola.
- No desktop, seção com altura próxima de uma tela; no celular, altura natural e seletor horizontal, sem prender a rolagem.

### 5.3 Animações de rolagem para o restante

- Títulos revelados por máscara de linhas.
- Cards entrando em cascata curta ao aparecer.
- Categorias em trilho horizontal com arrastar e setas.
- Imagem editorial com parallax interno leve.
- Marquee discreto com categorias/benefícios reais.
- Feedbacks em carrossel arrastável.
- Cabeçalho que ganha fundo sólido e sombra ao rolar.
- Barra de compra fixa no produto mobile.
- Sacola deslizando da direita; no mobile, ocupando quase toda a largura.
- Skeletons enquanto catálogo carrega.

---

## 6. Mapa completo da loja

### 6.1 Área pública

- `/` — Home.
- `/catalogo` — Todos os produtos, busca, filtros e ordenação.
- `/categoria/:slug` — Categoria/subcategoria.
- `/produto/:slug` — Página do produto.
- `/promocoes` — Ofertas reais, se existirem.
- `/feedbacks` — Avaliações de clientes.
- `/sobre` — História da LUMINÁ e da dona.
- `/contato` — WhatsApp, Instagram, horário e cidade/área atendida.
- `/ajuda/entrega` — Entrega/retirada.
- `/ajuda/trocas` — Trocas e devoluções.
- `/ajuda/perguntas-frequentes` — FAQ.
- `/privacidade` — Privacidade e LGPD.
- `/termos` — Termos de compra/uso.
- Página 404 com busca e categorias.

### 6.2 Cliente

- `/entrar` — Nome + WhatsApp + código de verificação.
- `/minha-conta` — Resumo.
- `/minha-conta/pedidos` — Pedidos e status.
- `/minha-conta/pedidos/:codigo` — Detalhe do pedido.
- `/minha-conta/favoritos` — Favoritos.
- `/minha-conta/avaliacoes` — Avaliações feitas e pendentes.
- `/minha-conta/dados` — Nome, WhatsApp, endereços, consentimentos, exportar/excluir dados.

### 6.3 Compra

- Sacola lateral global.
- `/sacola` — Revisão completa, cupom e observação.
- `/finalizar` — Identificação, entrega/retirada, pagamento pretendido e revisão.
- `/pedido/:codigo/confirmacao` — Pedido recebido e próximos passos.

### 6.4 Dona/administração

Preferência: painel separado e instalável, por exemplo `painel.dominio-da-loja.com.br`, sem link público na loja. No protótipo pode ser uma área `/admin` demonstrativa, claramente marcada.

- Dashboard.
- Pedidos.
- Produtos e variações.
- Categorias e marcas.
- Estoque.
- Cupons e promoções.
- Banners/destaques do hero.
- Avaliações para moderação.
- Clientes.
- Configurações da loja.
- Relatórios simples.

---

## 7. Home especificada

1. **Barra de anúncio:** mensagem configurável e verdadeira, por exemplo novidade, entrega local ou benefício confirmado.
2. **Cabeçalho:** logo, Início, Catálogo, Categorias, Feedbacks, Sobre; busca, favoritos, conta e sacola.
3. **Hero de destaque:** carrossel animado adaptado da referência dos tênis.
4. **Categorias:** trilho com Maquiagem, Skincare, Olhos, Lábios, Sobrancelhas e Acessórios, ajustável conforme catálogo real.
5. **Benefícios:** compra pelo site, atendimento no WhatsApp, produtos selecionados e entrega/retirada conforme confirmação.
6. **Novidades:** grade de produtos com adição rápida.
7. **Monte sua nécessaire:** seção interativa adaptada da latinha.
8. **Mais vendidos/favoritos:** grade ou editorial com produto grande e lista.
9. **Feedbacks:** nota média, quantidade, avaliações verificadas e link para todas.
10. **Instagram:** chamada para `@llumina.beautyy`, sem prometer feed automático no protótipo.
11. **Sobre:** foto da dona/loja, história curta e valores.
12. **FAQ resumido:** entrega, pagamento, troca e como funciona o pedido.
13. **Clube LUMINÁ:** convite opcional para receber novidades no WhatsApp, com consentimento explícito.
14. **Rodapé:** navegação, ajuda, contato, redes, formas de pagamento reais e dados da loja.

No mobile, avaliar barra inferior fixa com Início, Catálogo, Busca, Sacola e Conta, sem cobrir CTAs.

---

## 8. Catálogo, busca e produto

### 8.1 Catálogo

- Busca com autocomplete por produto, marca e categoria.
- Filtros: categoria, marca, faixa de preço, disponibilidade, promoção e nota mínima.
- Ordenação: relevância, mais vendidos, novidades, menor preço, maior preço e melhor avaliação.
- Chips de filtros ativos e limpar tudo.
- Filtros refletidos na URL para compartilhar.
- Contador de resultados.
- Grade responsiva: 2 colunas no celular, 3 no tablet, 4 no desktop.
- Skeleton, estado vazio e erro com tentar novamente.
- Paginação ou “carregar mais”, sem rolagem infinita obrigatória.

### 8.2 Card de produto

- Foto principal e segunda foto no hover/toque quando existir.
- Selo: Novo, Favorito, Promoção ou Últimas unidades, somente com regra real.
- Marca, nome, categoria e variação resumida.
- Estrelas e quantidade de avaliações, se houver.
- Preço atual, preço anterior quando houver promoção real e preço no Pix se configurado.
- Botão de adicionar rápido; se houver variação obrigatória, abre seletor rápido.
- Favorito.
- Esgotado com estado claro e “avise-me”.

### 8.3 Página do produto

- Breadcrumb.
- Galeria com miniaturas, zoom/lightbox e fotos de tons/textura/uso.
- Marca, nome, categoria, nota e link para avaliações.
- Preço, Pix, parcelamento e promoção conforme configuração real.
- Variações de tom/cor/tamanho com estoque por variação.
- Quantidade limitada ao estoque.
- Adicionar à sacola e comprar agora.
- Favorito e compartilhar.
- Entrega/retirada: CEP ou bairro/cidade, conforme modelo confirmado.
- Benefícios e selos verdadeiros.
- Descrição, como usar, composição/ingredientes e cuidados/avisos.
- Avaliações daquele produto.
- Perguntas frequentes do produto, se houver.
- Relacionados e vistos recentemente.
- Barra fixa de compra no mobile.

---

## 9. Sacola e pedido dentro do site

### 9.1 Sacola

- Abre em gaveta ao adicionar.
- Foto, nome, variação, preço, quantidade e remoção.
- Desfazer remoção.
- Subtotal, desconto, Pix estimado e entrega a calcular.
- Barra de progresso para benefício somente se houver regra real.
- Cupom.
- Observação do pedido.
- Continuar comprando e finalizar.
- Persistência para visitante e sincronização após login.

### 9.2 Finalização como solicitação de pedido

Modelo pedido por Cauan: a cliente monta a sacola e envia o pedido dentro do site; a dona recebe organizado e entra em contato pelo WhatsApp informado.

Etapas:

1. **Identificação:** nome e WhatsApp com código de verificação; visitante pode começar, mas confirma o número antes de enviar.
2. **Recebimento:** entrega ou retirada; endereço, bairro, cidade, referência e melhor horário, conforme área atendida.
3. **Pagamento pretendido:** Pix, cartão, dinheiro ou outro meio realmente aceito. Nesta fase, é preferência, não cobrança automática.
4. **Revisão:** itens, quantidades, subtotal, entrega estimada, desconto e total estimado.
5. **Consentimento:** autorização para a loja chamar no WhatsApp sobre aquele pedido.
6. **Envio:** gera código do pedido e salva no painel.
7. **Confirmação:** tela com código, resumo, status “aguardando contato da loja” e botão opcional para falar com a loja.

Regras importantes:

- Total é estimado até a dona confirmar estoque, entrega e pagamento.
- Estoque só deve ser baixado/reservado conforme regra definida; recomendação: reservar ao confirmar, não ao apenas solicitar, para reduzir pedido falso travando produto.
- Pedido duplicado por clique repetido deve ser bloqueado com chave de idempotência.
- Cliente acompanha status na conta.
- Dona recebe alerta no painel e, numa fase posterior, notificação oficial por e-mail/WhatsApp.
- Botão no painel abre conversa com a cliente com mensagem pré-preenchida contendo código e resumo. O envio continua manual pela dona, sem automação não oficial que possa banir o número.

### 9.3 Status do pedido

`Novo` → `Aguardando contato` → `Confirmado` → `Separando` → `Pronto para retirada` ou `Saiu para entrega` → `Entregue`.

Também: `Cancelado`, com motivo interno e comunicação à cliente.

### 9.4 Pagamento futuro

Fase 2 pode incluir link de pagamento, Pix com QR/copia e cola ou cartão por intermediador. Isso exige conta da loja, taxas, conciliação, reembolso e regras de confirmação. Não simular pagamento real no protótipo.


---

## 10. Conta simples e avaliações verdadeiras

### 10.1 Conta com nome e número, sem abrir brecha

Pedir só nome e WhatsApp é ótimo para conversão, mas nome + número sozinhos não provam identidade. Qualquer pessoa poderia digitar o número de outra, ver pedidos ou publicar avaliação em nome dela.

Solução mantendo a simplicidade:

1. Cliente informa **nome** e **WhatsApp**.
2. Recebe um **código de 6 dígitos** no WhatsApp/SMS.
3. Digita o código e entra, sem senha.
4. Sessão fica salva no aparelho, com opção de sair.
5. Troca de número exige novo código.
6. No protótipo, código demonstrativo pode ser `123456`, visivelmente marcado como simulação.

Isso continua sendo “apenas nome e número” para a cliente, mas com prova de posse do número.

Alternativa de menor custo: nome + WhatsApp + senha/PIN criada pela cliente, com recuperação por código. É menos elegante e gera esquecimento de senha. A recomendação principal é código de verificação.

### 10.2 Área da cliente

- Pedidos e status.
- Repetir pedido.
- Favoritos.
- Endereços salvos.
- Avaliações pendentes e publicadas.
- Nome e WhatsApp.
- Consentimento para novidades separado do consentimento do pedido.
- Solicitar exclusão/exportação dos dados.

### 10.3 Avaliações

Para chamar de avaliação verdadeira:

- somente cliente verificada pelo código;
- selo **Compra verificada** apenas quando houver pedido entregue contendo o produto;
- uma avaliação por item de pedido;
- nota de 1 a 5, título opcional, texto e foto opcional;
- edição dentro de prazo definido;
- moderação antes de publicar, para spam, ofensa e dados pessoais;
- resposta pública da loja;
- denúncia e registro de moderação;
- média e distribuição calculadas só de avaliações aprovadas;
- feedback geral da loja separado de avaliação de produto.

Se a cliente ainda não comprou pelo site, ela pode deixar depoimento como **cliente cadastrada**, sem selo de compra verificada. Nunca publicar avaliação fictícia como se fosse real. No protótipo, depoimentos de exemplo devem estar marcados como demonstrativos nos dados e, idealmente, com selo visual “exemplo do protótipo”.

---

## 11. Painel da dona

### 11.1 Dashboard

- Pedidos novos e aguardando contato.
- Pedidos do dia/semana e valor estimado/confirmado.
- Produtos com estoque baixo/esgotados.
- Avaliações aguardando moderação.
- Mais vendidos e produtos mais favoritados.
- Atalhos para novo produto e pedidos pendentes.

### 11.2 Pedidos

- Lista com busca e filtro por status/data.
- Detalhe com cliente, WhatsApp, itens, variação, observação, entrega e pagamento pretendido.
- Botão “Chamar no WhatsApp” com mensagem pronta.
- Alterar status e registrar histórico.
- Confirmar estoque, taxa e total final.
- Cancelar com motivo.
- Imprimir/compartilhar resumo.
- Avisar cliente quando status mudar, inicialmente por ação manual da dona.

### 11.3 Catálogo

- Criar/editar produto, marca, categoria, descrição, como usar e composição.
- Fotos com ordem e foto principal.
- Variações, SKU, preço, preço promocional, custo opcional e estoque.
- Destaque no hero, novidade, mais vendido manual e visibilidade.
- Duplicar produto.
- Arquivar sem apagar histórico de pedidos.
- Alertas de estoque mínimo.

### 11.4 Conteúdo e configurações

- Banners e produtos do hero.
- Categorias e ordem.
- Cupons, validade, mínimo e limite de uso.
- Avaliações: aprovar, recusar, responder e destacar.
- WhatsApp, Instagram, cidade, horários e área atendida.
- Entrega/retirada, taxas e benefício por valor mínimo.
- Pix, desconto, parcelamento e meios aceitos.
- Textos institucionais.

### 11.5 Segurança do painel

- Login separado da dona, com verificação forte.
- Papéis: dona/administradora e ajudante, se necessário.
- Ajudante não altera preço, configuração financeira nem exclui produto sem permissão.
- Registro de alterações importantes.
- Nenhuma chave secreta no front-end.

---

## 12. Arquitetura recomendada para o Antigravity

### 12.1 Stack sugerida

- **Front-end:** React + TypeScript + Vite, ou Next.js se SEO/SSR for prioridade desde o início.
- **Estilo:** Tailwind CSS com tokens da LUMINÁ e componentes próprios.
- **Animação:** CSS/Web Animations para microinterações e GSAP apenas onde houver timeline complexa do hero/nécessaire; respeitar movimento reduzido.
- **Banco/Auth/Storage:** Supabase, na conta da cliente/dona, com Cauan como colaborador revogável, seguindo o modelo de propriedade já usado nos projetos dele.
- **Painel:** mesmo código com rotas protegidas ou build separado em subdomínio instalável.
- **Hospedagem:** Vercel ou equivalente, com domínio da loja.
- **Notificações:** primeiro painel + ação manual no WhatsApp; depois provedor oficial de WhatsApp/e-mail, avaliando custo e regras.

### 12.2 Tabelas principais

- `profiles`: nome, WhatsApp verificado, papel, consentimentos.
- `categories`, `brands`.
- `products`, `product_images`, `product_variants`.
- `inventory_movements`.
- `favorites`.
- `carts`, `cart_items` ou sacola local sincronizada.
- `orders`, `order_items` com snapshot de nome/variação/preço.
- `order_status_history`.
- `addresses`.
- `coupons`, `coupon_redemptions`.
- `reviews`, `review_images`, `review_moderation`.
- `banners`, `store_settings`.
- `notifications`, `audit_log`.

### 12.3 Regras de segurança e LGPD

- Row Level Security em todas as tabelas expostas.
- Cliente só lê/edita os próprios pedidos, favoritos, endereços e avaliações.
- Catálogo público somente leitura para produtos ativos.
- Escrita de catálogo/preço/estoque apenas para papéis administrativos.
- Preço e total recalculados no servidor; nunca confiar no total enviado pelo navegador.
- Validação de estoque e cupom no servidor.
- Upload de fotos com tipo/tamanho limitados e nomes seguros.
- Consentimento de contato do pedido separado de marketing.
- Coletar só dados necessários; não pedir CPF se o modelo for solicitação de pedido local.
- Política de privacidade, retenção, exclusão e canal de contato.
- Logs sem expor WhatsApp completo desnecessariamente.
- Backup e exportação de produtos/pedidos.

### 12.4 SEO e compartilhamento

- Título/descrição por produto e categoria.
- Open Graph com foto do produto.
- URLs legíveis.
- Sitemap e dados estruturados de produto somente com preço/estoque reais.
- Link do site na bio do Instagram e nos destaques.

### 12.5 Acessibilidade e qualidade

- Navegação completa por teclado.
- Foco visível.
- Textos alternativos reais.
- Contraste AA para texto e controles.
- Alvos de toque mínimos de 44 px.
- Formulários com rótulo, erro junto ao campo e máscara de telefone.
- `prefers-reduced-motion`.
- Testes em celular pequeno, tablet e desktop.
- Imagens otimizadas em WebP/AVIF, com lazy loading fora do hero.
- Estados de carregamento, vazio, erro, esgotado e sem conexão.

---

## 13. Fases de construção

### Fase A — Protótipo no Google AI Studio

- Visual completo e navegável.
- Dados demonstrativos editáveis num único arquivo/objeto.
- Hero animado, nécessaire interativa, catálogo, produto, sacola, checkout simulado, conta simulada, feedbacks e admin demonstrativo.
- Sem pagamento real, sem envio real de código e sem dados pessoais reais.

### Fase B — MVP real no Antigravity

- Catálogo real, sacola, solicitação de pedido, painel da dona, status e chamada manual no WhatsApp.
- Conta por nome + WhatsApp verificado.
- Avaliações moderadas, com compra verificada quando houver pedido entregue.
- Configurações comerciais reais.
- Privacidade, termos, entrega e trocas revisados pela dona.

### Fase C — Crescimento

- Pagamento online Pix/cartão.
- Notificações automáticas oficiais.
- Cupons avançados e clube de vantagens.
- Recuperação de sacola com consentimento.
- Relatórios de conversão.
- Feed do Instagram, se houver integração estável e autorizada.

---

## 14. Informações que precisam ser confirmadas com a dona

Pedir tudo de uma vez:

1. Nome da dona e cidade/bairros atendidos.
2. WhatsApp oficial da loja e horário de atendimento.
3. Lista de produtos com marca, nome, variação, preço, estoque e fotos.
4. Produtos que ela quer destacar no hero.
5. Entrega, retirada, taxas, prazo e valor mínimo, se houver.
6. Formas de pagamento, desconto no Pix e parcelamento, se houver.
7. Política de troca/devolução.
8. Logo em arquivo transparente, se existir.
9. Foto dela/loja e texto curto de apresentação.
10. Feedbacks reais que ela já tenha, com autorização das clientes para publicar nome/foto.
11. Domínio desejado e quem ficará dono das contas de hospedagem/banco.
12. Se ela quer só solicitação de pedido ou pagamento online desde o início.

Até confirmar, usar `[CONFIRMAR]` na especificação e dados demonstrativos claramente identificados no protótipo.

---

## 15. Critérios de aceite do protótipo

- Abre no celular sem rolagem horizontal.
- Hero troca de produto com miniaturas, setas e swipe; preço e CTA acompanham.
- Adicionar à sacola anima até o ícone e atualiza contador/subtotal.
- Nécessaire troca de categoria com retorno, onda de cor e nova entrada dos produtos.
- Catálogo busca, filtra, ordena e mostra estado vazio.
- Produto permite variação, quantidade, favorito, galeria e avaliações.
- Sacola permite alterar quantidade, remover/desfazer e aplicar cupom demonstrativo.
- Checkout coleta nome, WhatsApp, recebimento e pagamento pretendido; gera código e tela de confirmação.
- Conta simulada aceita nome + número + código demonstrativo.
- Cliente vê pedidos, favoritos e avaliações.
- Feedback pode ser enviado para moderação no protótipo.
- Admin demonstrativo mostra pedidos, produtos, estoque, avaliações e configurações.
- Nenhum preço, depoimento, benefício ou regra demonstrativa é apresentado como fato real fora do protótipo.
- Movimento reduzido desliga explosões, parallax e autoplay.
- Todos os botões principais funcionam; nada de botão decorativo sem destino.
