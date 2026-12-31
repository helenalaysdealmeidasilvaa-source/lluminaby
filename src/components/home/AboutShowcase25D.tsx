'use client';

import React, { useEffect, useId, useRef } from 'react';
import gsap from 'gsap';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';

interface DecorItem {
  id: string;
  kind: 'pearl' | 'sparkle';
  className: string;
  size: number;
  depth: number;
  ampY: number;
  ampX: number;
  duration: number;
  delay: number;
  baseOpacity: number;
  accent?: 'gold' | 'rose' | 'pearl';
}

const DECOR_ITEMS: DecorItem[] = [
  {
    id: 'p1',
    kind: 'pearl',
    className: 'left-[10%] top-[18%]',
    size: 16,
    depth: 22,
    ampY: 9,
    ampX: 3,
    duration: 3.4,
    delay: 0.1,
    baseOpacity: 0.92,
    accent: 'pearl',
  },
  {
    id: 's1',
    kind: 'sparkle',
    className: 'right-[14%] top-[11%]',
    size: 24,
    depth: 28,
    ampY: 11,
    ampX: -4,
    duration: 2.9,
    delay: 0.35,
    baseOpacity: 0.95,
    accent: 'gold',
  },
  {
    id: 'p2',
    kind: 'pearl',
    className: 'right-[8%] bottom-[32%]',
    size: 12,
    depth: 18,
    ampY: 8,
    ampX: -3,
    duration: 4.1,
    delay: 0.6,
    baseOpacity: 0.85,
    accent: 'rose',
  },
  {
    id: 's2',
    kind: 'sparkle',
    className: 'left-[6%] top-[46%]',
    size: 18,
    depth: 24,
    ampY: 10,
    ampX: 4,
    duration: 3.6,
    delay: 0.9,
    baseOpacity: 0.9,
    accent: 'rose',
  },
  {
    id: 'p3',
    kind: 'pearl',
    className: 'left-[22%] bottom-[13%]',
    size: 10,
    depth: 16,
    ampY: 7,
    ampX: 2,
    duration: 4.6,
    delay: 0.25,
    baseOpacity: 0.82,
    accent: 'gold',
  },
  {
    id: 's3',
    kind: 'sparkle',
    className: 'right-[24%] bottom-[14%]',
    size: 20,
    depth: 26,
    ampY: 12,
    ampX: -3,
    duration: 2.7,
    delay: 0.5,
    baseOpacity: 0.95,
    accent: 'pearl',
  },
  {
    id: 'p4',
    kind: 'pearl',
    className: 'left-[42%] top-[7%]',
    size: 9,
    depth: 15,
    ampY: 6,
    ampX: 3,
    duration: 4.8,
    delay: 1.1,
    baseOpacity: 0.88,
    accent: 'pearl',
  },
  {
    id: 's4',
    kind: 'sparkle',
    className: 'left-[30%] top-[27%]',
    size: 14,
    depth: 20,
    ampY: 8,
    ampX: -2,
    duration: 3.2,
    delay: 0.75,
    baseOpacity: 0.86,
    accent: 'gold',
  },
];

