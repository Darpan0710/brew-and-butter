import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface IconProps {
  className?: string;
}

const SPRING = { type: 'spring' as const, stiffness: 380, damping: 22 };
const SOFT_SPRING = { type: 'spring' as const, stiffness: 280, damping: 20 };

/**
 * Watermelon UI-inspired tactile micro-animated icon library.
 * Uniform 1.65px architectural strokes, playful spring micro-physics on hover/mount,
 * and full prefers-reduced-motion compliance across the entire application.
 */

export function AnimatedMenuToggleIcon({
  open,
  className = 'w-5 h-5',
}: IconProps & { open: boolean }) {
  const prefersReduced = useReducedMotion();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <motion.line
        x1="3.5"
        x2="20.5"
        y1={8.5}
        y2={8.5}
        initial={false}
        animate={open ? { y1: 12, y2: 12, rotate: 45 } : { y1: 8.5, y2: 8.5, rotate: 0 }}
        style={{ originX: '12px', originY: '12px' }}
        transition={prefersReduced ? { duration: 0 } : SPRING}
      />
      <motion.line
        x1="3.5"
        x2="20.5"
        y1={15.5}
        y2={15.5}
        initial={false}
        animate={open ? { y1: 12, y2: 12, rotate: -45 } : { y1: 15.5, y2: 15.5, rotate: 0 }}
        style={{ originX: '12px', originY: '12px' }}
        transition={prefersReduced ? { duration: 0 } : SPRING}
      />
    </svg>
  );
}

export function AnimatedMenuIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <motion.path
        d="M4 7h16"
        variants={{ rest: { x: 0 }, hover: { x: 1.5 } }}
        transition={SPRING}
      />
      <motion.path
        d="M4 12h16"
        variants={{ rest: { x: 0 }, hover: { x: -1.5 } }}
        transition={SPRING}
      />
      <motion.path
        d="M4 17h16"
        variants={{ rest: { x: 0 }, hover: { x: 1.5 } }}
        transition={SPRING}
      />
    </motion.svg>
  );
}

export function AnimatedCloseIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { rotate: 90, scale: 1.05 }}
      whileTap={prefersReduced ? undefined : { scale: 0.9 }}
      transition={SPRING}
      className={className}
    >
      <path d="M6 6 18 18" />
      <path d="M18 6 6 18" />
    </motion.svg>
  );
}

export function AnimatedBagIcon({
  className = 'w-4 h-4',
  count = 0,
}: IconProps & { count?: number }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      key={count}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial={prefersReduced || count === 0 ? false : { scale: 0.84, rotate: -7 }}
      animate={{ scale: 1, rotate: 0 }}
      whileHover={prefersReduced ? undefined : { y: -1.5 }}
      transition={SPRING}
      className={className}
    >
      <path d="M5.5 8.5h13l-1 11.5a1.5 1.5 0 0 1-1.5 1.5H8a1.5 1.5 0 0 1-1.5-1.5l-1-11.5Z" />
      <motion.path
        d="M8.75 8.5V6.75a3.25 3.25 0 0 1 6.5 0V8.5"
        initial={prefersReduced || count === 0 ? false : { y: -1.8 }}
        animate={{ y: 0 }}
        transition={SPRING}
      />
    </motion.svg>
  );
}

export function AnimatedArrowRightIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      whileHover={prefersReduced ? undefined : { x: 2.5 }}
      transition={SPRING}
    >
      <path d="M4.5 12h15" />
      <path d="m13.5 6 6 6-6 6" />
    </motion.svg>
  );
}

export function AnimatedArrowLeftIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      whileHover={prefersReduced ? undefined : { x: -2.5 }}
      transition={SPRING}
    >
      <path d="M19.5 12h-15" />
      <path d="m10.5 6-6 6 6 6" />
    </motion.svg>
  );
}

export function AnimatedArrowUpRightIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      whileHover={prefersReduced ? undefined : { x: 1.5, y: -1.5 }}
      transition={SPRING}
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </motion.svg>
  );
}

