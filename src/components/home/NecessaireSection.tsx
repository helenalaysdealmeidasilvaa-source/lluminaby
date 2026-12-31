'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';
import { flyToBag } from '@/lib/flyToBag';
import { cn, formatBRL } from '@/lib/format';
import { getEffectivePrice } from '@/lib/pricing';
import { NecessaireGroup, Product } from '@/types/lumina';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

interface NecessaireCategoryConfig {
  id: NecessaireGroup;
  label: string;
  headline: [string, string];
  description: string;
  seal: [string, string];
  c1: string;
  c2: string;
  accent: string;
}

const CATEGORIES: NecessaireCategoryConfig[] = [
  {
    id: 'Skincare',
    label: 'Skincare',
    headline: ['SKIN', 'CARE'],
    description: 'Séruns leves e hidratantes para preparar a pele com viço e cuidado diário.',
    seal: ['ROTINA', 'GLOW'],
    c1: '#F6EEFA',
    c2: '#EEDAF5',
    accent: '#7E4F8F',
  },
  {
    id: 'Pele Glow',
    label: 'Pele Glow',
    headline: ['PELE', 'GLOW'],
    description: 'Blur aveludado, iluminadores luminosos e acabamento impecável o dia todo.',
    seal: ['FAVO', 'RITOS'],
    c1: '#FFF2EF',
    c2: '#F7C7C7',
    accent: '#B76E58',
  },
  {
    id: 'Olhos',
    label: 'Olhos',
    headline: ['OLHAR', 'LUXO'],
    description: 'Traço preciso, sobrancelhas alinhadas e duos marcantes para realçar seu olhar.',
    seal: ['NOVO', 'TRAÇO'],
    c1: '#FAF0EC',
    c2: '#EBC8C2',
    accent: '#6E3B36',
  },
  {
    id: 'Lábios',
    label: 'Lábios',
    headline: ['LÁBIOS', 'BRILHO'],
    description: 'Gloss espelhado, lip oil confortável e combos para levar sempre na bolsa.',
    seal: ['GLOSS', 'LOVE'],
    c1: '#FFF5EC',
    c2: '#F4C8B8',
    accent: '#B76E58',
  },
];

interface FloatingSlot {
  desktopClass: string;
  mobileClass: string;
  rot: number;
  depth: number;
  amp: number;
  speed: number;
  phase: number;
  sizeClass: string;
}

const SLOTS_BY_COUNT: Record<number, FloatingSlot[]> = {
  3: [
    {
      desktopClass: 'lg:left-[38%] lg:top-[16%]',
      mobileClass: 'left-[3%] top-[24px]',
      rot: -8,
      depth: 18,
      amp: 8,
      speed: 0.72,
      phase: 0.4,
      sizeClass: 'w-[104px] h-[130px] sm:w-[132px] sm:h-[164px] lg:w-[168px] lg:h-[210px]',
    },
    {
      desktopClass: 'lg:left-[56%] lg:top-[8%]',
      mobileClass: 'left-[35%] top-[4px]',
      rot: 6,
      depth: 24,
      amp: 10,
      speed: 0.62,
      phase: 1.9,
      sizeClass: 'w-[110px] h-[138px] sm:w-[140px] sm:h-[172px] lg:w-[178px] lg:h-[222px]',
    },
    {
      desktopClass: 'lg:left-[47%] lg:top-[44%]',
      mobileClass: 'right-[3%] top-[22px]',
      rot: -4,
      depth: 14,
      amp: 7,
      speed: 0.85,
      phase: 3.1,
      sizeClass: 'w-[104px] h-[130px] sm:w-[128px] sm:h-[158px] lg:w-[162px] lg:h-[198px]',
    },
  ],
  4: [
    {
      desktopClass: 'lg:left-[35%] lg:top-[12%]',
      mobileClass: 'left-[0%] top-[32px]',
      rot: -9,
      depth: 16,
      amp: 8,
      speed: 0.72,
      phase: 0.2,
      sizeClass: 'w-[84px] h-[124px] sm:w-[122px] sm:h-[150px] lg:w-[152px] lg:h-[190px]',
    },
    {
      desktopClass: 'lg:left-[52%] lg:top-[7%]',
      mobileClass: 'left-[23%] top-[8px]',
      rot: 7,
      depth: 24,
      amp: 10,
      speed: 0.6,
      phase: 1.5,
      sizeClass: 'w-[90px] h-[132px] sm:w-[126px] sm:h-[156px] lg:w-[158px] lg:h-[196px]',
    },
    {
      desktopClass: 'lg:left-[69%] lg:top-[18%]',
      mobileClass: 'left-[50%] top-[24px]',
      rot: 10,
      depth: 20,
      amp: 7,
      speed: 0.82,
      phase: 2.8,
      sizeClass: 'w-[86px] h-[120px] sm:w-[118px] sm:h-[146px] lg:w-[146px] lg:h-[182px]',
    },
    {
      desktopClass: 'lg:left-[44%] lg:top-[46%]',
      mobileClass: 'right-[0%] top-[12px]',
      rot: -5,
      depth: 13,
      amp: 9,
      speed: 0.76,
      phase: 3.9,
      sizeClass: 'w-[86px] h-[132px] sm:w-[120px] sm:h-[148px] lg:w-[148px] lg:h-[184px]',
    },
  ],
};

