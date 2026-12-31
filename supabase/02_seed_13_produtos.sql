-- ============================================================================
-- LUMINÁ Beauty & Accessories — Seed Inicial dos 13 Produtos Reais
-- Preços iniciais são demonstrativos — editar no painel /admin antes de lançar
-- ============================================================================

-- Configurações iniciais da loja
insert into public.store_settings (id) values (1) on conflict (id) do nothing;

-- Categorias
insert into public.categories (name, slug, description, sort_order) values
  ('Pele', 'pele', 'Iluminadores, primers e pós para pele luminosa e natural.', 1),
  ('Skincare', 'skincare', 'Séruns e cuidados diários para hidratação e viço.', 2),
  ('Olhos', 'olhos', 'Delineadores e kits para destacar o olhar.', 3),
  ('Lábios', 'labios', 'Glosses, lip oils e kits labiais de alto brilho.', 4),
  ('Sobrancelhas', 'sobrancelhas', 'Máscaras e acabamento natural para sobrancelhas.', 5),
  ('Maquiagem', 'maquiagem', 'Curadoria completa de maquiagem LUMINÁ.', 6),
  ('Acessórios', 'acessorios', 'Acessórios delicados para completar seu ritual.', 7)
on conflict (slug) do nothing;

-- Marcas
insert into public.brands (name, slug) values
  ('Alleva Skin', 'alleva-skin'),
  ('Bobbi Rara', 'bobbi-rara'),
  ('Vivai', 'vivai'),
  ('Febella Makeup', 'febella-makeup'),
  ('Ruby Rose', 'ruby-rose'),
  ('By Franciny Ehlke', 'by-franciny-ehlke'),
  ('Bluemoon Cosméticos', 'bluemoon-cosmeticos'),
  ('[CONFIRMAR]', 'confirmar')
on conflict (slug) do nothing;

-- Cupom demonstrativo
insert into public.coupons (code, discount_percent, min_order_value, is_active)
values ('LUMINA10', 10.00, 50.00, true)
on conflict (code) do nothing;

