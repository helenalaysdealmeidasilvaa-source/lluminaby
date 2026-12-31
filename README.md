# LUMINÁ Beauty & Accessories — Antigravity Starter Kit

Kit completo pronto para abrir direto no **Google Antigravity** e construir a vitrine + painel admin da **LUMINÁ Beauty & Accessories** (`@llumina.beautyy`).

## Estrutura do Kit

```text
lumina-antigravity-kit/
├── public/
│   └── produtos/
│       ├── recortados/          # 13 PNGs sem fundo (para o Hero 2.5D e Nécessaire GSAP)
│       └── originais/           # 13 JPGs em alta resolução (para cards e galerias)
├── src/
│   ├── types/lumina.ts          # Interfaces TypeScript espelhando o Supabase
│   └── data/demo-data.ts        # Catálogo inicial real dos 13 produtos + temas Blush Pearl
├── supabase/
│   ├── 01_schema_e_rls.sql      # Schema PostgreSQL completo + RLS + RPC segura + Storage
│   └── 02_seed_13_produtos.sql  # Seed inicial das categorias, marcas e 13 produtos reais
├── docs/
│   ├── 01-especificacao-lumina.md
│   ├── 02-referencia-hero-aero-drift.html
│   └── 03-referencia-necessaire-cluley.md
└── prompts-antigravity/
    ├── 00-ORDEM-DE-EXECUCAO.md
    ├── 01-setup-app-e-design-system.md
    ├── 02-animacoes-hero-25d-e-necessaire-gsap.md
    ├── 03-vitrine-catalogo-produto-checkout-conta.md
    ├── 04-painel-admin-completo.md
    └── 05-supabase-auth-storage-e-deploy.md
```

## Próximo passo
Abra `prompts-antigravity/00-ORDEM-DE-EXECUCAO.md` e siga a sequência de 1 a 5 dentro do Antigravity.
