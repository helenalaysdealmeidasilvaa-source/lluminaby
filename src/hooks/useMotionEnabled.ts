'use client';

import { useEffect, useState } from 'react';

export interface MotionSettings {
  /** Mantém transições e coreografias essenciais sempre vivas (nunca congela o site) */
  enabled: boolean;
  /** Verdadeiro quando o usuário tem movimento completo ou override data-motion="full" */
  fullMotion: boolean;
  /** Fator de intensidade para parallax/tilt/flutuação (1 = completo, 0.35 = suave) */
  intensity: number;
  /** Autoplay só roda com movimento completo */
  allowAutoplay: boolean;
}

export function useMotionEnabled(): MotionSettings {
  const [settings, setSettings] = useState<MotionSettings>({
    enabled: true,
    fullMotion: true,
    intensity: 1,
    allowAutoplay: true,
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const compute = () => {
      const htmlOverride = document.documentElement.dataset.motion === 'full';
      const prefersReduced = mq.matches;
      const fullMotion = htmlOverride || !prefersReduced;
      setSettings({
        enabled: true,
        fullMotion,
        intensity: fullMotion ? 1 : 0.35,
        allowAutoplay: fullMotion,
      });
    };

    compute();
    mq.addEventListener('change', compute);

    const observer = new MutationObserver(compute);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });

    return () => {
      mq.removeEventListener('change', compute);
      observer.disconnect();
    };
  }, []);

  return settings;
}