-- 13 Produtos Reais (5 destaques no Hero + 4 grupos na Nécessaire)
insert into public.products (
  slug, name, short_description, description, how_to_use,
  category_id, brand_id, price, compare_at_price, stock, badge,
  image_cutout_url, image_original_url,
  is_featured_hero, hero_order, hero_keyword, hero_theme, necessaire_group, is_bestseller, is_new
) values
(
  'iluminador-bastao-vivai-baby',
  'Iluminador em Bastão Vivai Baby',
  'Brilho champanhe acetinado em bastão prático para aplicar direto na pele.',
  'Iluminador cremoso em bastão Vivai Baby com acabamento luminoso e textura macia que esfuma facilmente sem marcar a pele.',
  'Aplique nos pontos altos do rosto (têmporas, arco do cupido e ponta do nariz) e dê leves batidinhas com os dedos ou esponja.',
  (select id from public.categories where slug = 'pele'),
  (select id from public.brands where slug = 'vivai'),
  24.90, null, 12, 'Favorito',
  '/produtos/recortados/05-iluminador-bastao-vivai-baby.png',
  '/produtos/originais/05-iluminador-bastao-vivai-baby.jpg',
  true, 1, 'GLOW',
  '{"bgA":"#F7C7C7","bgB":"#FDECEA","bgDeep":"#DF9A9E","glow":"#FFF5F3","accent":"#B76E58","ink":"#3B2226"}'::jsonb,
  'Pele Glow', true, false
),
(
  'delineador-liquido-cute-cat-febella',
  'Delineador Líquido Liquid Liner Cute Cat',
  'Ponta ultrafina precisa e embalagem fofa de gatinho para um traço impecável.',
  'Caneta delineadora líquida Febella Makeup Cute Cat com alta pigmentação preta e ponta firme para traços finos ou gatinho marcado.',
  'Deslize rente à raiz dos cílios do canto interno ao externo. Para o efeito gatinho, puxe um traço fino em direção ao final da sobrancelha.',
  (select id from public.categories where slug = 'olhos'),
  (select id from public.brands where slug = 'febella-makeup'),
  22.90, null, 10, 'Novo',
  '/produtos/recortados/06-delineador-cute-cat-febella.png',
  '/produtos/originais/06-delineador-cute-cat-febella.jpg',
  true, 2, 'OLHAR',
  '{"bgA":"#EFC3CB","bgB":"#FFF1F2","bgDeep":"#CF95A2","glow":"#FFF6F7","accent":"#4A2530","ink":"#3B2226"}'::jsonb,
  'Olhos', false, true
),
(
  'liphoney-by-franciny-ehlke',
  'LipHoney Gloss Labial',
  'Brilho intenso com toque de mel, embalagem colecionável e efeito espelhado.',
  'Gloss labial LipHoney By Franciny Ehlke que entrega brilho espelhado confortável, hidratação e acabamento radiante para qualquer produção.',
  'Aplique diretamente nos lábios limpos ou por cima do seu lápis labial favorito para efeito volumoso.',
  (select id from public.categories where slug = 'labios'),
  (select id from public.brands where slug = 'by-franciny-ehlke'),
  59.90, null, 8, 'Favorito',
  '/produtos/recortados/11-liphoney-franciny-ehlke.png',
  '/produtos/originais/11-liphoney-franciny-ehlke.jpg',
  true, 3, 'LÁBIOS',
  '{"bgA":"#F4D3B8","bgB":"#FFF6EA","bgDeep":"#D8A77E","glow":"#FFFBF2","accent":"#B76E58","ink":"#3B2226"}'::jsonb,
  'Lábios', true, false
),
(
  'primer-facial-glass-smooth-blur-ruby-rose',
  'Primer Facial Glass Smooth Blur 25g',
  'Efeito blur aveludado com vitamina E, manteiga de vanila e cera de carnaúba.',
  'Primer facial Ruby Rose linha Glass Smooth Blur 25g que suaviza poros e linhas finas, deixando a pele pronta para uma maquiagem duradoura.',
  'Espalhe uma pequena quantidade no rosto limpo e hidratado antes da base, focando na zona T e áreas com poros visíveis.',
  (select id from public.categories where slug = 'pele'),
  (select id from public.brands where slug = 'ruby-rose'),
  39.90, null, 9, 'Novo',
  '/produtos/recortados/09-primer-glass-smooth-blur-ruby-rose.png',
  '/produtos/originais/09-primer-glass-smooth-blur-ruby-rose.jpg',
  true, 4, 'BLUR',
  '{"bgA":"#F3D2C2","bgB":"#FFF4EC","bgDeep":"#D5AA95","glow":"#FFF9F4","accent":"#B76E58","ink":"#3B2226"}'::jsonb,
  'Pele Glow', false, true
),
(
  'kit-choco-eyes-franciny-ehlke',
  'Kit Choco Eyes (Chocomask + Chocoliner)',
  'Duo chocolate para o olhar: máscara de cílios + lapiseira delineadora marrom.',
  'Kit edição especial Choco Eyes By Franciny Ehlke contendo a máscara de cílios Chocomask e o delineador Chocoliner para um olhar marcante e sofisticado.',
  'Contorne os olhos com o Chocoliner e finalize com camadas da Chocomask da raiz às pontas dos cílios.',
  (select id from public.categories where slug = 'olhos'),
  (select id from public.brands where slug = 'by-franciny-ehlke'),
  79.90, null, 6, 'Favorito',
  '/produtos/recortados/10-kit-choco-eyes-franciny-ehlke.png',
  '/produtos/originais/10-kit-choco-eyes-franciny-ehlke.jpg',
  true, 5, 'CHOCO',
  '{"bgA":"#E8C5BE","bgB":"#FAF0EC","bgDeep":"#C69890","glow":"#FFF7F4","accent":"#6E3B36","ink":"#3B2226"}'::jsonb,
  'Olhos', true, true
),
(
  'serum-efervescente-acido-hialuronico-alleva',
  'Sérum Efervescente Fizz Bubble Ácido Hialurônico 35ml',
  'Hidratação profunda e proteção da barreira cutânea com textura leve.',
  'Sérum efervescente Alleva Skin Fizz Bubble com Ácido Hialurônico 35ml. Auxilia na hidratação intensa e na proteção da barreira cutânea da pele.',
  'Com a pele limpa, aplique de 2 a 3 pumps no rosto e pescoço massageando suavemente até absorção completa.',
  (select id from public.categories where slug = 'skincare'),
  (select id from public.brands where slug = 'alleva-skin'),
  34.90, null, 11, 'Novo',
  '/produtos/recortados/01-serum-acido-hialuronico-alleva.png',
  '/produtos/originais/01-serum-acido-hialuronico-alleva.jpg',
  false, 99, null, null, 'Skincare', false, true
),
(
  'serum-efervescente-niacinamida-alleva',
  'Sérum Efervescente Fizz Bubble Niacinamida 35ml',
  'Hidratação e auxílio no equilíbrio diário da pele. Dermatologicamente testado.',
  'Sérum efervescente Alleva Skin Fizz Bubble com Niacinamida 35ml, ideal para manter a pele equilibrada, macia e com viço saudável.',
  'Aplique diariamente de manhã e à noite sobre a pele limpa antes do hidratante ou protetor solar.',
  (select id from public.categories where slug = 'skincare'),
  (select id from public.brands where slug = 'alleva-skin'),
  34.90, null, 11, null,
  '/produtos/recortados/02-serum-niacinamida-alleva.png',
  '/produtos/originais/02-serum-niacinamida-alleva.jpg',
  false, 99, null, null, 'Skincare', true, false
),
(
  'serum-facial-clareador-7-em-1-alleva',
  'Sérum Facial Clareador 7 em 1 30ml',
  'Auxilia na uniformização do tom da pele com toque suave e rápida absorção.',
  'Sérum facial Alleva Skin Clareador 7 em 1 (30ml) desenvolvido para auxiliar na uniformização do tom da pele e luminosidade natural.',
  'Aplique algumas gotas no rosto limpo à noite ou de manhã seguido de protetor solar.',
  (select id from public.categories where slug = 'skincare'),
  (select id from public.brands where slug = 'alleva-skin'),
  32.90, null, 9, null,
  '/produtos/recortados/03-serum-clareador-7em1-alleva.png',
  '/produtos/originais/03-serum-clareador-7em1-alleva.jpg',
  false, 99, null, null, 'Skincare', false, false
),
(
  'kit-lip-gloss-glam-lapis-bobbi-rara',
  'Kit Lip Gloss Glam + Lápis de Lábios',
  'Combo chocolate com lápis labial + gloss chaveiro para levar na bolsa.',
  'Kit Bobbi Rara Lip Gloss Glam acompanhado de lápis labial coordenado e argola chaveiro dourada para carregar o seu brilho sempre com você.',
  'Contorne os lábios com o lápis e preencha o centro com o Lip Gloss Glam para efeito definido e brilhante.',
  (select id from public.categories where slug = 'labios'),
  (select id from public.brands where slug = 'bobbi-rara'),
  29.90, null, 14, 'Favorito',
  '/produtos/recortados/04-kit-lip-gloss-lapis-bobbi-rara.png',
  '/produtos/originais/04-kit-lip-gloss-lapis-bobbi-rara.jpg',
  false, 99, null, null, 'Lábios', true, true
),
(
  'mascara-para-sobrancelhas-vivai',
  'Máscara para Sobrancelhas Vivai',
  'Alinha, preenche e fixa os fios com naturalidade. Disponível em Preto e Marrom.',
  'Máscara em gel para sobrancelhas Vivai com escovinha de precisão que penteia e preenche falhas sem deixar aspecto pesado.',
  'Penteie os fios acompanhando o desenho natural da sobrancelha com movimentos leves para cima.',
  (select id from public.categories where slug = 'sobrancelhas'),
  (select id from public.brands where slug = 'vivai'),
  18.90, null, 16, null,
  '/produtos/recortados/07-mascara-sobrancelhas-vivai.png',
  '/produtos/originais/07-mascara-sobrancelhas-vivai.jpg',
  false, 99, null, null, 'Olhos', false, false
),
(
  'lip-oil-gloss-ruby-rose',
  'Lip Oil Gloss Labial Ruby Rose',
  'Textura confortável com aplicador anatômico e brilho rosado natural.',
  'Lip Oil Gloss Ruby Rose que hidrata os lábios enquanto entrega um toque de cor suave e brilho luminoso sem ficar pegajoso.',
  'Deslize o aplicador sobre os lábios sempre que desejar hidratação e brilho instantâneo.',
  (select id from public.categories where slug = 'labios'),
  (select id from public.brands where slug = 'ruby-rose'),
  24.90, null, 10, null,
  '/produtos/recortados/08-lip-oil-gloss-ruby-rose.png',
  '/produtos/originais/08-lip-oil-gloss-ruby-rose.jpg',
  false, 99, null, null, 'Lábios', false, true
),
(
  'iluminador-compacto-spotlight-glow',
  'Iluminador Compacto Spotlight Glow',
  'Partículas finas de brilho dourado rosé com textura sedosa de alto impacto.',
  'Iluminador compacto Spotlight Glow (marca a confirmar) com acabamento radiante espelhado que se funde à pele com uma única passada.',
  'Aplique com pincel leque ou fofo nos pontos que deseja iluminar. Para brilho extra, umedeça levemente o pincel.',
  (select id from public.categories where slug = 'pele'),
  (select id from public.brands where slug = 'confirmar'),
  29.90, null, 7, 'Favorito',
  '/produtos/recortados/12-iluminador-compacto-glow.png',
  '/produtos/originais/12-iluminador-compacto-glow.jpg',
  false, 99, null, null, 'Pele Glow', true, false
),
(
  'po-banana-bluemoon-13g',
  'Pó Banana Acabamento Natural 13g',
  'Fino, soltinho e perfeito para selar a maquiagem em todos os tipos de pele.',
  'Pó Banana Bluemoon Cosméticos (13g) com textura ultrafina, acabamento natural e excelente fixação para selar corretivo e base sem estourar no flash.',
  'Aplique com esponja ou pincel fofo abaixo dos olhos e na zona T, aguarde alguns segundos e varra o excesso.',
  (select id from public.categories where slug = 'pele'),
  (select id from public.brands where slug = 'bluemoon-cosmeticos'),
  19.90, null, 15, null,
  '/produtos/recortados/13-po-banana-bluemoon.png',
  '/produtos/originais/13-po-banana-bluemoon.jpg',
  false, 99, null, null, 'Pele Glow', false, false
)
on conflict (slug) do nothing;