export function AnimatedArrowDownIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      animate={prefersReduced ? undefined : { y: [0, 4, 0] }}
      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      className={className}
    >
      <path d="M12 4.5v14" />
      <path d="m6.5 13 5.5 5.5 5.5-5.5" />
    </motion.svg>
  );
}

export function AnimatedChevronLeftIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { x: -2 }}
      transition={SPRING}
      className={className}
    >
      <path d="m15 6-6 6 6 6" />
    </motion.svg>
  );
}

export function AnimatedChevronRightIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { x: 2 }}
      transition={SPRING}
      className={className}
    >
      <path d="m9 6 6 6-6 6" />
    </motion.svg>
  );
}

export function AnimatedFlipIcon({
  className = 'w-3.5 h-3.5',
  flipped = false,
}: IconProps & { flipped?: boolean }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      animate={prefersReduced ? undefined : { rotate: flipped ? 180 : 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      <path d="M3 12a9 9 0 0 1 15.36-6.36L21 8.25" />
      <path d="M21 3.75v4.5h-4.5" />
      <path d="M21 12a9 9 0 0 1-15.36 6.36L3 15.75" />
      <path d="M3 20.25v-4.5h4.5" />
    </motion.svg>
  );
}

export function AnimatedRefreshIcon({
  className = 'w-4 h-4',
  spinning = false,
}: IconProps & { spinning?: boolean }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      animate={spinning && !prefersReduced ? { rotate: 360 } : { rotate: 0 }}
      whileHover={prefersReduced || spinning ? undefined : { rotate: 180 }}
      transition={
        spinning
          ? { duration: 0.85, repeat: Infinity, ease: 'linear' }
          : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
      }
      className={className}
    >
      <path d="M20 11a8 8 0 0 0-14.2-4.8L3.5 8.5" />
      <path d="M3.5 4v4.5H8" />
      <path d="M4 13a8 8 0 0 0 14.2 4.8l2.3-2.3" />
      <path d="M20.5 20v-4.5H16" />
    </motion.svg>
  );
}

export function AnimatedEyeIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <motion.circle
        cx="12"
        cy="12"
        r="2.75"
        variants={{ rest: { scale: 1 }, hover: { scale: 1.25 } }}
        style={{ originX: '12px', originY: '12px' }}
        transition={SPRING}
      />
    </motion.svg>
  );
}

export function AnimatedEyeOffIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { scale: 1.06 }}
      transition={SPRING}
      className={className}
    >
      <path d="M9.9 5.2A9.8 9.8 0 0 1 12 5c6 0 9.5 7 9.5 7a16.8 16.8 0 0 1-3.2 4.1" />
      <path d="M6.6 6.7A16.5 16.5 0 0 0 2.5 12s3.5 7 9.5 7c1.6 0 3.1-.4 4.4-1.1" />
      <path d="M10.6 10.6a2.5 2.5 0 0 0 3.4 3.4" />
      <motion.path
        d="M3.5 3.5 20.5 20.5"
        initial={prefersReduced ? false : { pathLength: 0.4 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35 }}
      />
    </motion.svg>
  );
}

export function AnimatedSplitIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <path d="M12 4v16" />
      <motion.path
        d="m7.5 8.5-3.5 3.5 3.5 3.5"
        variants={{ rest: { x: 0 }, hover: { x: -1.5 } }}
        transition={SPRING}
      />
      <motion.path
        d="m16.5 8.5 3.5 3.5-3.5 3.5"
        variants={{ rest: { x: 0 }, hover: { x: 1.5 } }}
        transition={SPRING}
      />
    </motion.svg>
  );
}

export function AnimatedPlusIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { rotate: 90 }}
      whileTap={prefersReduced ? undefined : { scale: 0.88 }}
      transition={SPRING}
      className={className}
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </motion.svg>
  );
}

