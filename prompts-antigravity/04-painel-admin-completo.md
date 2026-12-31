# ETAPA 4 — Painel Administrativo Completo da Dona (`app/admin/`)

Construa o painel completo da lojista dentro de `app/admin/`, usando `LuminaStoreContext` para que **100% das alterações feitas pela dona reflitam imediatamente na vitrine** (e fiquem salvas em `localStorage` até a Etapa 5 conectar o Supabase).

Visual do admin: limpo, elegante na paleta Blush Pearl suave (fundo `#FFF8F7`, cards brancos `#FFFDF9`, bordas sutis `#FBDCD9`, texto `#3B2226`, badges semânticos de status), super fácil de usar no celular da dona.

### Telas obrigatórias dentro de `app/admin/`:

1. **Dashboard (`app/admin/page.tsx`):**
   - Cards de KPIs em tempo real: **Pedidos Novos / Aguardando contato**, **Valor Estimado dos Pedidos**, **Produtos com Estoque Baixo ou Esgotados**, **Avaliações Aguardando Moderação**.
   - Lista rápida dos últimos pedidos com botão direto de abrir detalhe.
   - Atalhos rápidos: "+ Novo Produto", "Ver Pedidos Pendentes" e "Moderar Avaliações".

2. **Gestão de Pedidos (`app/admin/pedidos/page.tsx`):**
   - Busca por código (`LUM-XXXX`), nome ou WhatsApp da cliente + filtro por status (`Todos`, `Novo`, `Aguardando contato`, `Confirmado`, `Separando`, `Pronto para retirada`, `Saiu para entrega`, `Entregue`, `Cancelado`).
   - Drawer/Modal de Detalhe do Pedido mostrando:
     - Dados da cliente (Nome + WhatsApp) e consentimento;
     - Tipo de recebimento (Endereço completo ou Retirada) + observações + pagamento pretendido;
     - Lista completa dos itens, variações, quantidades, subtotal, desconto e total estimado;
     - Seletor de **Alterar Status** (ao salvar, atualiza instantaneamente a tela **Meus Pedidos** da cliente e, ao marcar como `entregue`, libera o selo **Compra Verificada** para avaliação!);
     - Botão destaque **"Chamar no WhatsApp"**: gera a mensagem profissional pré-preenchida com saudação, código do pedido, resumo dos itens e total estimado. Exibe prévia editável num modal com botão **"Copiar mensagem"** e botão **"Abrir no WhatsApp (`wa.me`)"** (se `storeSettings.whatsapp` ainda estiver `[CONFIRMAR]`, explica gentilmente mas permite abrir direto pro número da cliente `wa.me/55...`!).

3. **Gestão Completa de Produtos (`app/admin/produtos/page.tsx`):**
   - Lista/tabela responsiva com foto, nome, marca, categoria, preço, estoque (com edição rápida inline de preço e estoque +/-), badges de destaque (`Hero`, `Nécessaire`) e toggle Ativo/Inativo.
   - Modal/Formulário completo de **Criar / Editar Produto**:
     - Nome, slug automático, marca, categoria, descrição curta, descrição completa, como usar;
     - Preço, preço promocional opcional, estoque, alerta de estoque mínimo;
     - Imagem recortada e imagem original (aceita URL ou upload de arquivo local convertido em preview/DataURL no modo demo, pronto para trocar pelo upload do Supabase Storage na Etapa 5);
     - Gerenciador de **Variações** (adicionar/remover tons com nome, cor hex e estoque individual);
     - Controles da vitrine: Selo (`Nenhum`, `Novo`, `Favorito`, `Promoção`), toggle **Exibir no Hero 2.5D** + palavra gigante (`heroKeyword`) + ordem, e seletor **Grupo da Nécessaire** (`Skincare`, `Pele Glow`, `Olhos`, `Lábios`);
     - Botões Duplicar e Arquivar/Excluir.

4. **Moderação de Avaliações (`app/admin/avaliacoes/page.tsx`):**
   - Abas: `Pendentes`, `Aprovadas`, `Recusadas`.
   - Botões **Aprovar**, **Recusar**, **Responder como LUMINÁ** (exibido publicamente abaixo do comentário na vitrine) e indicação clara de quais são `Exemplo do protótipo`.

5. **Configurações da Loja e Cupons (`app/admin/configuracoes/page.tsx`):**
   - Formulário editando `storeSettings`: Nome, Instagram, WhatsApp oficial da loja, Cidade/Bairros atendidos, Horário de atendimento, Frase da barra superior, Toggles Entrega/Retirada, Taxa padrão, Valor mínimo para entrega grátis, Desconto Pix (%) e textos institucionais (Sobre, Entrega, Trocas).
   - Seção **Cupons de Desconto**: criar, ativar/desativar e excluir cupons (já vindo com `LUMINA10`).
   - Botão discreto "Restaurar dados de demonstração" para facilitar testes.

Teste criando um pedido na vitrine, abrindo no `/admin/pedidos`, mudando o status, alterando o preço de um produto no `/admin/produtos` e verificando a atualização instantânea na Home e em `/minha-conta`. Rode `npm run build` sem erros.