interface ParticleSpec {
  id: string;
  className: string;
  size: number;
  kind: 'pearl' | 'sparkle' | 'petal';
  depth: number;
  phase: number;
  layer: 'back' | 'front';
  rot: number;
}

const PARTICLES: ParticleSpec[] = [
  { id: 'pt1', className: 'left-[31%] top-[24%]', size: 13, kind: 'pearl', depth: 12, phase: 0.4, layer: 'back', rot: 0 },
  { id: 'pt2', className: 'left-[48%] top-[16%]', size: 22, kind: 'petal', depth: 10, phase: 1.2, layer: 'back', rot: -25 },
  { id: 'pt3', className: 'right-[28%] top-[10%]', size: 15, kind: 'pearl', depth: 14, phase: 2.1, layer: 'back', rot: 0 },
  { id: 'pt4', className: 'left-[62%] top-[42%]', size: 18, kind: 'petal', depth: 11, phase: 2.9, layer: 'back', rot: 35 },
  { id: 'pt5', className: 'right-[14%] top-[26%]', size: 20, kind: 'sparkle', depth: 16, phase: 3.8, layer: 'back', rot: 12 },
  { id: 'pt6', className: 'left-[38%] bottom-[24%]', size: 12, kind: 'pearl', depth: 13, phase: 4.5, layer: 'back', rot: 0 },
  { id: 'pt7', className: 'left-[42%] top-[32%]', size: 19, kind: 'sparkle', depth: 26, phase: 0.8, layer: 'front', rot: 0 },
  { id: 'pt8', className: 'left-[58%] top-[26%]', size: 11, kind: 'pearl', depth: 28, phase: 1.7, layer: 'front', rot: 0 },
  { id: 'pt9', className: 'right-[22%] top-[42%]', size: 24, kind: 'petal', depth: 30, phase: 2.5, layer: 'front', rot: -18 },
  { id: 'pt10', className: 'left-[34%] top-[52%]', size: 16, kind: 'petal', depth: 24, phase: 3.3, layer: 'front', rot: 48 },
  { id: 'pt11', className: 'right-[9%] top-[18%]', size: 16, kind: 'sparkle', depth: 32, phase: 4.1, layer: 'front', rot: 0 },
  { id: 'pt12', className: 'left-[52%] bottom-[18%]', size: 10, kind: 'pearl', depth: 22, phase: 5.2, layer: 'front', rot: 0 },
];

