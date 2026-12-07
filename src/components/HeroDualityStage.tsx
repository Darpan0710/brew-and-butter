import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { CoffeeSprigIllustration, CroissantLineArt } from './BrandFlourishes';
import {
  AnimatedArrowDownIcon,
  AnimatedEyeIcon,
  AnimatedFlipIcon,
  AnimatedSplitIcon,
} from './AnimatedIcons';
import { EDITORIAL_EASE } from './Reveal';

export type HeroWorld = 'brew' | 'butter';

interface HeroDualityStageProps {
  activeWorld: HeroWorld;
  onFlipWorld: (next?: HeroWorld) => void;
  subheadline?: string;
  onScrollDown?: () => void;
}

const WORLDS: Record<
  HeroWorld,
  {
    index: string;
    shortName: string;
    name: string;
    subtitle: string;
    detail: string;
    image: string;
    alt: string;
    scrimClass: string;
  }
> = {
  brew: {
    index: '01',
    shortName: 'Brew',
    name: 'The Brew',
    subtitle: 'Chikmagalur Single-Origin Espresso',
    detail: '9-bar precision extraction · Velvety microfoam · Dialled at 8:00 AM',
    image: '/images/hero/hero-main.webp',
    alt: 'Velvety Chikmagalur single-origin espresso latte art poured fresh',
    scrimClass: 'from-[#1E1916]/80 via-[#1E1916]/28 to-[#1E1916]/52',
  },
  butter: {
    index: '02',
    shortName: 'Butter',
    name: 'The Butter',
    subtitle: '27-Layer Cultured Viennoiserie',
    detail: '48-hour cold fermentation · Baked warm daily · 100% Eggless',
    image: '/images/hero/hero-pastry.webp',
    alt: 'Golden 27-layer eggless cultured butter croissants baked fresh every morning',
    scrimClass: 'from-[#1E1916]/80 via-[#1E1916]/26 to-[#1E1916]/50',
  },
};

/**
 * Full-Viewport (100svh) Seeing Double-inspired Interactive Dual-World Hero.
 *
 * - Strictly fills the exact first screen (100svh) on mobile, tablet, laptop, and desktop.
 * - Lens Mode: spring-driven optical portal follows cursor (or glides organically while idle)
 *   revealing the alternate world with opposing parallax and inverted display typography.
 *   Tap or click anywhere to expand the iris and flip worlds.
 * - Curtain Mode: 60fps spring-driven vertical split curtain follows cursor smoothly in real time
 *   on desktop AND supports touch drag on mobile/tablet — zero lag, zero React re-render jank.
 */