export function AnimatedMinusIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { scaleX: 1.15 }}
      whileTap={prefersReduced ? undefined : { scale: 0.88 }}
      transition={SPRING}
      className={className}
    >
      <path d="M5 12h14" />
    </motion.svg>
  );
}

export function AnimatedTrashIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <motion.g
        variants={{ rest: { y: 0, rotate: 0 }, hover: { y: -1.8, rotate: -8 } }}
        style={{ originX: '18px', originY: '6px' }}
        transition={SPRING}
      >
        <path d="M3.5 6.5h17" />
        <path d="M9 6.5V4.8a1.3 1.3 0 0 1 1.3-1.3h3.4A1.3 1.3 0 0 1 15 4.8v1.7" />
      </motion.g>
      <path d="M6.5 6.5 7.4 19a1.8 1.8 0 0 0 1.8 1.6h5.6a1.8 1.8 0 0 0 1.8-1.6l.9-12.5" />
      <path d="M10 11v5.5" />
      <path d="M14 11v5.5" />
    </motion.svg>
  );
}

export function AnimatedCopyIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <motion.rect
        x="8.5"
        y="8.5"
        width="11"
        height="11"
        rx="1.8"
        variants={{ rest: { x: 0, y: 0 }, hover: { x: 1.2, y: 1.2 } }}
        transition={SPRING}
      />
      <motion.path
        d="M5.5 15.5H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h9a1.5 1.5 0 0 1 1.5 1.5v.5"
        variants={{ rest: { x: 0, y: 0 }, hover: { x: -1, y: -1 } }}
        transition={SPRING}
      />
    </motion.svg>
  );
}

export function AnimatedLockIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <motion.path
        d="M8 10.5V7.75a4 4 0 0 1 8 0v2.75"
        variants={{ rest: { y: 0 }, hover: { y: -1.6 } }}
        transition={SPRING}
      />
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none" />
    </motion.svg>
  );
}

export function AnimatedCoffeeIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { y: -1 }}
      transition={SPRING}
      className={className}
    >
      <path d="M4.5 10h11v5.5a4.5 4.5 0 0 1-4.5 4.5H9a4.5 4.5 0 0 1-4.5-4.5V10Z" />
      <path d="M15.5 11.5h2a2.5 2.5 0 0 1 0 5h-2" />
      <motion.path
        d="M8 6.5c0-1 .8-1.5.8-2.5"
        animate={prefersReduced ? undefined : { y: [0, -1, 0], opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.path
        d="M12 6.5c0-1 .8-1.5.8-2.5"
        animate={prefersReduced ? undefined : { y: [0, -1.2, 0], opacity: [0.45, 1, 0.45] }}
        transition={{ duration: 2.6, delay: 0.45, repeat: Infinity, ease: 'easeInOut' }}
      />
    </motion.svg>
  );
}

export function AnimatedMapPinIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { y: -2.2 }}
      transition={SPRING}
      className={className}
    >
      <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z" />
      <circle cx="12" cy="10" r="2.25" />
    </motion.svg>
  );
}

export function AnimatedClockIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <circle cx="12" cy="12" r="8.5" />
      <motion.path
        d="M12 7.5V12l3 2"
        variants={{ rest: { rotate: 0 }, hover: { rotate: 28 } }}
        style={{ originX: '12px', originY: '12px' }}
        transition={SPRING}
      />
    </motion.svg>
  );
}

export function AnimatedPhoneIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { rotate: [-8, 10, -6, 0] }}
      transition={{ duration: 0.45 }}
      className={className}
    >
      <path d="M6.5 4.5h3l1.3 3.7-1.9 1.4a11.5 11.5 0 0 0 5.5 5.5l1.4-1.9 3.7 1.3v3a1.5 1.5 0 0 1-1.5 1.5A13.5 13.5 0 0 1 5 6a1.5 1.5 0 0 1 1.5-1.5Z" />
    </motion.svg>
  );
}