export function NecessaireSection() {
  const { products, addToCart } = useLuminaStore();
  const { intensity } = useMotionEnabled();

  const [activeIndex, setActiveIndex] = useState(0); // Inicia sempre em "Skincare" (01 / 04)
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const floodRef = useRef<HTMLDivElement>(null);
  const bagRef = useRef<HTMLButtonElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const mouthRef = useRef<HTMLSpanElement>(null);
  const sealRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const itemOuterRefs = useRef<Array<HTMLDivElement | null>>([]);
  const itemFloatRefs = useRef<Array<HTMLDivElement | null>>([]);
  const particleOuterRefs = useRef<Array<HTMLDivElement | null>>([]);
  const particleFloatRefs = useRef<Array<HTMLDivElement | null>>([]);

  const busyRef = useRef(false);
  const firstBurstDoneRef = useRef(false);
  const activeCat = CATEGORIES[activeIndex];

  const categoryProducts = useMemo<Product[]>(() => {
    const active = products.filter((p) => p.isActive);
    return active.filter((p) => p.necessaireGroup === activeCat.id).slice(0, 4);
  }, [products, activeCat.id]);

  const slots = SLOTS_BY_COUNT[categoryProducts.length >= 4 ? 4 : 3];

  const getDeltaToMouth = useCallback((el: HTMLElement | null) => {
    const mouth = mouthRef.current;
    if (!el || !mouth) return { dx: 180, dy: 220 };
    const rEl = el.getBoundingClientRect();
    const rMouth = mouth.getBoundingClientRect();
    return {
      dx: rMouth.left + rMouth.width / 2 - (rEl.left + rEl.width / 2),
      dy: rMouth.top + rMouth.height / 2 - (rEl.top + rEl.height / 2),
    };
  }, []);

  // Burst-in fiel à engenharia Cluley
  const playBurstIn = useCallback(() => {
    const lid = lidRef.current;
    const seal = sealRef.current;
    const letters = headlineRef.current?.querySelectorAll<HTMLElement>('.nec-ch') ?? [];
    const items = itemOuterRefs.current
      .slice(0, categoryProducts.length)
      .filter((el): el is HTMLDivElement => el !== null && el.isConnected);
    const particles = particleOuterRefs.current.filter(
      (el): el is HTMLDivElement => el !== null && el.isConnected
    );

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    if (lid) {
      tl.fromTo(
        lid,
        { rotation: -26, y: 18, transformOrigin: '16% 88%' },
        { rotation: 0, y: 0, duration: 0.82, ease: 'back.out(1.6)' },
        0
      );
    }

    items.forEach((el, i) => {
      const { dx, dy } = getDeltaToMouth(el);
      const slotRot = slots[i]?.rot ?? 0;
      tl.fromTo(
        el,
        {
          x: dx,
          y: dy,
          scale: 0.24,
          rotation: -135 - i * 26,
          opacity: 0,
        },
        {
          x: 0,
          y: 0,
          scale: 1,
          rotation: slotRot,
          opacity: 1,
          duration: 0.88 + i * 0.05,
          ease: 'back.out(1.35)',
        },
        0.08 + i * 0.055
      );
    });

    particles.forEach((el, i) => {
      const baseRot = PARTICLES[i]?.rot ?? 0;
      tl.fromTo(
        el,
        { scale: 0, rotation: baseRot - 140, opacity: 0 },
        {
          scale: 1,
          rotation: baseRot,
          opacity: 1,
          duration: 0.72,
          ease: 'back.out(2)',
        },
        0.18 + i * 0.035
      );
    });

    if (letters.length > 0) {
      tl.fromTo(
        letters,
        { yPercent: 115, rotation: 9 },
        {
          yPercent: 0,
          rotation: 0,
          duration: 0.78,
          stagger: 0.032,
          ease: 'power4.out',
        },
        0.06
      );
    }

    if (seal) {
      tl.fromTo(
        seal,
        { scale: 0, rotation: -170 },
        { scale: 1, rotation: 0, duration: 0.75, ease: 'back.out(2.1)' },
        0.34
      );
    }
  }, [categoryProducts.length, getDeltaToMouth, slots]);

  // Gatilho suave assim que a seção entra na tela (sem esconder conteúdo antes)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: 'top 92%',
      once: true,
      onEnter: () => {
        if (firstBurstDoneRef.current) return;
        firstBurstDoneRef.current = true;
        playBurstIn();
      },
    });

    return () => {
      trigger.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Troca completa: Pull-back → Color Flood + Giro/Pulso → Burst-in
  const switchCategory = useCallback(
    (nextIdx: number) => {
      if (nextIdx === activeIndex || busyRef.current) return;
      firstBurstDoneRef.current = true;
      setHoveredProductId(null);

      const section = sectionRef.current;
      const flood = floodRef.current;
      const bag = bagRef.current;
      const lid = lidRef.current;
      const seal = sealRef.current;
      const mouth = mouthRef.current;
      const nextCat = CATEGORIES[nextIdx];

      if (!section || !flood || !mouth) {
        setActiveIndex(nextIdx);
        return;
      }

      busyRef.current = true;

      const items = itemOuterRefs.current
        .slice(0, categoryProducts.length)
        .filter((el): el is HTMLDivElement => el !== null && el.isConnected);
      const particles = particleOuterRefs.current.filter(
        (el): el is HTMLDivElement => el !== null && el.isConnected
      );
      const letters = headlineRef.current?.querySelectorAll<HTMLElement>('.nec-ch') ?? [];

      // 1) PULL-BACK
      const pullTl = gsap.timeline({
        onComplete: () => {
          // 2) COLOR FLOOD + GIRO/PULSO DA NÉCESSAIRE
          const secRect = section.getBoundingClientRect();
          const mouthRect = mouth.getBoundingClientRect();
          const originX = mouthRect.left + mouthRect.width / 2 - secRect.left;
          const originY = mouthRect.top + mouthRect.height / 2 - secRect.top;
          const maxR =
            Math.hypot(
              Math.max(originX, secRect.width - originX),
              Math.max(originY, secRect.height - originY)
            ) + 48;

          flood.style.background = `radial-gradient(120% 120% at 10% 0%, ${nextCat.c1} 0%, ${nextCat.c2} 82%)`;
          flood.style.opacity = '1';

          const floodState = { r: 0 };
          gsap.to(floodState, {
            r: maxR,
            duration: 0.85,
            ease: 'power2.inOut',
            onUpdate: () => {
              flood.style.clipPath = `circle(${floodState.r.toFixed(1)}px at ${originX.toFixed(1)}px ${originY.toFixed(1)}px)`;
            },
            onComplete: () => {
              section.style.background = `radial-gradient(120% 120% at 10% 0%, ${nextCat.c1} 0%, ${nextCat.c2} 82%)`;
              flood.style.opacity = '0';
              flood.style.clipPath = 'circle(0px at 50% 50%)';
              busyRef.current = false;
            },
          });

          if (bag) {
            gsap
              .timeline()
              .to(bag, { scale: 0.94, rotation: -8, duration: 0.28, ease: 'power2.in' })
              .to(bag, { scale: 1, rotation: 0, duration: 0.42, ease: 'back.out(1.6)' });
          }

          window.setTimeout(() => {
            setActiveIndex(nextIdx);
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                playBurstIn();
              });
            });
          }, 270);
        },
      });

      items.forEach((el, i) => {
        const { dx, dy } = getDeltaToMouth(el);
        const reverseDelay = (items.length - 1 - i) * 0.025;
        pullTl.to(
          el,
          {
            x: dx,
            y: dy,
            scale: 0.24,
            rotation: 130,
            opacity: 0,
            duration: 0.42,
            ease: 'power2.in',
          },
          reverseDelay
        );
      });

      if (particles.length > 0) {
        pullTl.to(
          particles,
          { scale: 0, opacity: 0, duration: 0.28, ease: 'power2.in' },
          0
        );
      }

      if (letters.length > 0) {
        pullTl.to(
          letters,
          {
            yPercent: -115,
            rotation: -6,
            duration: 0.38,
            stagger: 0.018,
            ease: 'power3.in',
          },
          0
        );
      }

      if (seal) {
        pullTl.to(seal, { scale: 0, rotation: 155, duration: 0.32, ease: 'power2.in' }, 0);
      }

      if (lid) {
        pullTl.to(
          lid,
          { rotation: -26, y: 18, transformOrigin: '16% 88%', duration: 0.38, ease: 'power3.inOut' },
          0.08
        );
      }
    },
    [activeIndex, categoryProducts.length, getDeltaToMouth, playBurstIn]
  );

  // Loop rAF separado para flutuação contínua + parallax leve
  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let mx = 0;
    let my = 0;
    let tx = 0;
    let ty = 0;

    const onMove = (e: PointerEvent) => {
      const rect = sectionRef.current?.getBoundingClientRect();
      if (!rect) return;
      tx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      ty = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    };

    const onLeave = () => {
      tx = 0;
      ty = 0;
    };

    const sec = sectionRef.current;
    if (finePointer) {
      sec?.addEventListener('pointermove', onMove, { passive: true });
      sec?.addEventListener('pointerleave', onLeave, { passive: true });
    }

    const t0 = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      const t = (now - t0) / 1000;

      itemFloatRefs.current.forEach((el, idx) => {
        if (!el) return;
        const spec = slots[idx];
        if (!spec) return;
        const a = t * spec.speed + spec.phase;
        const fx = Math.cos(a * 0.8) * spec.amp * 0.5 * intensity;
        const fy = Math.sin(a) * spec.amp * intensity;
        const rot = Math.sin(a * 0.7) * 3.5 * intensity;
        const px = finePointer ? -mx * spec.depth * 1.5 * intensity : 0;
        const py = finePointer ? -my * spec.depth * 1.1 * intensity : 0;
        el.style.transform = `translate3d(${(fx + px).toFixed(2)}px, ${(fy + py).toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      });

      particleFloatRefs.current.forEach((el, idx) => {
        if (!el) return;
        const p = PARTICLES[idx];
        if (!p) return;
        const a = t * 0.9 + p.phase;
        const fx = Math.cos(a * 0.8) * 3.5 * intensity;
        const fy = Math.sin(a) * 6.5 * intensity;
        const px = finePointer ? -mx * p.depth * 1.6 * intensity : 0;
        const py = finePointer ? -my * p.depth * 1.1 * intensity : 0;
        el.style.transform = `translate3d(${(fx + px).toFixed(2)}px, ${(fy + py).toFixed(2)}px, 0)`;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (finePointer) {
        sec?.removeEventListener('pointermove', onMove);
        sec?.removeEventListener('pointerleave', onLeave);
      }
    };
  }, [intensity, slots]);

  // Letras elásticas no título inclinado (igual ao Cluley)
  const handleLetterHover = (e: React.MouseEvent<HTMLSpanElement>) => {
    if (busyRef.current) return;
    gsap.fromTo(
      e.currentTarget,
      { scaleY: 0.78, scaleX: 1.12, transformOrigin: '50% 100%' },
      {
        scaleY: 1,
        scaleX: 1,
        duration: 0.9,
        ease: 'elastic.out(1, 0.35)',
        overwrite: 'auto',
      }
    );
  };

  // Clicar na nécessaire balança ela e faz os produtos darem um pulinho
  const handleBagClick = () => {
    if (busyRef.current) return;
    if (bagRef.current) {
      gsap.fromTo(
        bagRef.current,
        { rotation: -6, scale: 0.95 },
        { rotation: 0, scale: 1, duration: 0.95, ease: 'elastic.out(1.2, 0.25)' }
      );
    }
    if (lidRef.current) {
      gsap.fromTo(
        lidRef.current,
        { rotation: -14, transformOrigin: '16% 88%' },
        { rotation: 0, duration: 0.85, ease: 'elastic.out(1.1, 0.3)' }
      );
    }
    itemOuterRefs.current.slice(0, categoryProducts.length).forEach((parent, i) => {
      if (!parent || !parent.isConnected) return;
      gsap.fromTo(
        parent,
        { y: -22 - (i % 3) * 10 },
        { y: 0, duration: 1.05, delay: i * 0.025, ease: 'elastic.out(1, 0.4)' }
      );
    });
  };

  const handleQuickAdd = (product: Product, sourceEl: HTMLElement | null) => {
    const firstVariantId = product.variants[0]?.id ?? null;
    flyToBag({
      sourceEl,
      imageSrc: product.imageCutout || product.imageOriginal,
      imageAlt: product.name,
      onLand: () => {
        addToCart(product.id, firstVariantId, 1, { openDrawer: false });
      },
    });
  };

  const renderParticleGlyph = (p: ParticleSpec) => {
    if (p.kind === 'pearl') {
      return (
        <span
          style={{ width: p.size, height: p.size }}
          className="block rounded-full bg-[radial-gradient(circle_at_30%_30%,#FFFFFF_0%,#FDECEA_48%,#E8C39E_100%)] shadow-[0_6px_14px_rgba(74,37,48,0.14)]"
        />
      );
    }
    if (p.kind === 'petal') {
      return (
        <svg
          width={p.size}
          height={p.size}
          viewBox="0 0 28 28"
          fill="none"
          className="drop-shadow-[0_6px_12px_rgba(183,110,88,0.16)]"
        >
          <path
            d="M14 2 C22 7, 25 18, 14 26 C3 18, 6 7, 14 2 Z"
            fill="#FFFDF9"
            fillOpacity="0.62"
            stroke="#EFA9AD"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
        </svg>
      );
    }
    return (
      <svg
        width={p.size}
        height={p.size}
        viewBox="0 0 24 24"
        fill="none"
        className="text-pearl drop-shadow-[0_2px_8px_rgba(183,110,88,0.34)]"
      >
        <path
          d="M12 1.5L14.2 9.8L22.5 12L14.2 14.2L12 22.5L9.8 14.2L1.5 12L9.8 9.8L12 1.5Z"
          fill="currentColor"
        />
      </svg>
    );
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Monte sua nécessaire LUMINÁ"
      style={{
        background: `radial-gradient(120% 120% at 10% 0%, ${activeCat.c1} 0%, ${activeCat.c2} 82%)`,
      }}
      className="lumina-grain relative w-full overflow-x-clip overflow-y-hidden border-b border-rose-gold/15"
    >
      {/* Camada de onda circular (Color Flood) */}
      <div
        ref={floodRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] opacity-0"
        style={{ clipPath: 'circle(0px at 50% 50%)' }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-7 pb-[84px] sm:px-6 lg:min-h-[650px] lg:px-8 lg:py-12 flex flex-col justify-between">
        {/* Topo + Título inclinado com letras elásticas + Seletor de 4 categorias */}
        <div className="flex flex-col gap-3 lg:gap-4 lg:max-w-[430px] relative z-20">
          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-ink-soft">
            <Sparkles className="h-3.5 w-3.5" style={{ color: activeCat.accent }} aria-hidden="true" />
            <span>Monte sua nécessaire</span>
            <span className="h-px w-6 bg-rose-gold/45" aria-hidden="true" />
            <span className="text-plum">
              {String(activeIndex + 1).padStart(2, '0')} / {String(CATEGORIES.length).padStart(2, '0')}
            </span>
          </div>

          <div
            ref={headlineRef}
            className="select-none"
            style={{ transform: 'rotate(-7deg)', transformOrigin: 'left top' }}
          >
            <h2 className="font-serif italic font-semibold uppercase leading-[0.86] tracking-[0.02em] lg:tracking-[-0.02em] text-ink text-[54px] sm:text-[64px] lg:text-[clamp(52px,9vw,106px)]">
              {activeCat.headline.map((line, li) => (
                <span
                  key={`${activeCat.id}-${li}`}
                  className={cn(
                    'block overflow-hidden pr-[0.12em] pt-[0.06em] pb-[0.04em]',
                    li === 1 && 'ml-[0.22em]'
                  )}
                >
                  {Array.from(line).map((ch, ci) => (
                    <span
                      key={`${line}-${ci}`}
                      onMouseEnter={handleLetterHover}
                      className="nec-ch inline-block cursor-default will-change-transform"
                    >
                      {ch}
                    </span>
                  ))}
                </span>
              ))}
            </h2>
          </div>

          <p className="max-w-[310px] lg:max-w-sm text-[13px] lg:text-sm leading-[1.45] lg:leading-relaxed text-ink-soft pt-1 lg:pt-5">
            {activeCat.description}
          </p>

          <div>
            <div
              role="tablist"
              aria-label="Categorias da nécessaire"
              className="grid grid-cols-4 gap-1.5 lg:flex lg:flex-wrap lg:items-center lg:gap-2"
            >
              {CATEGORIES.map((cat, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => switchCategory(idx)}
                    className={cn(
                      'shrink-0 rounded-full px-1.5 py-2 lg:px-4 lg:py-2.5 text-[10px] sm:text-[11px] lg:text-xs font-extrabold uppercase tracking-[0.04em] lg:tracking-[0.12em] transition-all duration-300 cursor-pointer min-h-[34px] lg:min-h-[40px] truncate',
                      isSelected
                        ? 'bg-[#4A1C2B] lg:bg-plum text-pearl shadow-sm lg:lumina-shadow'
                        : 'bg-white/90 lg:bg-pearl/80 text-ink border border-white/80 lg:lumina-border-rose hover:bg-pearl'
                    )}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
            {/* Linha fina indicadora mobile */}
            <div className="relative mt-1 h-[2px] w-full overflow-hidden rounded-full bg-ink/15 lg:hidden">
              <div
                className="h-full w-1/4 rounded-full bg-[#4A1C2B] transition-transform duration-300"
                style={{ transform: `translateX(${activeIndex * 100}%)` }}
              />
            </div>
          </div>
        </div>

        {/* Palco dos produtos flutuantes + 12 partículas em profundidade + nécessaire */}
        <div className="relative mt-4 h-[350px] w-full sm:h-[420px] lg:static lg:mt-0 lg:h-0">
          {/* Partículas de fundo */}
          <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden" aria-hidden="true">
            {PARTICLES.map((p, idx) => {
              if (p.layer !== 'back') return null;
              return (
                <div
                  key={`${activeCat.id}-${p.id}`}
                  ref={(el) => {
                    particleOuterRefs.current[idx] = el;
                  }}
                  style={{ transform: `rotate(${p.rot}deg)` }}
                  className={cn('hidden md:block absolute will-change-transform', p.className)}
                >
                  <div
                    ref={(el) => {
                      particleFloatRefs.current[idx] = el;
                    }}
                  >
                    {renderParticleGlyph(p)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Produtos flutuantes da categoria */}
          {categoryProducts.map((product, idx) => {
            const spec = slots[idx] ?? slots[0];
            const isHovered = hoveredProductId === product.id;
            const outOfStock = product.stock <= 0;

            return (
              <div
                key={`${activeCat.id}-${product.id}`}
                ref={(el) => {
                  itemOuterRefs.current[idx] = el;
                }}
                style={{ transform: `rotate(${spec.rot}deg)` }}
                onMouseEnter={() => setHoveredProductId(product.id)}
                onMouseLeave={() => setHoveredProductId((curr) => (curr === product.id ? null : curr))}
                onFocus={() => setHoveredProductId(product.id)}
                onBlur={() => setHoveredProductId((curr) => (curr === product.id ? null : curr))}
                className={cn(
                  'absolute z-20 will-change-transform',
                  isHovered && 'z-40 lg:z-20',
                  spec.sizeClass,
                  spec.mobileClass,
                  spec.desktopClass
                )}
              >
                <div
                  ref={(el) => {
                    itemFloatRefs.current[idx] = el;
                  }}
                  className="relative h-full w-full will-change-transform"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setHoveredProductId((curr) => (curr === product.id ? null : product.id))
                    }
                    aria-label={`Ver detalhes rápidos de ${product.name}`}
                    className="group relative flex h-full w-full items-center justify-center cursor-pointer"
                  >
                    <img
                      src={product.imageCutout || product.imageOriginal}
                      alt={product.name}
                      draggable={false}
                      className="max-h-full max-w-full object-contain drop-shadow-[0_22px_30px_rgba(74,37,48,0.22)] transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>

                  {/* Mini-card flutuante no hover/toque */}
                  <div
                    className={cn(
                      'absolute -bottom-3 z-30 w-[204px] sm:w-[216px] translate-y-2 rounded-2xl bg-pearl/95 p-2.5 backdrop-blur-md lumina-shadow-lg lumina-border-rose transition-all duration-250 lg:left-1/2 lg:right-auto lg:-translate-x-1/2',
                      idx === 0
                        ? 'left-0 translate-x-0'
                        : idx === categoryProducts.length - 1
                          ? 'right-0 left-auto translate-x-0'
                          : 'left-1/2 -translate-x-1/2',
                      isHovered
                        ? 'opacity-100 translate-y-0 pointer-events-auto'
                        : 'opacity-0 pointer-events-none'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/produto/${product.slug}`}
                        className="min-w-0 flex-1 text-left group/link"
                      >
                        <p className="truncate text-[11px] font-bold text-ink group-hover/link:text-rose-500">
                          {product.name}
                        </p>
                        {(() => {
                          const np = getEffectivePrice(product);
                          if (!np.isOnSale) {
                            return (
                              <p className="text-xs font-extrabold text-plum whitespace-nowrap tabular-nums">
                                {formatBRL(np.currentPrice)}
                              </p>
                            );
                          }
                          return (
                            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                              <span className="text-[10px] font-semibold text-ink-soft/75 line-through whitespace-nowrap tabular-nums shrink-0">
                                {formatBRL(np.originalPrice)}
                              </span>
                              <span className="text-xs font-extrabold text-plum whitespace-nowrap tabular-nums shrink-0">
                                {formatBRL(np.currentPrice)}
                              </span>
                              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-extrabold text-pearl whitespace-nowrap tabular-nums shrink-0">
                                -{np.discountPercent}%
                              </span>
                            </div>
                          );
                        })()}
                      </Link>
                      <button
                        type="button"
                        disabled={outOfStock}
                        aria-label={`Adicionar ${product.name} à sacola`}
                        onClick={(e) => {
                          e.stopPropagation();
                          const img =
                            itemOuterRefs.current[idx]?.querySelector('img') ?? e.currentTarget;
                          handleQuickAdd(product, img);
                        }}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-plum text-pearl transition-transform hover:scale-110 hover:bg-ink disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Partículas frontais */}
          <div className="pointer-events-none absolute inset-0 z-[25] overflow-hidden" aria-hidden="true">
            {PARTICLES.map((p, idx) => {
              if (p.layer !== 'front') return null;
              return (
                <div
                  key={`${activeCat.id}-${p.id}`}
                  ref={(el) => {
                    particleOuterRefs.current[idx] = el;
                  }}
                  style={{ transform: `rotate(${p.rot}deg)` }}
                  className={cn('hidden md:block absolute will-change-transform', p.className)}
                >
                  <div
                    ref={(el) => {
                      particleFloatRefs.current[idx] = el;
                    }}
                  >
                    {renderParticleGlyph(p)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selo circular giratório */}
          <div
            ref={sealRef}
            aria-hidden="true"
            className="hidden sm:flex absolute right-4 top-[42%] z-20 h-[92px] w-[92px] items-center justify-center rounded-full bg-plum text-pearl lumina-shadow-lg lg:right-[6%] lg:top-[38%] lg:h-[104px] lg:w-[104px]"
          >
            <div className="animate-lumina-spin-slow absolute inset-1.5 rounded-full border border-dashed border-gold-light/65" />
            <div className="text-center font-serif italic text-[17px] font-semibold uppercase leading-[0.9] tracking-wider text-gold-light">
              <span className="block">{activeCat.seal[0]}</span>
              <span className="block">{activeCat.seal[1]}</span>
            </div>
          </div>

          {/* Nécessaire SVG/CSS Premium */}
          <button
            ref={bagRef}
            type="button"
            onClick={handleBagClick}
            aria-label="Agite a nécessaire LUMINÁ"
            title="Clique na nécessaire ✨"
            className="group absolute bottom-0 left-1/2 z-10 w-[265px] -translate-x-1/2 cursor-pointer select-none sm:w-[290px] lg:left-auto lg:right-[5%] lg:w-[340px] lg:translate-x-0 focus:outline-none"
          >
            <span
              ref={mouthRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[22%] h-3 w-3 -translate-x-1/2"
            />

            <div className="relative h-[158px] w-full sm:h-[195px] lg:h-[225px]">
              {/* Aba / tampa aberta separada */}
              <div
                ref={lidRef}
                className="absolute left-[6%] right-[6%] top-0 z-0 h-[64px] origin-bottom-left sm:h-[78px] lg:h-[82px]"
              >
                <svg viewBox="0 0 300 90" className="h-full w-full overflow-visible">
                  <defs>
                    <linearGradient id="lidGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FDECEA" />
                      <stop offset="100%" stopColor="#EFA9AD" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M18 82 C20 26, 72 8, 150 8 C228 8, 280 26, 282 82 Z"
                    fill="url(#lidGrad)"
                    stroke="#B76E58"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M36 78 C38 38, 84 22, 150 22 C216 22, 262 38, 264 78"
                    fill="#FFFDF9"
                    fillOpacity="0.65"
                  />
                </svg>
              </div>

              {/* Corpo da nécessaire rosa blush matelassê */}
              <div className="relative z-10 mt-[34px] h-[124px] w-full sm:mt-[44px] sm:h-[152px] lg:mt-[48px] lg:h-[172px]">
                <svg
                  viewBox="0 0 340 175"
                  className="h-full w-full drop-shadow-[0_24px_38px_rgba(74,37,48,0.22)]"
                >
                  <defs>
                    <linearGradient id="bagGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F7C7C7" />
                      <stop offset="60%" stopColor="#F1B0B5" />
                      <stop offset="100%" stopColor="#E598A0" />
                    </linearGradient>
                    <pattern
                      id="quiltPattern"
                      width="28"
                      height="28"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <path
                        d="M 28 0 L 0 0 0 28"
                        fill="none"
                        stroke="#FFFDF9"
                        strokeOpacity="0.34"
                        strokeWidth="1.2"
                      />
                    </pattern>
                    <clipPath id="bagClip">
                      <path d="M18 32 Q22 8 60 8 L280 8 Q318 8 322 32 L332 132 Q334 166 292 166 L48 166 Q6 166 8 132 Z" />
                    </clipPath>
                  </defs>

                  <ellipse cx="170" cy="14" rx="136" ry="12" fill="#4A2530" fillOpacity="0.22" />
                  <path
                    d="M18 32 Q22 8 60 8 L280 8 Q318 8 322 32 L332 132 Q334 166 292 166 L48 166 Q6 166 8 132 Z"
                    fill="url(#bagGrad)"
                    stroke="#B76E58"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="0"
                    y="0"
                    width="340"
                    height="175"
                    fill="url(#quiltPattern)"
                    clipPath="url(#bagClip)"
                  />
                  <path
                    d="M18 32 Q170 50 322 32"
                    fill="none"
                    stroke="#B76E58"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M22 32 Q170 50 318 32"
                    fill="none"
                    stroke="#E8C39E"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    strokeLinecap="round"
                  />
                  <g transform="translate(222, 41)">
                    <rect
                      x="-5"
                      y="0"
                      width="10"
                      height="18"
                      rx="5"
                      fill="#B76E58"
                      stroke="#E8C39E"
                      strokeWidth="1.2"
                    />
                    <circle cx="0" cy="24" r="6.5" fill="#FFFDF9" stroke="#E8C39E" strokeWidth="1.4" />
                  </g>
                  <rect
                    x="110"
                    y="84"
                    width="120"
                    height="40"
                    rx="20"
                    fill="#FFFDF9"
                    fillOpacity="0.92"
                    stroke="#B76E58"
                    strokeWidth="1.4"
                  />
                  <text
                    x="170"
                    y="109"
                    textAnchor="middle"
                    fill="#3B2226"
                    fontFamily="var(--font-cormorant), Georgia, serif"
                    fontSize="20"
                    fontWeight="600"
                    letterSpacing="4"
                  >
                    LUMINÁ
                  </text>
                </svg>
              </div>
            </div>
          </button>
        </div>

        {/* Resumo do kit + Rodapé discreto da seção */}
        <div className="relative z-20 mt-3 mb-1 lg:mb-0 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:mt-14">
          {(() => {
            const availableKit = categoryProducts.filter((p) => p.stock > 0);
            const kitTotal = availableKit.reduce(
              (sum, p) => sum + getEffectivePrice(p).currentPrice,
              0
            );
            const kitOriginal = availableKit.reduce(
              (sum, p) => sum + getEffectivePrice(p).originalPrice,
              0
            );
            const kitSavings = Math.max(0, Number((kitOriginal - kitTotal).toFixed(2)));
            if (availableKit.length === 0) return null;
            return (
              <div className="flex w-full items-center justify-between gap-2 rounded-full border border-white/80 bg-white/92 px-3.5 py-2 shadow-[0_8px_24px_rgba(74,28,43,0.08)] backdrop-blur-md lg:w-auto lg:flex-wrap lg:gap-x-3 lg:gap-y-2 lg:rounded-2xl lg:border-0 lg:bg-pearl/88 lg:py-2.5 lg:shadow-none lg:lumina-border-rose-soft">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-1.5 lg:gap-x-2 gap-y-0.5">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-ink-soft whitespace-nowrap">
                      Kit {activeCat.label}:
                    </span>
                    {kitSavings > 0 && (
                      <span className="text-[10px] sm:text-[11px] font-semibold text-ink-soft/75 line-through whitespace-nowrap tabular-nums shrink-0">
                        {formatBRL(kitOriginal)}
                      </span>
                    )}
                    <span className="text-[13px] sm:text-sm font-extrabold text-[#4A1C2B] lg:text-plum whitespace-nowrap tabular-nums shrink-0">
                      {formatBRL(kitTotal)}
                    </span>
                  </div>
                  {kitSavings > 0 && (
                    <p className="text-[10px] font-bold text-success whitespace-nowrap tabular-nums">
                      Você economiza {formatBRL(kitSavings)} neste kit
                    </p>
                  )}
                </div>
                <span className="h-5 w-px shrink-0 bg-ink/12 lg:hidden" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => {
                    availableKit.forEach((p) => {
                      const firstVar = p.variants[0]?.id ?? null;
                      addToCart(p.id, firstVar, 1, {
                        openDrawer: false,
                        silent: true,
                      });
                    });
                  }}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#4A1C2B] lg:bg-plum px-3 sm:px-4 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-pearl hover:bg-ink transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0 lg:hidden" aria-hidden="true" />
                  <span>Adicionar kit ({availableKit.length})</span>
                </button>
              </div>
            );
          })()}
          <span className="hidden lg:inline text-[11px] font-semibold text-ink-soft">
            Clique na nécessaire para agitar ✨
          </span>
        </div>
      </div>
    </section>
  );
}
