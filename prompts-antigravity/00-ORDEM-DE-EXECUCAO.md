# Ordem de Execução no Google Antigravity — LUMINÁ Beauty & Accessories

## Como começar (leva 2 minutos)

1. Extraia este ZIP na pasta do seu novo projeto (ex: `lumina-store/`).
2. Coloque a **logo da LUMINÁ** em `public/logo-lumina.png` (se tiver com fundo transparente, melhor ainda).
3. Abra essa pasta no **Google Antigravity**.
4. Rode os prompts na ordem exata abaixo — um de cada vez, conferindo no navegador entre uma etapa e outra:

| Etapa | Arquivo do Prompt | O que entrega pronto |
|---|---|---|
| **1** | `prompts-antigravity/01-setup-app-e-design-system.md` | Projeto Next.js App Router (`app/(vitrine)` + `app/admin`), Tailwind, Design System **Blush Pearl**, fontes, Estado Global, Cabeçalho fixo, Sacola Drawer e Rodapé. |
| **2** | `prompts-antigravity/02-animacoes-hero-25d-e-necessaire-gsap.md` | **Hero 2.5D** (base Aero Drift) + **Seção "Monte sua Nécessaire"** (base Cluley + GSAP 3.12) usando as 13 fotos recortadas em `public/produtos/recortados/`. |
| **3** | `prompts-antigravity/03-vitrine-catalogo-produto-checkout-conta.md` | Home completa + Catálogo + Produto + Sacola + Finalizar Pedido (sem webhook) + Conta (Nome + WhatsApp + código) + Avaliações + Institucionais + 404. |
| **4** | `prompts-antigravity/04-painel-admin-completo.md` | Painel `/admin` completo (Dashboard, Pedidos + botão "Chamar no WhatsApp" com mensagem pronta, CRUD de Produtos/Preços/Estoque, Avaliações, Cupons e Configurações). |
| **5** | `prompts-antigravity/05-supabase-auth-storage-e-deploy.md` | Conexão real com **Supabase** (rodando `supabase/01_schema_e_rls.sql` + `supabase/02_seed_13_produtos.sql`), Auth real, Storage e Deploy na **Vercel**. |

> **Dica de ouro:** Assim que terminar a **Etapa 4**, já dá pra fazer deploy na Vercel em modo demo e mandar o link no WhatsApp da sua amiga pra ela testar no celular e aprovar o visual. Só depois que ela aprovar e te passar os preços/regras `[CONFIRMAR]`, você roda a **Etapa 5** pro Supabase real.