export function AnimatedSearchIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { scale: 1.1, rotate: -6 }}
      transition={SPRING}
      className={className}
    >
      <circle cx="11" cy="11" r="6.75" />
      <path d="m19.5 19.5-3.8-3.8" />
    </motion.svg>
  );
}

export function AnimatedCheckIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <motion.path
        d="M5 12.5 9.8 17.2 19.2 7.5"
        initial={prefersReduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

export function AnimatedCheckCircleIcon({ className = 'w-5 h-5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial={prefersReduced ? false : { scale: 0.9 }}
      animate={{ scale: 1 }}
      transition={SOFT_SPRING}
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <motion.path
        d="m8.5 12.4 2.4 2.4 4.8-5.1"
        initial={prefersReduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.42, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
      />
    </motion.svg>
  );
}

export function AnimatedAlertCircleIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial={prefersReduced ? false : { scale: 0.88 }}
      animate={{ scale: 1 }}
      whileHover={prefersReduced ? undefined : { rotate: [-4, 4, 0] }}
      transition={SPRING}
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4.5" />
      <circle cx="12" cy="15.8" r="0.8" fill="currentColor" stroke="none" />
    </motion.svg>
  );
}

export function AnimatedAlertTriangleIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial={prefersReduced ? false : { y: -2, opacity: 0.7 }}
      animate={{ y: 0, opacity: 1 }}
      transition={SPRING}
      className={className}
    >
      <path d="M10.4 4.5 2.7 18a1.8 1.8 0 0 0 1.6 2.7h15.4a1.8 1.8 0 0 0 1.6-2.7L13.6 4.5a1.8 1.8 0 0 0-3.2 0Z" />
      <path d="M12 9.5v4.2" />
      <circle cx="12" cy="16.8" r="0.8" fill="currentColor" stroke="none" />
    </motion.svg>
  );
}

export function AnimatedInfoIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { scale: 1.08 }}
      transition={SPRING}
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11.2v5" />
      <circle cx="12" cy="8.2" r="0.85" fill="currentColor" stroke="none" />
    </motion.svg>
  );
}

export function AnimatedSlidersIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
      <motion.circle
        cx="9"
        cy="7"
        r="2"
        fill="currentColor"
        variants={{ rest: { cx: 9 }, hover: { cx: 14 } }}
        transition={SPRING}
      />
      <motion.circle
        cx="15"
        cy="12"
        r="2"
        fill="currentColor"
        variants={{ rest: { cx: 15 }, hover: { cx: 10 } }}
        transition={SPRING}
      />
      <motion.circle
        cx="11"
        cy="17"
        r="2"
        fill="currentColor"
        variants={{ rest: { cx: 11 }, hover: { cx: 15 } }}
        transition={SPRING}
      />
    </motion.svg>
  );
}

export function AnimatedCalendarIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <rect x="3.5" y="5.5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17" />
      <motion.path
        d="M8 3.5v3.5M16 3.5v3.5"
        variants={{ rest: { y: 0 }, hover: { y: -1.2 } }}
        transition={SPRING}
      />
      <circle cx="8.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="14.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" />
    </motion.svg>
  );
}

export function AnimatedUsersIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <circle cx="9.2" cy="8.5" r="3.2" />
      <path d="M3.5 19.5a5.7 5.7 0 0 1 11.4 0" />
      <motion.g
        variants={{ rest: { x: 0 }, hover: { x: 1.4 } }}
        transition={SPRING}
      >
        <path d="M15.8 6a2.8 2.8 0 0 1 0 5.4" />
        <path d="M16.5 14.3a4.6 4.6 0 0 1 4 5.2" />
      </motion.g>
    </motion.svg>
  );
}

export function AnimatedStoreIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <motion.path
        d="M3.5 9.5 5 4.5h14l1.5 5a2.5 2.5 0 0 1-4.8 1 2.5 2.5 0 0 1-3.7 0 2.5 2.5 0 0 1-3.7 0 2.5 2.5 0 0 1-4.8-1Z"
        variants={{ rest: { y: 0 }, hover: { y: -1.2 } }}
        transition={SPRING}
      />
      <path d="M5.5 11.5v8h13v-8" />
      <path d="M10 19.5v-4.5h4v4.5" />
    </motion.svg>
  );
}