export function HeroDualityStage({
  activeWorld,
  onFlipWorld,
  subheadline,
  onScrollDown,
}: HeroDualityStageProps) {
  const stageRef = useRef<HTMLElement>(null);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const prefersReduced = useReducedMotion();

  const [interactionMode, setInteractionMode] = useState<'lens' | 'curtain'>('lens');
  const [pointerInside, setPointerInside] = useState(false);
  const [isDraggingCurtain, setIsDraggingCurtain] = useState(false);

  // Spring-driven optical portal coordinates (px)
  const rawX = useMotionValue(520);
  const rawY = useMotionValue(320);
  const rawRadius = useMotionValue(135);

  const lensX = useSpring(rawX, { stiffness: 220, damping: 26, mass: 0.55 });
  const lensY = useSpring(rawY, { stiffness: 220, damping: 26, mass: 0.55 });
  const lensRadius = useSpring(rawRadius, { stiffness: 210, damping: 24 });

  // 60fps Spring-driven Split Curtain percentage (0 .. 100) — no React state re-renders!
  const rawSplit = useMotionValue(50);
  const smoothSplit = useSpring(rawSplit, { stiffness: 260, damping: 30, mass: 0.5 });
  const curtainClipPath = useMotionTemplate`inset(0 0 0 ${smoothSplit}%)`;
  const curtainLeft = useMotionTemplate`${smoothSplit}%`;

  // Opposing depth parallax based on normalized cursor offset (-1 .. +1)
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);
  const springNormX = useSpring(normX, { stiffness: 120, damping: 24 });
  const springNormY = useSpring(normY, { stiffness: 120, damping: 24 });

  const baseImgX = useMotionTemplate`calc(${springNormX} * -14px)`;
  const baseImgY = useMotionTemplate`calc(${springNormY} * -10px)`;
  const peekImgX = useMotionTemplate`calc(${springNormX} * 14px)`;
  const peekImgY = useMotionTemplate`calc(${springNormY} * 10px)`;
  const typeDriftX = useMotionTemplate`calc(${springNormX} * -5px)`;
  const typeDriftY = useMotionTemplate`calc(${springNormY} * -3px)`;

  const lensClipPath = useMotionTemplate`circle(${lensRadius}px at ${lensX}px ${lensY}px)`;
  const reticleSize = useMotionTemplate`calc(${lensRadius} * 2px)`;

  const primary = WORLDS[activeWorld];
  const alternateKey: HeroWorld = activeWorld === 'brew' ? 'butter' : 'brew';
  const alternate = WORLDS[alternateKey];

  // Organic idle animation when pointer is outside (both Lens & Curtain feel alive!)
  useEffect(() => {
    if (prefersReduced || pointerInside || isDraggingCurtain) return;

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const el = stageRef.current;
      if (el) {
        const w = el.clientWidth;
        const h = el.clientHeight;
        const t = (now - startTime) * 0.00075;

        if (interactionMode === 'lens') {
          const cx = w * 0.5 + Math.sin(t) * (w * 0.24);
          const cy = h * 0.47 + Math.sin(t * 2) * (h * 0.13);
          rawX.set(cx);
          rawY.set(cy);
          rawRadius.set(Math.min(168, Math.max(76, Math.min(w, h) * 0.22)));
          normX.set(Math.sin(t) * 0.42);
          normY.set(Math.sin(t * 2) * 0.28);
        } else {
          // Gentle organic sway around center in Curtain mode while idle
          const pct = 50 + Math.sin(t * 1.1) * 14;
          rawSplit.set(pct);
          normX.set((pct / 100 - 0.5) * 1.1);
          normY.set(0);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    prefersReduced,
    interactionMode,
    pointerInside,
    isDraggingCurtain,
    rawX,
    rawY,
    rawRadius,
    rawSplit,
    normX,
    normY,
  ]);

  const updatePointerCoords = useCallback(
    (clientX: number, clientY: number) => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, clientY - rect.top));

      normX.set((x / rect.width - 0.5) * 2);
      normY.set((y / rect.height - 0.5) * 2);

      if (interactionMode === 'lens') {
        rawX.set(x);
        rawY.set(y);
        rawRadius.set(Math.min(185, Math.max(86, Math.min(rect.width, rect.height) * 0.24)));
      } else {
        const pct = Math.max(4, Math.min(96, (x / rect.width) * 100));
        rawSplit.set(pct);
      }
    },
    [interactionMode, rawX, rawY, rawRadius, rawSplit, normX, normY]
  );

  const triggerWorldFlip = useCallback(
    (explicitTarget?: HeroWorld) => {
      if (explicitTarget && explicitTarget === activeWorld) return;
      if (interactionMode === 'lens' && !prefersReduced && stageRef.current) {
        const maxDim = Math.hypot(stageRef.current.clientWidth, stageRef.current.clientHeight);
        rawRadius.set(maxDim * 0.62);
        window.setTimeout(() => {
          onFlipWorld(explicitTarget);
          const el = stageRef.current;
          const minSide = el ? Math.min(el.clientWidth, el.clientHeight) : 640;
          rawRadius.set(Math.min(165, Math.max(80, minSide * 0.22)));
        }, 185);
      } else {
        onFlipWorld(explicitTarget);
      }
    },
    [activeWorld, interactionMode, prefersReduced, rawRadius, onFlipWorld]
  );

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse') {
      setPointerInside(true);
      updatePointerCoords(e.clientX, e.clientY);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    // On desktop mouse, BOTH Lens and Curtain glide smoothly with cursor movement!
    if (e.pointerType === 'mouse') {
      setPointerInside(true);
      updatePointerCoords(e.clientX, e.clientY);
      return;
    }
    // On touch devices, Curtain tracks finger drag smoothly
    if (interactionMode === 'curtain' && isDraggingCurtain) {
      updatePointerCoords(e.clientX, e.clientY);
    }
  };

  const handlePointerLeave = () => {
    setPointerInside(false);
    setIsDraggingCurtain(false);
    pointerDownPos.current = null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
    if (interactionMode === 'curtain') {
      setIsDraggingCurtain(true);
      if (e.pointerType !== 'mouse') {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      updatePointerCoords(e.clientX, e.clientY);
    } else {
      updatePointerCoords(e.clientX, e.clientY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    if (isDraggingCurtain) {
      setIsDraggingCurtain(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      pointerDownPos.current = null;
      return;
    }

    if (interactionMode === 'lens' && pointerDownPos.current) {
      const dx = Math.abs(e.clientX - pointerDownPos.current.x);
      const dy = Math.abs(e.clientY - pointerDownPos.current.y);
      if (dx < 10 && dy < 10) {
        triggerWorldFlip();
      }
    }
    pointerDownPos.current = null;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (interactionMode === 'curtain') {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        rawSplit.set(Math.max(4, rawSplit.get() - 8));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        rawSplit.set(Math.min(96, rawSplit.get() + 8));
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerWorldFlip();
    }
  };

  const renderCenterTypography = (worldKey: HeroWorld) => {
    const meta = WORLDS[worldKey];
    const isBrew = worldKey === 'brew';
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 sm:px-8 pt-16 pb-24 pointer-events-none select-none">
        <motion.div
          style={prefersReduced ? undefined : { x: typeDriftX, y: typeDriftY }}
          className="max-w-5xl mx-auto flex flex-col items-center"
        >
          <div className="mb-3 sm:mb-4 text-[#DFCCB1]/90">
            {isBrew ? (
              <CoffeeSprigIllustration className="w-16 sm:w-20 h-8 sm:h-10" />
            ) : (
              <CroissantLineArt className="w-14 sm:w-18 h-7 sm:h-9" />
            )}
          </div>

          <p className="text-[11px] sm:text-xs md:text-sm text-[#EADCC8]/95 tracking-[0.12em] font-semibold">
            {subheadline || '100% Vegetarian & Eggless · Satellite, Ahmedabad'}
          </p>

          <h1 className="font-serif text-[clamp(2.85rem,9vw,7.6rem)] leading-[0.95] tracking-[-0.025em] font-bold mt-3 sm:mt-4">
            <span className={isBrew ? 'text-[#FAF7F2]' : 'text-[#FAF7F2]/42'}>
              Brew
            </span>
            <span className="text-[#C8AE8C] italic font-semibold mx-2 sm:mx-3.5">&amp;</span>
            <span className={!isBrew ? 'italic text-[#FAF7F2]' : 'italic text-[#FAF7F2]/42'}>
              Butter
            </span>
          </h1>

          <p className="mt-3.5 sm:mt-5 font-serif italic font-semibold text-base sm:text-2xl text-[#EFE5D6]/95">
            {meta.subtitle}
          </p>
          <p className="mt-1.5 text-xs sm:text-sm font-medium text-[#EFE5D6]/82 max-w-md">
            {meta.detail}
          </p>
        </motion.div>
      </div>
    );
  };

  return (
    <section
      ref={stageRef}
      role={interactionMode === 'curtain' ? 'slider' : 'region'}
      tabIndex={0}
      aria-label={
        interactionMode === 'lens'
          ? `Interactive Brew and Butter full-screen dual-vision hero. Currently viewing ${primary.name}. Click, tap, or press Enter to flip to ${alternate.name}.`
          : 'Move cursor or drag across to compare The Brew and The Butter'
      }
      aria-valuemin={interactionMode === 'curtain' ? 4 : undefined}
      aria-valuemax={interactionMode === 'curtain' ? 96 : undefined}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerLeave}
      onKeyDown={handleKeyDown}
      className={`relative w-full h-[100svh] min-h-[540px] max-h-[1080px] overflow-hidden bg-[#1E1916] select-none outline-none ${
        interactionMode === 'curtain'
          ? 'cursor-ew-resize touch-pan-y'
          : 'cursor-pointer touch-pan-y'
      }`}
    >
      {/* LAYER 1: Dominant Full-Bleed World */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`primary-${activeWorld}`}
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0.45, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={prefersReduced ? { opacity: 1 } : { opacity: 0.4 }}
          transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
          className="absolute inset-0"
        >
          <motion.img
            src={primary.image}
            alt={primary.alt}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            style={prefersReduced ? undefined : { x: baseImgX, y: baseImgY, scale: 1.08 }}
            className="w-full h-full object-cover will-change-transform"
          />
          <div className={`absolute inset-0 bg-gradient-to-b ${primary.scrimClass} pointer-events-none`} />
          {renderCenterTypography(activeWorld)}
        </motion.div>
      </AnimatePresence>

      {/* LAYER 2: Alternate World Revealed via GPU-Composited Optical Lens OR Split Curtain */}
      <motion.div
        style={{
          clipPath:
            interactionMode === 'lens'
              ? prefersReduced
                ? 'circle(0px at 50% 50%)'
                : lensClipPath
              : curtainClipPath,
        }}
        className="absolute inset-0 pointer-events-none will-change-[clip-path]"
      >
        <motion.img
          src={alternate.image}
          alt={alternate.alt}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          style={prefersReduced ? undefined : { x: peekImgX, y: peekImgY, scale: 1.08 }}
          className="w-full h-full object-cover will-change-transform"
        />
        <div className={`absolute inset-0 bg-gradient-to-b ${alternate.scrimClass}`} />
        {renderCenterTypography(alternateKey)}
      </motion.div>

      {/* Optical Glass Reticle Ring (Lens mode) */}
      {interactionMode === 'lens' && !prefersReduced && (
        <motion.div
          aria-hidden="true"
          style={{
            left: lensX,
            top: lensY,
            width: reticleSize,
            height: reticleSize,
          }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FAF7F2]/80 shadow-[0_0_0_1px_rgba(30,25,22,0.28)] flex items-end justify-center pb-3.5"
        >
          <div className="absolute inset-2 rounded-full border border-dashed border-[#DFCCB1]/50" />
          <span className="hidden sm:inline-block bg-[#1E1916]/68 backdrop-blur-xs text-[#FAF7F2] text-[11px] font-medium px-3 py-0.5 border border-[#FAF7F2]/20">
            {alternate.name} · Click to flip
          </span>
        </motion.div>
      )}

      {/* 60fps Spring-Driven Split Curtain Divider Line & Handle (Curtain mode) */}
      {interactionMode === 'curtain' && (
        <motion.div
          aria-hidden="true"
          style={{ left: curtainLeft }}
          className="absolute inset-y-0 w-[1.5px] bg-[#FAF7F2]/90 -translate-x-1/2 pointer-events-none z-20 will-change-transform"
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#26201B]/85 backdrop-blur-md text-[#FAF7F2] border border-[#FAF7F2]/55 flex items-center justify-center shadow-lg">
            <AnimatedSplitIcon className="w-4 h-4" />
          </div>
          <div className="hidden sm:flex absolute top-24 left-1/2 -translate-x-1/2 items-center gap-6 whitespace-nowrap text-[11px] font-mono text-[#FAF7F2]/90">
            <span className="bg-[#1E1916]/65 backdrop-blur-xs px-2.5 py-1 border border-[#FAF7F2]/18">
              {primary.name}
            </span>
            <span className="bg-[#1E1916]/65 backdrop-blur-xs px-2.5 py-1 border border-[#FAF7F2]/18">
              {alternate.name}
            </span>
          </div>
        </motion.div>
      )}

      {/* Minimal Floating Bottom Dock inside the 100svh First Screen */}
      <div className="absolute bottom-4 sm:bottom-6 inset-x-0 z-30 px-4 sm:px-6 md:px-10">
        <div className="max-w-[1380px] mx-auto flex items-end justify-between gap-2 sm:gap-3">
          {/* Bottom-Left: Tactile World Switcher */}
          <div className="inline-flex items-center bg-[#1E1916]/60 backdrop-blur-md border border-[#FAF7F2]/20 p-1">
            {(['brew', 'butter'] as const).map((worldKey) => {
              const isActive = activeWorld === worldKey;
              return (
                <button
                  key={worldKey}
                  type="button"
                  onClick={() => triggerWorldFlip(worldKey)}
                  className={`relative px-2.5 sm:px-4 py-1.5 text-xs font-semibold transition-colors z-10 whitespace-nowrap ${
                    isActive ? 'text-[#26201B]' : 'text-[#FAF7F2]/85 hover:text-[#FAF7F2]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="heroDockWorldPill"
                      transition={{ duration: 0.36, ease: EDITORIAL_EASE }}
                      className="absolute inset-0 bg-[#FAF7F2] -z-10"
                    />
                  )}
                  <span className="font-mono font-bold text-[11px] mr-1.5 opacity-80 hidden xs:inline sm:inline">
                    {worldKey === 'brew' ? '01' : '02'}
                  </span>
                  {worldKey === 'brew' ? 'The Brew' : 'The Butter'}
                </button>
              );
            })}
          </div>

          {/* Bottom-Center: Quiet Scroll Cue */}
          <button
            type="button"
            onClick={onScrollDown}
            aria-label="Scroll to café overview"
            className="hidden md:inline-flex flex-col items-center gap-1 text-[#FAF7F2]/80 hover:text-[#FAF7F2] transition-colors pb-0.5"
          >
            <span className="text-[11px] tracking-[0.1em]">Scroll to explore</span>
            <AnimatedArrowDownIcon className="w-4 h-4" />
          </button>

          {/* Bottom-Right: Interactive Mode Controls */}
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => triggerWorldFlip()}
              aria-label={`Flip to ${alternate.name}`}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 bg-[#1E1916]/60 backdrop-blur-md border border-[#FAF7F2]/20 text-xs text-[#FAF7F2] hover:bg-[#FAF7F2] hover:text-[#26201B] transition-colors whitespace-nowrap"
            >
              <AnimatedFlipIcon flipped={activeWorld === 'butter'} className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Flip</span>
            </button>

            <div className="inline-flex items-center bg-[#1E1916]/60 backdrop-blur-md border border-[#FAF7F2]/20 p-0.5">
              <button
                type="button"
                onClick={() => setInteractionMode('lens')}
                aria-label="Double-vision lens mode"
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs transition-colors whitespace-nowrap ${
                  interactionMode === 'lens'
                    ? 'bg-[#FAF7F2] text-[#26201B] font-medium'
                    : 'text-[#FAF7F2]/80 hover:text-[#FAF7F2]'
                }`}
              >
                <AnimatedEyeIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lens</span>
              </button>
              <button
                type="button"
                onClick={() => setInteractionMode('curtain')}
                aria-label="Split curtain comparison mode"
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs transition-colors whitespace-nowrap ${
                  interactionMode === 'curtain'
                    ? 'bg-[#FAF7F2] text-[#26201B] font-medium'
                    : 'text-[#FAF7F2]/80 hover:text-[#FAF7F2]'
                }`}
              >
                <AnimatedSplitIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Curtain</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
