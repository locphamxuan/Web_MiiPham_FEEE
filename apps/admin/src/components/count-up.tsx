'use client';
import { useEffect, useRef, useState } from 'react';

const DURATION = 900;

/** Number that counts to its new value. Jumps straight there when the user prefers reduced motion. */
export function CountUp({ value, format }: Readonly<{ value: number; format: (n: number) => string }>) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DURATION;
    let frame = 0;
    const tick = (now: number) => {
      const progress = duration ? Math.min(1, Math.max(0, now - start) / duration) : 1;
      const eased = 1 - (1 - progress) ** 4;
      from.current = Math.round(origin + (value - origin) * eased);
      setShown(from.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{format(shown)}</>;
}