-- Variações da Máscara para Sobrancelhas Vivai
insert into public.product_variants (product_id, name, sku, color_hex, stock, sort_order)
select id, 'Preto', 'VIV-SOB-PRETO', '#231F20', 8, 1
from public.products where slug = 'mascara-para-sobrancelhas-vivai'
on conflict do nothing;

insert into public.product_variants (product_id, name, sku, color_hex, stock, sort_order)
select id, 'Marrom', 'VIV-SOB-MARROM', '#5A3A2B', 8, 2
from public.products where slug = 'mascara-para-sobrancelhas-vivai'
on conflict do nothing;

-- Avaliações demonstrativas (claramente marcadas com is_demo = true)
insert into public.reviews (product_id, author_name, rating, title, comment, is_verified_purchase, is_demo, status)
select id, 'Mariana S.', 5, 'Brilho lindo e natural', 'O iluminador em bastão esfuma super fácil e dura muito na pele. Atendimento maravilhoso!', true, true, 'aprovada'
from public.products where slug = 'iluminador-bastao-vivai-baby';

insert into public.reviews (product_id, author_name, rating, title, comment, is_verified_purchase, is_demo, status)
select id, 'Camila R.', 5, 'Amei o LipHoney', 'Chegou certinho e a embalagem é perfeita. Pedir pelo site e finalizar no WhatsApp foi super prático.', true, true, 'aprovada'
from public.products where slug = 'liphoney-by-franciny-ehlke';

insert into public.reviews (product_id, author_name, rating, title, comment, is_verified_purchase, is_demo, status)
select id, 'Beatriz M.', 5, 'Traço bem fininho', 'A ponta do delineador Cute Cat facilita demais o gatinho e não borra fácil.', true, true, 'aprovada'
from public.products where slug = 'delineador-liquido-cute-cat-febella';