export function AnimatedTruckIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { x: 2.2 }}
      transition={SPRING}
      className={className}
    >
      <path d="M3 6.5h11v10H3Z" />
      <path d="M14 9.5h4.2l2.8 3.2v3.8H14Z" />
      <circle cx="7" cy="17.5" r="2" />
      <circle cx="17.5" cy="17.5" r="2" />
    </motion.svg>
  );
}

export function AnimatedCreditCardIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { y: -1.5, rotate: -3 }}
      transition={SPRING}
      className={className}
    >
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3 10h18" />
      <path d="M7 14.5h4" />
    </motion.svg>
  );
}

export function AnimatedShieldCheckIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { scale: 1.08 }}
      transition={SPRING}
      className={className}
    >
      <path d="M12 3.5 5 6.3v5.4c0 4.5 3 7.8 7 9.3 4-1.5 7-4.8 7-9.3V6.3L12 3.5Z" />
      <motion.path
        d="m9 12.2 2.1 2.1 4.1-4.3"
        initial={prefersReduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      />
    </motion.svg>
  );
}

export function AnimatedDownloadIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <motion.g
        variants={{ rest: { y: 0 }, hover: { y: 2 } }}
        transition={SPRING}
      >
        <path d="M12 4.5v10.5" />
        <path d="m8 11.2 4 4 4-4" />
      </motion.g>
      <path d="M4.5 18.5h15" />
    </motion.svg>
  );
}

export function AnimatedWifiOffIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M10.5 6.6A12 12 0 0 1 20.5 10" />
      <path d="M3.5 10a12 12 0 0 1 3.2-2.2" />
      <path d="M14.3 10.7a7.2 7.2 0 0 1 3.2 2" />
      <path d="M6.5 12.7a7.2 7.2 0 0 1 4.1-2.1" />
      <path d="M9.6 15.6a3.5 3.5 0 0 1 4.8 0" />
      <circle cx="12" cy="19" r="0.9" fill="currentColor" stroke="none" />
      <motion.path
        d="M3.5 3.5 20.5 20.5"
        initial={prefersReduced ? false : { pathLength: 0.3 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4 }}
      />
    </motion.svg>
  );
}

export function AnimatedPencilIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { rotate: -10, x: 1, y: -1 }}
      transition={SPRING}
      className={className}
    >
      <path d="M16.2 4.2a2.1 2.1 0 0 1 3 3L8.2 18.2 4 19.5l1.3-4.2L16.2 4.2Z" />
      <path d="m14.2 6.2 3 3" />
    </motion.svg>
  );
}

export function AnimatedSaveIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { y: 1.5 }}
      whileTap={prefersReduced ? undefined : { scale: 0.92 }}
      transition={SPRING}
      className={className}
    >
      <path d="M5 4.5h11.5L19.5 7.5V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V6A1.5 1.5 0 0 1 6 4.5Z" />
      <path d="M8 4.5v5h7.5v-5" />
      <path d="M8 14.5h8v6H8Z" />
    </motion.svg>
  );
}

export function AnimatedDashboardIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <motion.rect
        x="3.5"
        y="3.5"
        width="7.2"
        height="9"
        rx="1.2"
        variants={{ rest: { scale: 1 }, hover: { scale: 0.94 } }}
        transition={SPRING}
      />
      <motion.rect
        x="13.3"
        y="3.5"
        width="7.2"
        height="5.5"
        rx="1.2"
        variants={{ rest: { y: 0 }, hover: { y: -0.8 } }}
        transition={SPRING}
      />
      <motion.rect
        x="13.3"
        y="11.5"
        width="7.2"
        height="9"
        rx="1.2"
        variants={{ rest: { scale: 1 }, hover: { scale: 0.94 } }}
        transition={SPRING}
      />
      <motion.rect
        x="3.5"
        y="15"
        width="7.2"
        height="5.5"
        rx="1.2"
        variants={{ rest: { y: 0 }, hover: { y: 0.8 } }}
        transition={SPRING}
      />
    </motion.svg>
  );
}

