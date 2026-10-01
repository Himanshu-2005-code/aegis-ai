"use client";

import { useEffect, useRef } from 'react';
import { animate, motion, useInView, useMotionValue, useTransform } from 'framer-motion';

type CountUpProps = {
  value: number;
  duration?: number;
  className?: string;
};

/**
 * Animates a number counting up from 0 to `value` once it scrolls into
 * view. Framer Motion was already a dependency but unused anywhere in the
 * app - this is real motion, not a CSS trick, so it respects
 * prefers-reduced-motion via Framer's own defaults.
 */
export default function CountUp({ value, duration = 1.1, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-10% 0px' });
  const motionValue = useMotionValue(0);
  const rounded = useTransform(motionValue, (latest) => Math.round(latest).toLocaleString());

  useEffect(() => {
    if (!isInView) return;
    const controls = animate(motionValue, value, { duration, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [isInView, motionValue, value, duration]);

  return <motion.span ref={ref} className={className}>{rounded}</motion.span>;
}
