'use client';

export interface FlyToBagOptions {
  sourceEl: HTMLElement | null;
  imageSrc: string;
  imageAlt?: string;
  targetSelector?: string;
  onLand?: () => void;
}

/**
 * Clona a imagem PNG recortada do produto e a anima em uma curva Bézier quadrática
 * (arco para cima de -160px) até o ícone da sacola no Header (#header-bag-target).
 * Ao pousar, aplica squash-and-stretch no alvo e dispara `onLand`.
 */
export function flyToBag({
  sourceEl,
  imageSrc,
  imageAlt = '',
  targetSelector = '#header-bag-target',
  onLand,
}: FlyToBagOptions): void {
  if (typeof window === 'undefined') {
    onLand?.();
    return;
  }

  const forceFullMotion = document.documentElement.dataset.motion === 'full';
  const reducedMotion =
    !forceFullMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targetEl = document.querySelector<HTMLElement>(targetSelector);

  if (reducedMotion || !sourceEl || !targetEl || !imageSrc) {
    onLand?.();
    return;
  }

  const srcRect = sourceEl.getBoundingClientRect();
  const targetRect = targetEl.getBoundingClientRect();

  // Dimensão visual elegante para o clone durante o voo
  const maxDim = 210;
  const rawW = Math.max(48, srcRect.width);
  const rawH = Math.max(48, srcRect.height);
  const ratio = Math.min(1, maxDim / Math.max(rawW, rawH));
  const flyerW = rawW * ratio;
  const flyerH = rawH * ratio;

  const flyer = document.createElement('div');
  flyer.style.position = 'fixed';
  flyer.style.left = '0';
  flyer.style.top = '0';
  flyer.style.width = `${flyerW}px`;
  flyer.style.height = `${flyerH}px`;
  flyer.style.pointerEvents = 'none';
  flyer.style.zIndex = '95';
  flyer.style.willChange = 'transform, opacity';
  flyer.style.transformOrigin = 'center center';

  const img = document.createElement('img');
  img.src = imageSrc;
  img.alt = imageAlt;
  img.style.width = '100%';
  img.style.height = '100%';
  img.style.objectFit = 'contain';
  img.style.filter = 'drop-shadow(0 16px 24px rgba(74, 37, 48, 0.22))';
  flyer.appendChild(img);

  document.body.appendChild(flyer);

  // Centros de partida e chegada
  const x0 = srcRect.left + srcRect.width / 2 - flyerW / 2;
  const y0 = srcRect.top + srcRect.height / 2 - flyerH / 2;
  const x1 = targetRect.left + targetRect.width / 2 - flyerW / 2;
  const y1 = targetRect.top + targetRect.height / 2 - flyerH / 2;

  // Ponto de controle Bézier com arco para cima (-160px)
  const cx = (x0 + x1) / 2 + (x1 - x0) * 0.1;
  const cy = Math.min(y0, y1) - 160;

  const keyframes: Keyframe[] = [];
  const steps = 16;
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    const scale = 1 - 0.9 * t; // até scale(0.1)
    const rotate = -18 * t; // até -18deg
    keyframes.push({
      transform: `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(2)}deg)`,
      opacity: t > 0.92 ? 0 : 1,
    });
  }

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    flyer.remove();

    // Squash-and-stretch no ícone da sacola ao chegar
    targetEl.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.28, 0.8)' },
        { transform: 'scale(0.9, 1.1)' },
        { transform: 'scale(1)' },
      ],
      { duration: 520, easing: 'ease-out' }
    );

    onLand?.();
  };

  if (typeof flyer.animate === 'function') {
    const anim = flyer.animate(keyframes, {
      duration: 950,
      easing: 'cubic-bezier(0.45, 0, 0.35, 1)',
      fill: 'forwards',
    });
    anim.onfinish = finish;
    anim.oncancel = finish;
    // Failsafe caso a aba seja suspensa durante o voo
    window.setTimeout(finish, 1150);
  } else {
    finish();
  }
}