export function AnimatedBarChartIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <path d="M4 19.5h16" />
      <motion.path
        d="M7.5 19.5v-5.5"
        variants={{ rest: { scaleY: 1 }, hover: { scaleY: 1.25 } }}
        style={{ originY: '19.5px' }}
        transition={SPRING}
      />
      <motion.path
        d="M12 19.5v-10"
        variants={{ rest: { scaleY: 1 }, hover: { scaleY: 0.82 } }}
        style={{ originY: '19.5px' }}
        transition={SPRING}
      />
      <motion.path
        d="M16.5 19.5v-7.5"
        variants={{ rest: { scaleY: 1 }, hover: { scaleY: 1.3 } }}
        style={{ originY: '19.5px' }}
        transition={SPRING}
      />
    </motion.svg>
  );
}

export function AnimatedPaletteIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { rotate: 14 }}
      transition={SPRING}
      className={className}
    >
      <path d="M12 3.5a8.5 8.5 0 0 0 0 17h1.4a2.1 2.1 0 0 0 1.6-3.5 1.8 1.8 0 0 1 1.4-3h1.6A2.5 2.5 0 0 0 20.5 11.5 8.5 8.5 0 0 0 12 3.5Z" />
      <circle cx="8" cy="11" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="11" cy="7.8" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15.2" cy="8.5" r="0.9" fill="currentColor" stroke="none" />
    </motion.svg>
  );
}

export function AnimatedSettingsIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      whileHover={prefersReduced ? undefined : { rotate: 60 }}
      transition={SOFT_SPRING}
      className={className}
    >
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.5 1.5 0 0 0 .3 1.7l.1.1a1.8 1.8 0 1 1-2.6 2.6l-.1-.1a1.5 1.5 0 0 0-1.7-.3 1.5 1.5 0 0 0-.9 1.4v.2a1.8 1.8 0 1 1-3.6 0v-.1a1.5 1.5 0 0 0-1-1.4 1.5 1.5 0 0 0-1.7.3l-.1.1a1.8 1.8 0 1 1-2.6-2.6l.1-.1a1.5 1.5 0 0 0 .3-1.7 1.5 1.5 0 0 0-1.4-.9H4a1.8 1.8 0 1 1 0-3.6h.1a1.5 1.5 0 0 0 1.4-1 1.5 1.5 0 0 0-.3-1.7l-.1-.1a1.8 1.8 0 1 1 2.6-2.6l.1.1a1.5 1.5 0 0 0 1.7.3h.1a1.5 1.5 0 0 0 .9-1.4V4a1.8 1.8 0 1 1 3.6 0v.1a1.5 1.5 0 0 0 .9 1.4 1.5 1.5 0 0 0 1.7-.3l.1-.1a1.8 1.8 0 1 1 2.6 2.6l-.1.1a1.5 1.5 0 0 0-.3 1.7v.1a1.5 1.5 0 0 0 1.4.9h.2a1.8 1.8 0 1 1 0 3.6h-.1a1.5 1.5 0 0 0-1.4.9Z" />
    </motion.svg>
  );
}

export function AnimatedLogOutIcon({ className = 'w-4 h-4' }: IconProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial="rest"
      whileHover={prefersReduced ? undefined : 'hover'}
      className={className}
    >
      <path d="M9.5 4.5H6a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 6 19.5h3.5" />
      <motion.g
        variants={{ rest: { x: 0 }, hover: { x: 2.2 } }}
        transition={SPRING}
      >
        <path d="M10.5 12h9" />
        <path d="m16 8.5 3.5 3.5-3.5 3.5" />
      </motion.g>
    </motion.svg>
  );
}
