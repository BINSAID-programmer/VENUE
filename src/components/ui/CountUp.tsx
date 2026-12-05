import React, { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  value: number;
  /** Animation length in milliseconds. */
  duration?: number;
}

const prefersReducedMotion = (): boolean => {
  try {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/**
 * Shows a whole number that counts up from its previous value to the new one.
 * Shows the final value straight away when the device asks for reduced motion.
 */
export const CountUp: React.FC<CountUpProps> = ({ value, duration = 700 }) => {
  const target = Number.isFinite(value) ? value : 0;
  const [shown, setShown] = useState(prefersReducedMotion() ? target : 0);
  const fromRef = useRef(shown);

  useEffect(() => {
    if (prefersReducedMotion() || fromRef.current === target) {
      fromRef.current = target;
      setShown(target);
      return;
    }
    const from = fromRef.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(from + (target - from) * eased);
      fromRef.current = current;
      setShown(current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return <>{shown}</>;
};
