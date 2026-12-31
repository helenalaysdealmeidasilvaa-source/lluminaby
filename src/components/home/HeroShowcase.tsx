'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';
import { flyToBag } from '@/lib/flyToBag';
import { cn, formatBRL } from '@/lib/format';
import { getEffectivePrice } from '@/lib/pricing';
import { HeroTheme, Product } from '@/types/lumina';

const DEFAULT_HERO_THEME: HeroTheme = {
  bgA: '#F7C7C7',
  bgB: '#FDECEA',
  bgDeep: '#DF9A9E',
  glow: '#FFF5F3',
  accent: '#B76E58',
  ink: '#3B2226',
};

const SOFT_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const OUT_MS = 380;
const IN_MS = 820;
const AUTOPLAY_MS = 4000;

const isFineHoverDevice = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

interface PearlLayer {
  id: string;
  className: string;
  depth: number;
  kind: 'pearl' | 'sparkle' | 'ring';
  size: number;
}

const DECOR_LAYERS: PearlLayer[] = [
  { id: 'p1', className: 'left-[8%] top-[18%]', depth: 18, kind: 'pearl', size: 14 },
  { id: 'p2', className: 'right-[12%] top-[14%]', depth: 24, kind: 'sparkle', size: 22 },
  { id: 'p3', className: 'left-[16%] bottom-[22%]', depth: 14, kind: 'sparkle', size: 16 },
  { id: 'p4', className: 'right-[18%] bottom-[26%]', depth: 20, kind: 'pearl', size: 18 },
  { id: 'p5', className: 'left-[48%] top-[11%]', depth: 12, kind: 'pearl', size: 10 },
  { id: 'p6', className: 'right-[6%] top-[46%]', depth: 16, kind: 'ring', size: 32 },
  { id: 'p7', className: 'left-[4%] top-[52%]', depth: 11, kind: 'ring', size: 22 },
  { id: 'p8', className: 'right-[28%] top-[20%]', depth: 15, kind: 'pearl', size: 8 },
];