export function AboutShowcase25D() {
  const { intensity } = useMotionEnabled();
  const uid = useId().replace(/:/g, '');

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  const mainParallaxRef = useRef<HTMLDivElement>(null);
  const mainFloatRef = useRef<HTMLDivElement>(null);

  const leftParallaxRef = useRef<HTMLDivElement>(null);
  const leftFloatRef = useRef<HTMLDivElement>(null);

  const rightParallaxRef = useRef<HTMLDivElement>(null);
  const rightFloatRef = useRef<HTMLDivElement>(null);

  const decorParallaxRefs = useRef<Array<HTMLDivElement | null>>([]);
  const decorFloatRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const container = containerRef.current;
    const stage = stageRef.current;
    if (!container || !stage) return;

    const k = intensity;
    let cleanupListeners: (() => void) | undefined;

    const ctx = gsap.context(() => {
      // Flutuação contínua orgânica — camada principal + sombra sincronizada
      if (mainFloatRef.current) {
        gsap.fromTo(
          mainFloatRef.current,
          { y: 6 * k, rotation: -0.8 * k },
          {
            y: -12 * k,
            rotation: 0.8 * k,
            duration: 3.2,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
            force3D: true,
          }
        );
      }

      if (shadowRef.current) {
        gsap.fromTo(
          shadowRef.current,
          { scaleX: 1.06, opacity: 0.8 },
          {
            scaleX: 0.82,
            opacity: 0.42,
            duration: 3.2,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
            force3D: true,
          }
        );
      }

      // Produto secundário esquerdo (atrás)
      if (leftFloatRef.current) {
        gsap.fromTo(
          leftFloatRef.current,
          { y: -7 * k, rotation: -12 - 1.6 * k },
          {
            y: 9 * k,
            rotation: -12 + 1.6 * k,
            duration: 3.9,
            delay: 0.25,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
            force3D: true,
          }
        );
      }

      // Produto secundário direito (atrás)
      if (rightFloatRef.current) {
        gsap.fromTo(
          rightFloatRef.current,
          { y: 8 * k, rotation: 10 + 1.8 * k },
          {
            y: -9 * k,
            rotation: 10 - 1.8 * k,
            duration: 4.3,
            delay: 0.45,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
            force3D: true,
          }
        );
      }

      // Respiração suave da aura radial
      if (auraRef.current) {
        gsap.fromTo(
          auraRef.current,
          { scale: 0.96, opacity: 0.72 },
          {
            scale: 1.05,
            opacity: 0.92,
            duration: 4.6,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
            force3D: true,
          }
        );
      }

      // Pérolas e brilhos 4 pontas em ritmos distintos
      DECOR_ITEMS.forEach((item, index) => {
        const el = decorFloatRefs.current[index];
        if (!el) return;

        if (item.kind === 'sparkle') {
          gsap.fromTo(
            el,
            {
              y: item.ampY * 0.55 * k,
              x: -item.ampX * 0.5 * k,
              scale: 0.86,
              rotation: -8 * k,
              opacity: item.baseOpacity * 0.55,
            },
            {
              y: -item.ampY * 0.55 * k,
              x: item.ampX * 0.5 * k,
              scale: 1.08,
              rotation: 12 * k,
              opacity: item.baseOpacity,
              duration: item.duration,
              delay: item.delay,
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
              force3D: true,
            }
          );
        } else {
          gsap.fromTo(
            el,
            {
              y: item.ampY * 0.6 * k,
              x: -item.ampX * 0.5 * k,
              opacity: item.baseOpacity * 0.8,
            },
            {
              y: -item.ampY * 0.6 * k,
              x: item.ampX * 0.5 * k,
              opacity: item.baseOpacity,
              duration: item.duration,
              delay: item.delay,
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
              force3D: true,
            }
          );
        }
      });

      // Tilt + Parallax 2.5D no desktop (pointer: fine)
      const isFinePointer = window.matchMedia('(pointer: fine)').matches;
      if (isFinePointer) {
        const quickOpts = { duration: 0.55, ease: 'power3.out', force3D: true };

        const stageRotX = gsap.quickTo(stage, 'rotateX', quickOpts);
        const stageRotY = gsap.quickTo(stage, 'rotateY', quickOpts);

        const auraX = auraRef.current ? gsap.quickTo(auraRef.current, 'x', quickOpts) : null;
        const auraY = auraRef.current ? gsap.quickTo(auraRef.current, 'y', quickOpts) : null;

        const mainX = mainParallaxRef.current
          ? gsap.quickTo(mainParallaxRef.current, 'x', quickOpts)
          : null;
        const mainY = mainParallaxRef.current
          ? gsap.quickTo(mainParallaxRef.current, 'y', quickOpts)
          : null;

        const leftX = leftParallaxRef.current
          ? gsap.quickTo(leftParallaxRef.current, 'x', quickOpts)
          : null;
        const leftY = leftParallaxRef.current
          ? gsap.quickTo(leftParallaxRef.current, 'y', quickOpts)
          : null;

        const rightX = rightParallaxRef.current
          ? gsap.quickTo(rightParallaxRef.current, 'x', quickOpts)
          : null;
        const rightY = rightParallaxRef.current
          ? gsap.quickTo(rightParallaxRef.current, 'y', quickOpts)
          : null;

        const shadowX = shadowRef.current
          ? gsap.quickTo(shadowRef.current, 'x', quickOpts)
          : null;

        const decorSetters = DECOR_ITEMS.map((item, index) => {
          const el = decorParallaxRefs.current[index];
          if (!el) return null;
          return {
            depth: item.depth,
            x: gsap.quickTo(el, 'x', quickOpts),
            y: gsap.quickTo(el, 'y', quickOpts),
          };
        });

        const handleMouseMove = (event: MouseEvent) => {
          const rect = container.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;

          const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
          const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
          const clampedX = Math.max(-1, Math.min(1, nx));
          const clampedY = Math.max(-1, Math.min(1, ny));

          stageRotX(-clampedY * 8 * k);
          stageRotY(clampedX * 10 * k);

          auraX?.(clampedX * -10 * k);
          auraY?.(clampedY * -10 * k);

          mainX?.(clampedX * 18 * k);
          mainY?.(clampedY * 14 * k);

          shadowX?.(clampedX * 12 * k);

          leftX?.(clampedX * -16 * k);
          leftY?.(clampedY * -12 * k);

          rightX?.(clampedX * -20 * k);
          rightY?.(clampedY * -14 * k);

          decorSetters.forEach((setter) => {
            if (!setter) return;
            setter.x(clampedX * setter.depth * k);
            setter.y(clampedY * setter.depth * 0.85 * k);
          });
        };

        const handleMouseLeave = () => {
          stageRotX(0);
          stageRotY(0);
          auraX?.(0);
          auraY?.(0);
          mainX?.(0);
          mainY?.(0);
          shadowX?.(0);
          leftX?.(0);
          leftY?.(0);
          rightX?.(0);
          rightY?.(0);
          decorSetters.forEach((setter) => {
            if (!setter) return;
            setter.x(0);
            setter.y(0);
          });
        };

        container.addEventListener('mousemove', handleMouseMove, { passive: true });
        container.addEventListener('mouseleave', handleMouseLeave);

        cleanupListeners = () => {
          container.removeEventListener('mousemove', handleMouseMove);
          container.removeEventListener('mouseleave', handleMouseLeave);
        };
      }
    }, containerRef);

    return () => {
      cleanupListeners?.();
      ctx.revert();
    };
  }, [intensity]);

  return (
    <div
      ref={containerRef}
      style={{ perspective: '1200px' }}
      className="relative mx-auto flex h-[380px] w-full max-w-[440px] select-none items-center justify-center sm:h-[440px] lg:h-[480px]"
    >
      {/* Aura radial difusa direto sobre o fundo da página */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-[8%] rounded-full blur-2xl will-change-transform"
        style={{
          background:
            'radial-gradient(circle at 46% 44%, var(--gold-light) 0%, var(--blush-200) 42%, transparent 72%)',
        }}
      />

      {/* Palco 3D inclinável com GSAP */}
      <div
        ref={stageRef}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative h-full w-full will-change-transform"
      >
        {/* Elementos decorativos SVG (pérolas + brilhos 4 pontas) */}
        {DECOR_ITEMS.map((item, idx) => {
          const gradId = `lumina-pearl-${uid}-${item.id}`;
          return (
            <div
              key={item.id}
              ref={(el) => {
                decorParallaxRefs.current[idx] = el;
              }}
              aria-hidden="true"
              className={`pointer-events-none absolute will-change-transform ${item.className} ${
                item.kind === 'sparkle' ? 'z-30' : 'z-10'
              }`}
            >
              <div
                ref={(el) => {
                  decorFloatRefs.current[idx] = el;
                }}
                className="will-change-transform"
              >
                {item.kind === 'pearl' ? (
                  <svg
                    width={item.size}
                    height={item.size}
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <defs>
                      <radialGradient id={gradId} cx="35%" cy="32%" r="68%">
                        <stop offset="0%" stopColor="var(--pearl)" />
                        <stop
                          offset="55%"
                          stopColor={
                            item.accent === 'gold'
                              ? 'var(--gold-light)'
                              : item.accent === 'rose'
                                ? 'var(--blush-300)'
                                : 'var(--blush-200)'
                          }
                        />
                        <stop
                          offset="100%"
                          stopColor={
                            item.accent === 'gold'
                              ? 'var(--rose-gold)'
                              : 'var(--blush-300)'
                          }
                          stopOpacity="0.82"
                        />
                      </radialGradient>
                    </defs>
                    <circle cx="12" cy="12" r="10.5" fill={`url(#${gradId})`} />
                    <circle cx="8.5" cy="8.2" r="2.6" fill="var(--pearl)" opacity="0.8" />
                  </svg>
                ) : (
                  <svg
                    width={item.size}
                    height={item.size}
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <path
                      d="M12 1.5C12.7 7.6 16.4 11.3 22.5 12C16.4 12.7 12.7 16.4 12 22.5C11.3 16.4 7.6 12.7 1.5 12C7.6 11.3 11.3 7.6 12 1.5Z"
                      fill={
                        item.accent === 'gold'
                          ? 'var(--gold-light)'
                          : item.accent === 'rose'
                            ? 'var(--rose-gold)'
                            : 'var(--pearl)'
                      }
                      opacity={item.accent === 'rose' ? 0.65 : 0.92}
                    />
                  </svg>
                )}
              </div>
            </div>
          );
        })}

        {/* Produto secundário esquerdo (atrás) */}
        <div
          ref={leftParallaxRef}
          className="pointer-events-none absolute bottom-[16%] left-[4%] z-10 w-[108px] will-change-transform sm:left-[6%] sm:w-[132px]"
        >
          <div ref={leftFloatRef} className="will-change-transform">
            <img
              src="/produtos/recortados/05-iluminador-bastao-vivai-baby.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="h-auto w-full object-contain opacity-95 drop-shadow-[0_18px_22px_rgba(74,37,48,0.16)]"
            />
          </div>
        </div>

        {/* Produto secundário direito (atrás) */}
        <div
          ref={rightParallaxRef}
          className="pointer-events-none absolute right-[4%] top-[16%] z-10 w-[116px] will-change-transform sm:right-[6%] sm:w-[140px]"
        >
          <div ref={rightFloatRef} className="will-change-transform">
            <img
              src="/produtos/recortados/09-primer-glass-smooth-blur-ruby-rose.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="h-auto w-full object-contain opacity-95 drop-shadow-[0_18px_22px_rgba(74,37,48,0.16)]"
            />
          </div>
        </div>

        {/* Sombra elíptica difusa no chão sincronizada com o produto principal */}
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[8%] left-1/2 z-10 h-6 w-[46%] -translate-x-1/2 rounded-full blur-md will-change-transform sm:h-7"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(74, 37, 48, 0.22) 0%, rgba(74, 37, 48, 0.08) 48%, transparent 74%)',
          }}
        />

        {/* Produto principal em destaque (frente) */}
        <div
          ref={mainParallaxRef}
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center will-change-transform"
        >
          <div
            ref={mainFloatRef}
            className="w-[185px] will-change-transform sm:w-[225px] lg:w-[245px]"
          >
            <img
              src="/produtos/recortados/11-liphoney-franciny-ehlke.png"
              alt="Curadoria de beleza e brilho da LUMINÁ Beauty & Accessories"
              draggable={false}
              className="h-auto w-full object-contain drop-shadow-[0_26px_32px_rgba(74,37,48,0.22)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
