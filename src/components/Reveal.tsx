import React, { useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Generous viewport config so scroll reveals trigger reliably across every viewport size
const VIEWPORT_CONFIG = {
  once: true,
  amount: 'some' as const,
  margin: '60px 0px -12px 0px',
};

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
  immediate?: boolean;
}

/**
 * Reliable scroll & mount reveal calibrated for mobile, tablet, laptop, and desktop viewports.
 */
export function Reveal({
  children,
  delay = 0,
  className = '',
  y = 16,
  immediate = false,
}: RevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.58, delay, ease: EDITORIAL_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_CONFIG}
      transition={{ duration: 0.56, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface TextMaskRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  immediate?: boolean;
}

/**
 * Masked architectural display typography rise with clean overflow clearance.
 */
export function TextMaskReveal({
  children,
  delay = 0,
  className = '',
  immediate = false,
}: TextMaskRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={`overflow-hidden pb-1 -mb-1 ${className}`}>
      {immediate ? (
        <motion.div
          initial={{ y: '85%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 0.64, delay, ease: EDITORIAL_EASE }}
        >
          {children}
        </motion.div>
      ) : (
        <motion.div
          initial={{ y: '85%', opacity: 0 }}
          whileInView={{ y: '0%', opacity: 1 }}
          viewport={VIEWPORT_CONFIG}
          transition={{ duration: 0.62, delay, ease: EDITORIAL_EASE }}
        >
          {children}
        </motion.div>
      )}
    </div>
  );
}

interface HairlineDrawProps {
  delay?: number;
  className?: string;
  immediate?: boolean;
}

/**
 * Architectural horizontal hairline rule that draws smoothly from left to right.
 */
export function HairlineDraw({
  delay = 0,
  className = 'bg-[#26201B]/15',
  immediate = false,
}: HairlineDrawProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div aria-hidden="true" className={`h-px w-full ${className}`} />;
  }

  return immediate ? (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 0.72, delay, ease: EDITORIAL_EASE }}
      className={`h-px w-full origin-left ${className}`}
    />
  ) : (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={VIEWPORT_CONFIG}
      transition={{ duration: 0.72, delay, ease: EDITORIAL_EASE }}
      className={`h-px w-full origin-left ${className}`}
    />
  );
}

interface CurtainRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  direction?: 'up' | 'left';
  immediate?: boolean;
}

/**
 * Editorial photographic reveal calibrated to trigger smoothly and never clip or stall on short viewports.
 */
export function CurtainReveal({
  children,
  delay = 0,
  className = '',
  direction = 'up',
  immediate = false,
}: CurtainRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const initialClip =
    direction === 'left' ? 'inset(0% 14% 0% 0%)' : 'inset(6% 0% 0% 0%)';

  if (immediate) {
    return (
      <motion.div
        initial={{ clipPath: initialClip, opacity: 0.2, scale: 1.03 }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, scale: 1 }}
        transition={{ duration: 0.68, delay, ease: EDITORIAL_EASE }}
        className={`will-change-transform ${className}`}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ clipPath: initialClip, opacity: 0.2, scale: 1.03 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, scale: 1 }}
      viewport={VIEWPORT_CONFIG}
      transition={{ duration: 0.66, delay, ease: EDITORIAL_EASE }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface ParallaxFrameProps {
  children: React.ReactNode;
  className?: string;
  offset?: number;
}

/**
 * Subtle scroll-linked parallax container (compositor transform only) with edge-safe scaling.
 */
export function ParallaxFrame({ children, className = '', offset = 14 }: ParallaxFrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <motion.div style={{ y }} className="w-full h-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

interface InteractiveCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

/**
 * Understated, tactile editorial surface response (crisp architectural lift without artificial glow).
 */
export function InteractiveCard({ children, className = '', onClick }: InteractiveCardProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      onClick={onClick}
      whileHover={prefersReduced ? undefined : { y: -2 }}
      transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
      className={`relative ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Ultra-thin 1.5px warm caramel scroll progress bar integrated cleanly into header bottom edge.
 */
export function ScrollProgressRule() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#9E7B56] origin-left pointer-events-none"
    />
  );
}
