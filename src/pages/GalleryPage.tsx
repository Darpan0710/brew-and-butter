import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import type { GalleryImage } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import {
  CurtainReveal,
  EDITORIAL_EASE,
  InteractiveCard,
  ParallaxFrame,
  Reveal,
  TextMaskReveal,
} from '../components/Reveal';
import { BistroHouseSeal } from '../components/BrandFlourishes';
import {
  AnimatedChevronLeftIcon,
  AnimatedChevronRightIcon,
  AnimatedCloseIcon,
} from '../components/AnimatedIcons';

const CATEGORIES = ['All', 'Coffee', 'Pastries', 'Desserts', 'Interiors', 'Atmosphere'] as const;

export function GalleryPage() {
  const { gallery, loading } = useStore();
  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const prefersReduced = useReducedMotion();

  const visibleImages = useMemo(
    () => (filter === 'All' ? gallery : gallery.filter((g) => g.category === filter)),
    [gallery, filter]
  );

  const activeImage: GalleryImage | null =
    lightboxIndex !== null ? visibleImages[lightboxIndex] || null : null;

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % visibleImages.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) =>
          i === null ? null : (i - 1 + visibleImages.length) % visibleImages.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, visibleImages.length]);

  return (
    <div className="pb-24">
      <section className="border-b border-[#26201B]/12 bg-[#FAF7F2]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-10 md:py-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <Reveal immediate delay={0.04} y={10}>
                <p className="text-xs font-medium text-[#9E7B56]">
                  Inside Brew &amp; Butter · Photographic Monograph
                </p>
              </Reveal>
              <TextMaskReveal immediate delay={0.1}>
                <h1 className="font-serif text-4xl md:text-5xl font-medium text-[#26201B] mt-2">
                  The Café in <span className="italic">Pictures</span>
                </h1>
              </TextMaskReveal>
              <Reveal immediate delay={0.2} y={14}>
                <p className="mt-4 text-base text-[#6E6359] max-w-2xl leading-relaxed">
                  Morning extractions, warm laminated layers, sunlit corners on Sunrise Avenue, and evening dessert tables. Select any plate to inspect in full detail.
                </p>
              </Reveal>
            </div>
            <Reveal immediate delay={0.22} y={12} className="hidden md:block shrink-0">
              <BistroHouseSeal className="w-20 h-20 text-[#9E7B56]/75" />
            </Reveal>
          </div>

          <Reveal immediate delay={0.26} y={12} className="mt-9 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const isActive = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setFilter(cat);
                    setLightboxIndex(null);
                  }}
                  className={`relative px-4 py-2 text-xs font-medium transition-colors border whitespace-nowrap z-10 ${
                    isActive
                      ? 'text-[#F5F0E8] border-[#3B2E26]'
                      : 'bg-[#F5F0E8] text-[#6E6359] border-[#26201B]/15 hover:text-[#26201B]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeGalleryFilter"
                      transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                      className="absolute inset-0 bg-[#3B2E26] -z-10"
                    />
                  )}
                  {cat}
                </button>
              );
            })}
          </Reveal>
        </div>
      </section>

      <section className="max-w-[1380px] mx-auto px-5 md:px-10 pt-10">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-72 bg-[#EBE4D8] animate-pulse" />
            ))}
          </div>
        ) : visibleImages.length === 0 ? (
          <div className="py-16 text-center bg-[#FAF7F2] border border-[#26201B]/12">
            <p className="font-serif text-xl text-[#26201B]">No photographs in this category yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-x-8 gap-y-12 auto-rows-auto">
            {visibleImages.map((img, idx) => {
              const isPanoramicLead = idx === 0 && filter === 'All' && visibleImages.length >= 4;
              const spanClass = isPanoramicLead
                ? 'md:col-span-12'
                : img.aspect === 'wide'
                  ? 'md:col-span-7'
                  : img.aspect === 'tall'
                    ? 'md:col-span-5'
                    : 'md:col-span-6 lg:col-span-4';
              const aspectClass = isPanoramicLead
                ? 'aspect-[16/9] md:aspect-[21/9]'
                : img.aspect === 'wide'
                  ? 'aspect-[16/10]'
                  : img.aspect === 'tall'
                    ? 'aspect-[4/5]'
                    : 'aspect-[4/3]';

              return (
                <div key={img.id} className={spanClass}>
                  <InteractiveCard
                    onClick={() => setLightboxIndex(idx)}
                    className="group cursor-pointer h-full flex flex-col"
                  >
                    <CurtainReveal
                      immediate={idx === 0}
                      delay={idx === 0 ? 0.16 : Math.min(idx * 0.05, 0.25)}
                      className="overflow-hidden border border-[#26201B]/12"
                    >
                      {isPanoramicLead ? (
                        <ParallaxFrame offset={18}>
                          <EditorialImage
                            src={img.image}
                            alt={img.title}
                            aspectClassName={aspectClass}
                            className="scale-105 group-hover:scale-[1.09]"
                            priority
                          />
                        </ParallaxFrame>
                      ) : (
                        <EditorialImage
                          src={img.image}
                          alt={img.title}
                          aspectClassName={aspectClass}
                          className="group-hover:scale-[1.05]"
                          priority={idx < 3}
                        />
                      )}
                    </CurtainReveal>
                    <figcaption className="pt-4 flex items-baseline justify-between gap-4 border-b border-[#26201B]/12 pb-5">
                      <div>
                        <p className="font-mono text-[11px] text-[#9E7B56]">
                          0{idx + 1} · {img.category}
                        </p>
                        <h2 className="font-serif text-xl font-medium text-[#26201B] group-hover:text-[#3B2E26] transition-colors mt-1">
                          {img.title}
                        </h2>
                        <p className="text-xs text-[#6E6359] mt-1 leading-relaxed max-w-2xl">
                          {img.caption}
                        </p>
                      </div>
                    </figcaption>
                  </InteractiveCard>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Darkroom Lightbox */}
      <AnimatePresence>
        {activeImage && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-[120] bg-[#26201B]/94 flex items-center justify-center p-4 md:p-10"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close lightbox"
              className="absolute top-5 right-5 p-2.5 text-[#F5F0E8]/80 hover:text-[#F5F0E8] border border-[#F5F0E8]/20"
            >
              <AnimatedCloseIcon className="w-5 h-5" />
            </button>

            {visibleImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex - 1 + visibleImages.length) % visibleImages.length);
                  }}
                  aria-label="Previous photograph"
                  className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 p-3 text-[#F5F0E8]/80 hover:text-[#F5F0E8] bg-[#26201B]/60 border border-[#F5F0E8]/20"
                >
                  <AnimatedChevronLeftIcon className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex + 1) % visibleImages.length);
                  }}
                  aria-label="Next photograph"
                  className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 p-3 text-[#F5F0E8]/80 hover:text-[#F5F0E8] bg-[#26201B]/60 border border-[#F5F0E8]/20"
                >
                  <AnimatedChevronRightIcon className="w-5 h-5" />
                </button>
              </>
            )}

            <motion.div
              key={activeImage.id}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -10 }}
              transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full flex flex-col items-center"
            >
              <img
                src={activeImage.image}
                alt={activeImage.title}
                referrerPolicy="no-referrer"
                className="max-h-[74vh] w-auto object-contain border border-[#F5F0E8]/15"
              />
              <div className="mt-5 text-center text-[#F5F0E8] max-w-2xl">
                <p className="font-mono text-xs text-[#C8AE8C] tabular-nums">
                  {activeImage.category} · {lightboxIndex + 1} / {visibleImages.length}
                </p>
                <h3 className="font-serif text-2xl font-medium mt-1">{activeImage.title}</h3>
                <p className="text-sm text-[#F5F0E8]/75 mt-1.5">{activeImage.caption}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