export function HeroShowcase() {
  const { products, addToCart, toggleFavorite, isFavorite, hydrated } = useLuminaStore();
  const { intensity, allowAutoplay } = useMotionEnabled();

  const heroProducts = useMemo<Product[]>(() => {
    const active = products.filter((p) => p.isActive);
    const featured = active
      .filter((p) => p.isFeaturedHero)
      .sort((a, b) => (a.heroOrder ?? 99) - (b.heroOrder ?? 99));
    return featured.length > 0 ? featured : active.slice(0, 5);
  }, [products]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [textIndex, setTextIndex] = useState(0);
  const [displayedKeyword, setDisplayedKeyword] = useState(
    heroProducts[0]?.heroKeyword ?? heroProducts[0]?.category.toUpperCase() ?? 'GLOW'
  );
  const [sheenKey, setSheenKey] = useState(0);
  const [heartPopKey, setHeartPopKey] = useState(0);
  const [quantity, setQuantity] = useState(1);

  // Refs de DOM & controle imperativo (60fps fora do React)
  const sectionRef = useRef<HTMLElement>(null);
  const productStageRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const giantRef = useRef<HTMLDivElement>(null);
  const giantParallaxRef = useRef<HTMLDivElement>(null);
  const productLayerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const decorRefs = useRef<Array<HTMLDivElement | null>>([]);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pillRef = useRef<HTMLDivElement>(null);
  const prevBtnRef = useRef<HTMLButtonElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const introItemRefs = useRef<Array<HTMLElement | null>>([]);
  const titleTextRef = useRef<HTMLSpanElement>(null);
  const metaTextRef = useRef<HTMLSpanElement>(null);
  const priceTextRef = useRef<HTMLSpanElement>(null);
  const counterTextRef = useRef<HTMLSpanElement>(null);

  // Refs de transição / autoplay contínuo 5s / gesto
  const curRef = useRef(0);
  const busyRef = useRef(false);
  const queuedRef = useRef<number | null>(null);
  const giantTokRef = useRef(0);
  const textTokRef = useRef(0);
  const introPlayedRef = useRef(false);
  const floatOnRef = useRef(false);
  const floatStartRef = useRef(0);
  const hoveredRef = useRef(false);
  const autoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const safeIndex = heroProducts.length > 0 ? activeIndex % heroProducts.length : 0;
  const safeTextIndex = heroProducts.length > 0 ? textIndex % heroProducts.length : 0;
  const activeProduct = heroProducts[safeIndex];
  const displayProduct = heroProducts[safeTextIndex] ?? activeProduct;
  const theme = activeProduct?.heroTheme ?? DEFAULT_HERO_THEME;

  // Reseta a quantidade ao trocar de slide
  useEffect(() => {
    setQuantity(1);
  }, [safeIndex]);

  // Sincroniza keyword inicial se lista mudar antes de interação
  useEffect(() => {
    if (!activeProduct) return;
    const kw = (activeProduct.heroKeyword || activeProduct.category).toUpperCase();
    if (!busyRef.current && kw !== displayedKeyword) {
      setDisplayedKeyword(kw);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroProducts.length]);

  // Posiciona pílula pérola deslizante
  const placePill = useCallback((index: number, animate: boolean) => {
    const thumb = thumbRefs.current[index];
    const pill = pillRef.current;
    if (!thumb || !pill) return;

    const x = thumb.offsetLeft;
    const w = thumb.offsetWidth;
    if (animate && typeof pill.animate === 'function') {
      const currentTransform = getComputedStyle(pill).transform;
      pill.animate(
        [
          {
            transform:
              currentTransform && currentTransform !== 'none'
                ? currentTransform
                : `translateX(${x}px)`,
          },
          { transform: `translateX(${x}px)` },
        ],
        { duration: 750, easing: SOFT_OUT, fill: 'forwards' }
      );
    }
    pill.style.width = `${w}px`;
    pill.style.transform = `translateX(${x}px)`;
  }, []);

  useEffect(() => {
    placePill(safeIndex, false);
    const onResize = () => placePill(curRef.current, false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [safeIndex, heroProducts.length, placePill]);

  // Load Intro única fiel ao Aero Drift
  useEffect(() => {
    if (introPlayedRef.current || heroProducts.length === 0) return;
    introPlayedRef.current = true;
    placePill(0, false);

    const anims: Animation[] = [];

    const giantChars = Array.from(
      giantRef.current?.querySelectorAll<HTMLElement>('.hero-giant-ch') ?? []
    );
    giantChars.forEach((c, k) => {
      anims.push(
        c.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], {
          duration: 1000,
          delay: 120 + k * 45,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'backwards',
        })
      );
    });

    if (productStageRef.current) {
      anims.push(
        productStageRef.current.animate(
          [
            {
              opacity: 0,
              transform: 'translateY(-14%) scale(0.94) rotate(-4deg)',
            },
            { opacity: 1, offset: 0.35 },
            {
              opacity: 1,
              transform: 'translateY(1.2%) scale(1.005) rotate(0.4deg)',
              offset: 0.72,
            },
            { opacity: 1, transform: 'translateY(0) scale(1) rotate(0deg)' },
          ],
          {
            duration: 1500,
            delay: 340,
            easing: 'cubic-bezier(0.33, 1, 0.68, 1)',
            fill: 'backwards',
          }
        )
      );
    }

    if (shadowRef.current) {
      anims.push(
        shadowRef.current.animate(
          [
            { opacity: 0, transform: 'scale(0.5, 0.6)' },
            { opacity: 1, transform: 'scale(1, 1)' },
          ],
          { duration: 1300, delay: 480, easing: SOFT_OUT, fill: 'backwards' }
        )
      );
    }

    introItemRefs.current.forEach((el, k) => {
      if (!el) return;
      anims.push(
        el.animate(
          [
            { opacity: 0, transform: 'translateY(16px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 780,
            delay: 520 + k * 85,
            easing: SOFT_OUT,
            fill: 'backwards',
          }
        )
      );
    });

    const controls = [
      prevBtnRef.current,
      ...thumbRefs.current,
      nextBtnRef.current,
    ].filter((el): el is HTMLButtonElement => el !== null);
    controls.forEach((el, k) => {
      anims.push(
        el.animate(
          [
            { opacity: 0, transform: 'scale(0.58)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          {
            duration: 680,
            delay: 680 + k * 55,
            easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            fill: 'backwards',
          }
        )
      );
    });

    if (pillRef.current) {
      anims.push(
        pillRef.current.animate(
          [
            { opacity: 0, clipPath: 'inset(60% 0 0 0 round 999px)' },
            { opacity: 1, clipPath: 'inset(0 0 0 0 round 999px)' },
          ],
          { duration: 700, delay: 900, easing: SOFT_OUT, fill: 'backwards' }
        )
      );
    }

    Promise.allSettled(anims.map((a) => a.finished)).then(() => {
      floatOnRef.current = true;
      floatStartRef.current = performance.now();
    });

    const fs = window.setTimeout(() => {
      if (!floatOnRef.current) {
        floatOnRef.current = true;
        floatStartRef.current = performance.now();
      }
    }, 1700);
    return () => window.clearTimeout(fs);
  }, [heroProducts.length, placePill]);

  // Palavra gigante mascarada (swapGiant)
  const swapGiant = useCallback((nextWord: string) => {
    const el = giantRef.current;
    if (!el) {
      setDisplayedKeyword(nextWord);
      return;
    }

    const tok = ++giantTokRef.current;
    const oldChars = Array.from(el.querySelectorAll<HTMLElement>('.hero-giant-ch'));
    const outStep = 16;
    const outDur = 320;

    oldChars.forEach((c, k) => {
      const curT = getComputedStyle(c).transform;
      c.getAnimations().forEach((a) => a.cancel());
      c.animate(
        [
          { transform: curT === 'none' ? 'translateY(0)' : curT },
          { transform: 'translateY(105%)' },
        ],
        {
          duration: outDur,
          delay: k * outStep,
          easing: 'cubic-bezier(0.5, 0, 0.75, 0)',
          fill: 'forwards',
        }
      );
    });

    window.setTimeout(() => {
      if (tok !== giantTokRef.current) return;
      setDisplayedKeyword(nextWord);
      requestAnimationFrame(() => {
        if (tok !== giantTokRef.current || !giantRef.current) return;
        const newChars = Array.from(
          giantRef.current.querySelectorAll<HTMLElement>('.hero-giant-ch')
        );
        newChars.forEach((c, k) => {
          c.getAnimations().forEach((a) => a.cancel());
          c.animate(
            [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }],
            {
              duration: 820,
              delay: k * 34,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              fill: 'backwards',
            }
          );
        });
      });
    }, outDur + oldChars.length * outStep);
  }, []);

  // Textos mascarados na troca (slideText)
  const slideHeroTexts = useCallback((nextIdx: number) => {
    const tok = ++textTokRef.current;
    const targets = [
      titleTextRef.current,
      metaTextRef.current,
      priceTextRef.current,
      counterTextRef.current,
    ].filter((el): el is HTMLSpanElement => el !== null);

    targets.forEach((el) => {
      el.getAnimations().forEach((a) => a.cancel());
      el.animate(
        [
          { transform: 'translateY(0)', opacity: 1 },
          { transform: 'translateY(-100%)', opacity: 0 },
        ],
        { duration: 240, easing: 'ease-in', fill: 'forwards' }
      );
    });

    window.setTimeout(() => {
      if (tok !== textTokRef.current) return;
      setTextIndex(nextIdx);
      requestAnimationFrame(() => {
        if (tok !== textTokRef.current) return;
        targets.forEach((el, idx) => {
          el.getAnimations().forEach((a) => a.cancel());
          el.animate(
            [
              { transform: 'translateY(100%)', opacity: 0 },
              { transform: 'translateY(0)', opacity: 1 },
            ],
            {
              duration: 440,
              delay: idx * 35,
              easing: SOFT_OUT,
              fill: 'backwards',
            }
          );
        });
      });
    }, 250);
  }, []);

  // Troca sequencial limpa (sem crossfade) + dispara sheen diagonal sincronizado
  const goTo = useCallback(
    (nextIdx: number) => {
      const len = heroProducts.length;
      if (len <= 1) return;

      const wrapped = ((nextIdx % len) + len) % len;
      const current = curRef.current;

      if (wrapped === current && !busyRef.current) return;
      if (busyRef.current) {
        queuedRef.current = wrapped;
        return;
      }

      const fromEl = productLayerRefs.current[current];
      const toEl = productLayerRefs.current[wrapped];
      const dir = wrapped > current || (current === len - 1 && wrapped === 0) ? 1 : -1;

      busyRef.current = true;
      curRef.current = wrapped;
      setActiveIndex(wrapped);
      setSheenKey((k) => k + 1);
      placePill(wrapped, true);

      const nextProd = heroProducts[wrapped];
      const nextWord = (nextProd.heroKeyword || nextProd.category).toUpperCase();

      shadowRef.current?.animate(
        [{ opacity: 1 }, { opacity: 0.32, offset: 0.45 }, { opacity: 1 }],
        { duration: 1100, easing: 'ease-in-out' }
      );

      swapGiant(nextWord);
      slideHeroTexts(wrapped);

      if (!fromEl || !toEl) {
        busyRef.current = false;
        return;
      }

      fromEl.getAnimations().forEach((a) => a.cancel());
      const outAnim = fromEl.animate(
        [
          { transform: 'translateX(0) rotate(0deg)', opacity: 1 },
          {
            transform: `translateX(${-dir * 34}%) rotate(${-dir * 7}deg)`,
            opacity: 0,
          },
        ],
        {
          duration: OUT_MS,
          easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
          fill: 'forwards',
        }
      );

      outAnim.onfinish = () => {
        fromEl.style.opacity = '0';
        fromEl.getAnimations().forEach((a) => a.cancel());
      };

      toEl.getAnimations().forEach((a) => a.cancel());
      toEl.style.opacity = '0';
      const inAnim = toEl.animate(
        [
          {
            transform: `translateX(${dir * 34}%) rotate(${dir * 7}deg)`,
            opacity: 0,
          },
          { transform: 'translateX(0) rotate(0deg)', opacity: 1 },
        ],
        {
          duration: IN_MS,
          delay: OUT_MS,
          easing: SOFT_OUT,
          fill: 'both',
        }
      );

      inAnim.onfinish = () => {
        toEl.style.opacity = '1';
        inAnim.cancel();
        busyRef.current = false;
        if (queuedRef.current !== null) {
          const q = queuedRef.current;
          queuedRef.current = null;
          goTo(q);
        }
      };
    },
    [heroProducts, placePill, slideHeroTexts, swapGiant]
  );

  // Reinicia timer contínuo de 4s (nunca desliga permanentemente!)
  const resetAutoplayTimer = useCallback(() => {
    if (autoTimerRef.current) {
      clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (!allowAutoplay || heroProducts.length <= 1) return;

    autoTimerRef.current = setInterval(() => {
      if (document.hidden || hoveredRef.current) return;
      goTo(curRef.current + 1);
    }, AUTOPLAY_MS);
  }, [allowAutoplay, goTo, heroProducts.length]);

  // Inicia autoplay contínuo de 4 segundos em loop infinito e reseta pausa ao voltar à aba
  useEffect(() => {
    resetAutoplayTimer();

    const onVisibilityChange = () => {
      hoveredRef.current = false;
      if (!document.hidden) {
        resetAutoplayTimer();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (autoTimerRef.current) {
        clearInterval(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [resetAutoplayTimer]);

  // Navegação manual sempre reinicia o timer de 4s
  const handleManualGo = useCallback(
    (nextIdx: number) => {
      if (!isFineHoverDevice()) {
        hoveredRef.current = false;
      }
      goTo(nextIdx);
      resetAutoplayTimer();
    },
    [goTo, resetAutoplayTimer]
  );

  // Loop único rAF: flutuação senoidal + tilt 3D no mouse + parallax oposto na palavra gigante
  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let mx = 0;
    let my = 0;
    let tx = 0;
    let ty = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = sectionRef.current?.getBoundingClientRect();
      if (!rect) return;
      tx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1));
    };

    const onPointerLeave = () => {
      tx = 0;
      ty = 0;
    };

    const sec = sectionRef.current;
    if (finePointer) {
      sec?.addEventListener('pointermove', onPointerMove, { passive: true });
      sec?.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    let rafId = 0;
    const tick = (now: number) => {
      mx += (tx - mx) * 0.07;
      my += (ty - my) * 0.07;

      const t = floatOnRef.current ? (now - floatStartRef.current) / 1000 : 0;
      const bob = floatOnRef.current ? Math.sin((t * Math.PI * 2) / 4.2) * intensity : 0;

      if (floatRef.current) {
        const moveX = finePointer ? mx * 9 * intensity : 0;
        const rotY = finePointer ? mx * 10 * intensity : 0;
        const rotX = finePointer ? -my * 6 * intensity : 0;
        floatRef.current.style.transform = `translate3d(${moveX.toFixed(2)}px, ${(bob * -7).toFixed(2)}px, 0) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
      }

      if (giantParallaxRef.current && finePointer) {
        giantParallaxRef.current.style.transform = `translate3d(${(mx * 16 * intensity).toFixed(2)}px, ${(my * 9 * intensity).toFixed(2)}px, 0)`;
      }

      if (shadowRef.current && floatOnRef.current) {
        shadowRef.current.style.transform = `scaleX(${(1 + bob * 0.05).toFixed(3)})`;
      }

      if (finePointer) {
        decorRefs.current.forEach((el, idx) => {
          if (!el) return;
          const d = (DECOR_LAYERS[idx]?.depth ?? 12) * intensity;
          const driftY = Math.sin(t * 0.9 + idx * 1.3) * 4 * intensity;
          el.style.transform = `translate3d(${(-mx * d).toFixed(2)}px, ${(-my * d * 0.65 + driftY).toFixed(2)}px, 0)`;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (finePointer) {
        sec?.removeEventListener('pointermove', onPointerMove);
        sec?.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [intensity]);

  if (!activeProduct || !displayProduct) return null;

  const isFav = hydrated && isFavorite(activeProduct.id);
  const firstVariantId = activeProduct.variants[0]?.id ?? null;
  const outOfStock = activeProduct.stock <= 0;
  const sealLabel = displayProduct.badge || 'Destaque';

  const handleAddToBag = (qty = 1) => {
    resetAutoplayTimer();
    const activeLayer = productLayerRefs.current[safeIndex];
    const sourceImg = activeLayer?.querySelector('img') ?? floatRef.current;
    flyToBag({
      sourceEl: sourceImg,
      imageSrc: activeProduct.imageCutout || activeProduct.imageOriginal,
      imageAlt: activeProduct.name,
      onLand: () => {
        addToCart(activeProduct.id, firstVariantId, qty, { openDrawer: false });
      },
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleManualGo(curRef.current + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleManualGo(curRef.current - 1);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') {
      hoveredRef.current = false;
      swipeStartRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') {
      hoveredRef.current = false;
    }
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      handleManualGo(curRef.current + (dx < 0 ? 1 : -1));
    }
  };

  const heroStyle = {
    '--bgA': theme.bgA,
    '--bgB': theme.bgB,
    '--bgDeep': theme.bgDeep,
    '--glow': theme.glow,
    '--accent': theme.accent,
    background: `
      radial-gradient(60% 42% at 50% 0%, color-mix(in srgb, var(--bgDeep) 24%, transparent), transparent 72%),
      radial-gradient(68% 36% at 58% 52%, color-mix(in srgb, var(--glow) 85%, transparent), transparent 75%),
      linear-gradient(180deg, var(--bgA) 0%, var(--bgB) 56%, #FFF8F7 100%)
    `,
  } as React.CSSProperties;

  return (
    <section
      ref={sectionRef}
      tabIndex={0}
      aria-label="Produtos em destaque LUMINÁ"
      onKeyDown={handleKeyDown}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse' && isFineHoverDevice()) {
          hoveredRef.current = true;
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') {
          hoveredRef.current = false;
        }
      }}
      onPointerCancel={() => {
        hoveredRef.current = false;
        swipeStartRef.current = null;
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      style={heroStyle}
      className="lumina-hero-theme lumina-grain relative -mt-[62px] flex min-h-[calc(100svh-28px)] w-full flex-col justify-between overflow-x-clip overflow-y-hidden border-b border-rose-gold/15 pb-[78px] pt-[62px] outline-none lg:mt-0 lg:min-h-[92svh] lg:pb-0 lg:pt-0"
    >
      {/* Reflexo de luz diagonal sutil no fundo da Hero a cada troca de slide */}
      {sheenKey > 0 && (
        <div
          key={`banner-sheen-${sheenKey}`}
          aria-hidden="true"
          className="lumina-banner-sheen pointer-events-none absolute inset-y-0 left-0 z-[2] w-[60%]"
        />
      )}

      {/* Camadas decorativas de pérolas & brilhos com parallax */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {DECOR_LAYERS.map((item, idx) => (
          <div
            key={item.id}
            ref={(el) => {
              decorRefs.current[idx] = el;
            }}
            className={cn('hidden sm:block absolute will-change-transform', item.className)}
          >
            {item.kind === 'pearl' && (
              <span
                style={{ width: item.size, height: item.size }}
                className="block rounded-full bg-[radial-gradient(circle_at_32%_30%,#FFFFFF_0%,#FDECEA_48%,#E8C39E_100%)] shadow-[0_6px_16px_rgba(74,37,48,0.14)]"
              />
            )}
            {item.kind === 'ring' && (
              <span
                style={{ width: item.size, height: item.size }}
                className="block rounded-full border border-rose-gold/25 bg-pearl/20 backdrop-blur-[1px]"
              />
            )}
            {item.kind === 'sparkle' && (
              <svg
                width={item.size}
                height={item.size}
                viewBox="0 0 24 24"
                fill="none"
                className="text-pearl drop-shadow-[0_2px_8px_rgba(183,110,88,0.3)]"
              >
                <path
                  d="M12 1.5L14.2 9.8L22.5 12L14.2 14.2L12 22.5L9.8 14.2L1.5 12L9.8 9.8L12 1.5Z"
                  fill="currentColor"
                />
              </svg>
            )}
          </div>
        ))}
      </div>

      {/* Palco principal */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 auto-rows-min content-center items-center gap-y-6 px-4 pb-2 pt-1 sm:px-6 lg:auto-rows-auto lg:content-normal lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pb-4 lg:pt-10">
        {/* Coluna Esquerda: Informações e CTAs */}
        <div className="order-2 flex flex-col items-center text-center lg:order-1 lg:col-span-5 lg:items-start lg:text-left space-y-2 lg:space-y-4">
          <div
            ref={(el) => {
              introItemRefs.current[0] = el;
            }}
            className="flex items-center justify-center lg:justify-start gap-2.5 lg:gap-3"
          >
            <span className="inline-flex h-7 lg:h-11 lg:min-w-[44px] items-center justify-center gap-1 rounded-full bg-[#FBE4E7]/90 lg:bg-pearl px-3 lg:px-3.5 text-[10px] font-extrabold uppercase tracking-[0.14em] lg:tracking-[0.16em] text-[#4A1C2B] lg:text-rose-gold border border-white/70 lg:lumina-border-rose shadow-xs lg:lumina-shadow">
              {sealLabel.toLowerCase().includes('favorito') && (
                <Heart className="h-3 w-3 lg:hidden" aria-hidden="true" />
              )}
              {sealLabel}
            </span>
            <span className="h-3.5 w-px bg-rose-gold/25 lg:hidden" aria-hidden="true" />
            <span className="inline-block overflow-hidden">
              <span
                ref={metaTextRef}
                className="inline-block text-[10px] lg:text-[11px] font-extrabold uppercase tracking-[0.16em] lg:tracking-[0.2em] text-ink-soft"
              >
                {displayProduct.brand} · {displayProduct.category}
              </span>
            </span>
          </div>

          <div
            ref={(el) => {
              introItemRefs.current[1] = el;
            }}
            className="overflow-hidden pb-0.5 lg:pb-1"
          >
            <h1 className="font-serif text-[27px] sm:text-[32px] lg:text-[56px] font-semibold leading-[1.06] lg:leading-[0.98] tracking-tight text-ink line-clamp-2 lg:line-clamp-none max-w-[330px] lg:max-w-none">
              <span ref={titleTextRef} className="inline-block will-change-transform">
                {displayProduct.name}
              </span>
            </h1>
          </div>

          <p
            ref={(el) => {
              introItemRefs.current[2] = el;
            }}
            className="max-w-[310px] lg:max-w-md text-[13px] lg:text-[15px] leading-[1.4] lg:leading-relaxed text-ink-soft line-clamp-2 lg:line-clamp-none"
          >
            {displayProduct.shortDescription}
          </p>

          <div
            ref={(el) => {
              introItemRefs.current[3] = el;
            }}
            className="flex flex-wrap items-baseline justify-center lg:justify-start gap-x-2.5 gap-y-1 pt-0.5 lg:pt-1 overflow-hidden"
          >
            {(() => {
              const hp = getEffectivePrice(displayProduct);
              return (
                <>
                  <span
                    ref={priceTextRef}
                    className="inline-block text-[28px] lg:text-3xl font-extrabold tracking-tight text-[#4A1C2B] lg:text-plum will-change-transform whitespace-nowrap tabular-nums shrink-0"
                  >
                    {formatBRL(hp.currentPrice)}
                  </span>
                  {hp.isOnSale && (
                    <>
                      <span className="text-sm font-medium text-ink-soft/75 line-through whitespace-nowrap tabular-nums shrink-0">
                        {formatBRL(hp.originalPrice)}
                      </span>
                      <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[11px] font-extrabold text-pearl whitespace-nowrap tabular-nums shrink-0">
                        -{hp.discountPercent}%
                      </span>
                    </>
                  )}
                </>
              );
            })()}
          </div>

          <div
            ref={(el) => {
              introItemRefs.current[4] = el;
            }}
            className="flex w-full flex-col items-center gap-3 pt-1 lg:flex-row lg:flex-wrap lg:items-start lg:justify-start lg:pt-2"
          >
            {/* Mobile: linha única com seletor de quantidade + CTA */}
            <div className="flex w-full max-w-[348px] items-center gap-2.5 lg:hidden">
              <div className="inline-flex h-12 shrink-0 items-center justify-between gap-2.5 rounded-full border border-white/80 bg-[#FBEAE8]/95 px-3.5 text-ink shadow-xs">
                <button
                  type="button"
                  disabled={outOfStock || quantity <= 1}
                  onClick={() => {
                    resetAutoplayTimer();
                    setQuantity((q) => Math.max(1, q - 1));
                  }}
                  aria-label="Diminuir quantidade"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink transition-opacity disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[18px] text-center text-sm font-extrabold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || quantity >= Math.max(1, activeProduct.stock)}
                  onClick={() => {
                    resetAutoplayTimer();
                    setQuantity((q) => Math.min(Math.max(1, activeProduct.stock), q + 1));
                  }}
                  aria-label="Aumentar quantidade"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink transition-opacity disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                key={`cta-m-${sheenKey}`}
                type="button"
                disabled={outOfStock}
                onClick={() => handleAddToBag(quantity)}
                className={cn(
                  'lumina-sheen-btn inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#4A1C2B] px-4 text-[13px] font-bold tracking-[0.02em] text-pearl shadow-[0_10px_24px_rgba(74,28,43,0.22)] transition-all duration-300 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap',
                  sheenKey > 0 && 'lumina-sheen-flash'
                )}
              >
                <ShoppingBag className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="relative z-10">
                  {outOfStock ? 'Esgotado' : 'Adicionar à sacola'}
                </span>
              </button>
            </div>

            {/* Desktop: congelado */}
            <div className="hidden lg:flex flex-wrap items-center justify-start gap-3">
              <button
                key={`cta-${sheenKey}`}
                type="button"
                disabled={outOfStock}
                onClick={() => handleAddToBag(1)}
                className={cn(
                  'lumina-sheen-btn inline-flex h-12 items-center justify-center gap-2 rounded-full bg-plum px-7 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl transition-all duration-300 hover:-translate-y-0.5 hover:bg-ink lumina-shadow-lg disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer',
                  sheenKey > 0 && 'lumina-sheen-flash'
                )}
              >
                <ShoppingBag className="relative z-10 h-4 w-4" aria-hidden="true" />
                <span className="relative z-10">
                  {outOfStock ? 'Esgotado' : 'Adicionar à sacola'}
                </span>
              </button>

              <Link
                href={`/produto/${activeProduct.slug}`}
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-pearl/85 px-6 text-xs font-bold uppercase tracking-[0.12em] text-ink lumina-border-rose backdrop-blur-sm transition-colors hover:bg-pearl"
              >
                Ver detalhes
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  resetAutoplayTimer();
                  toggleFavorite(activeProduct.id);
                  setHeartPopKey((k) => k + 1);
                }}
                aria-label={isFav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-pearl/85 text-ink lumina-border-rose transition-transform duration-200 hover:scale-105 hover:bg-pearl cursor-pointer"
              >
                <Heart
                  key={heartPopKey}
                  className={cn(
                    'h-5 w-5 transition-colors',
                    heartPopKey > 0 && 'animate-heart-pop',
                    isFav ? 'fill-rose-500 text-rose-500' : 'text-ink-soft'
                  )}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>

        {/* Coluna Central/Direita: Palavra gigante mascarada + Produto 2.5D/3D */}
        <div className="order-1 relative flex flex-col items-center justify-center lg:order-2 lg:col-span-7 lg:block">
          <div className="relative flex h-[252px] w-full items-center justify-center sm:h-[278px] lg:h-[520px]">
            {/* Palavra gigante em Cormorant Garamond com parallax oposto */}
            <div
              ref={giantParallaxRef}
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden will-change-transform"
            >
              <div ref={giantRef} className="inline-flex">
                <span className="inline-flex font-serif italic font-semibold uppercase tracking-[-0.02em] leading-none text-[#D6AEB4]/40 lg:text-pearl/85 drop-shadow-[0_12px_36px_rgba(74,37,48,0.08)] text-[clamp(74px,21vw,112px)] lg:text-[clamp(76px,17vw,220px)]">
                  {Array.from(displayedKeyword).map((char, i) => (
                    <span
                      key={`${displayedKeyword}-${i}`}
                      className="inline-flex overflow-hidden px-[0.02em] pb-[0.08em]"
                    >
                      <span className="hero-giant-ch inline-block will-change-transform">
                        {char === ' ' ? '\u00A0' : char}
                      </span>
                    </span>
                  ))}
                </span>
              </div>
            </div>

            {/* Wrapper 3D com perspective 1400px */}
            <div
              ref={productStageRef}
              className="relative z-[2] h-[212px] w-[224px] translate-y-1 sm:h-[235px] sm:w-[245px] lg:h-[430px] lg:w-[430px] lg:translate-y-0 will-change-transform"
              style={{ perspective: '1400px' }}
            >
              <div
                ref={floatRef}
                className="relative h-full w-full will-change-transform"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {heroProducts.map((product, idx) => (
                  <div
                    key={product.id}
                    ref={(el) => {
                      productLayerRefs.current[idx] = el;
                    }}
                    style={{ opacity: idx === safeIndex ? 1 : 0 }}
                    className={cn(
                      'absolute inset-0 flex items-center justify-center will-change-transform',
                      idx !== safeIndex && 'pointer-events-none'
                    )}
                  >
                    <img
                      src={product.imageCutout || product.imageOriginal}
                      alt={product.name}
                      draggable={false}
                      className="max-h-full max-w-full select-none object-contain drop-shadow-[0_26px_42px_rgba(74,37,48,0.22)]"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Pedestal cilíndrico minimalista (somente mobile) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 left-1/2 z-[1] h-[36px] w-[196px] -translate-x-1/2 lg:hidden"
            >
              <div
                className="absolute inset-x-0 top-[10px] h-[25px] shadow-[0_12px_22px_rgba(74,28,43,0.16)]"
                style={{
                  borderRadius: '0 0 98px 98px / 0 0 14px 14px',
                  background:
                    'linear-gradient(90deg, color-mix(in srgb, var(--bgDeep) 50%, #f3d2d7) 0%, color-mix(in srgb, var(--bgB) 88%, white) 48%, color-mix(in srgb, var(--bgDeep) 54%, #e8c2c8) 100%)',
                }}
              />
              <div
                className="absolute inset-x-0 top-0 h-[19px] rounded-[50%] border border-white/65"
                style={{
                  background:
                    'linear-gradient(180deg, color-mix(in srgb, var(--glow) 92%, white), color-mix(in srgb, var(--bgA) 58%, white))',
                }}
              />
            </div>

            {/* Sombra rosada difusa sincronizada (desktop) */}
            <div
              ref={shadowRef}
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute bottom-6 left-1/2 z-[1] h-7 w-[330px] -translate-x-1/2 rounded-full blur-[6px]"
              style={{
                background:
                  'radial-gradient(closest-side, color-mix(in srgb, var(--plum) 24%, transparent), color-mix(in srgb, var(--bgDeep) 12%, transparent) 62%, transparent 100%)',
              }}
            />
          </div>

          {/* Indicadores de paginação mobile */}
          <div className="mt-1.5 mb-1 flex items-center justify-center gap-2 lg:hidden">
            {heroProducts.map((product, idx) => {
              const selected = idx === safeIndex;
              return (
                <button
                  key={`dot-${product.id}`}
                  type="button"
                  onClick={() => handleManualGo(idx)}
                  aria-label={`Ver slide ${idx + 1}: ${product.name}`}
                  aria-current={selected ? 'true' : undefined}
                  className="-m-1.5 p-1.5 inline-flex items-center justify-center cursor-pointer"
                >
                  <span
                    className={cn(
                      'block rounded-full transition-all duration-300',
                      selected
                        ? 'h-2 w-2 bg-[#4A1C2B]'
                        : 'h-1.5 w-1.5 bg-[#D8B4BB]'
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Trilho inferior: Setas, Miniaturas com pílula deslizante e contador 01 / 05 */}
      <div className="relative z-10 mx-auto hidden lg:flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-4 pb-8 pt-2 sm:px-6 md:flex-row lg:px-8 lg:pb-10">
        <div className="flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-[0.18em] text-ink-soft">
          <Sparkles className="h-3.5 w-3.5 text-rose-gold" aria-hidden="true" />
          <span className="inline-flex overflow-hidden">
            <span ref={counterTextRef} className="inline-block text-plum will-change-transform">
              {String(safeTextIndex + 1).padStart(2, '0')}
            </span>
          </span>
          <span className="text-rose-gold/50">/</span>
          <span>{String(heroProducts.length).padStart(2, '0')}</span>
          <span className="ml-1 hidden sm:inline font-semibold tracking-[0.14em] text-ink-soft/80">
            · {displayProduct.heroKeyword || displayProduct.category}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 max-w-full">
          <button
            ref={prevBtnRef}
            type="button"
            onClick={() => handleManualGo(curRef.current - 1)}
            aria-label="Produto anterior"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pearl/90 text-ink lumina-shadow lumina-border-rose transition-transform duration-200 hover:scale-105 hover:bg-pearl cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            role="tablist"
            aria-label="Produtos em destaque"
            className="relative flex items-center gap-1.5 rounded-full bg-pearl/55 p-1.5 backdrop-blur-md lumina-border-rose-soft overflow-x-auto max-w-[268px] sm:max-w-none"
          >
            <div
              ref={pillRef}
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 left-0 top-1.5 rounded-full bg-pearl lumina-shadow"
              style={{ width: 52 }}
            />

            {heroProducts.map((product, idx) => {
              const selected = idx === safeIndex;
              return (
                <button
                  key={product.id}
                  ref={(el) => {
                    thumbRefs.current[idx] = el;
                  }}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-label={`Ver ${product.name}`}
                  onClick={() => handleManualGo(idx)}
                  className={cn(
                    'relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full p-1 transition-transform duration-300 sm:h-14 sm:w-14 cursor-pointer',
                    selected ? 'scale-105' : 'opacity-75 hover:opacity-100 hover:scale-105'
                  )}
                >
                  <img
                    src={product.imageCutout || product.imageOriginal}
                    alt=""
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                  {product.isNew && !selected && (
                    <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-pearl" />
                  )}
                </button>
              );
            })}
          </div>

          <button
            ref={nextBtnRef}
            type="button"
            onClick={() => handleManualGo(curRef.current + 1)}
            aria-label="Próximo produto"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pearl/90 text-ink lumina-shadow lumina-border-rose transition-transform duration-200 hover:scale-105 hover:bg-pearl cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
