import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { BotanicalDivider } from './BrandFlourishes';
import { EDITORIAL_EASE, Reveal, TextMaskReveal } from './Reveal';
import { AnimatedArrowRightIcon } from './AnimatedIcons';

interface CraftChapter {
  index: string;
  eyebrow: string;
  title: string;
  description: string;
  metric: string;
  metricLabel: string;
  image: string;
  imageAlt: string;
  caption: string;
}

const CRAFT_CHAPTERS: CraftChapter[] = [
  {
    index: '01',
    eyebrow: 'Estate Sourcing',
    title: 'Small-batch Chikmagalur espresso, dialled every morning.',
    description:
      'Our house blend arrives from shade-grown estates in Chikmagalur, roasted medium-dark for cacao sweetness and toasted hazelnut crema. Every shot is weighed and timed before 8:00 AM.',
    metric: '9 Bars',
    metricLabel: 'Precision extraction pressure · Freshly ground to order',
    image: '/images/hero/atmosphere-pour.webp',
    imageAlt: 'Barista pouring velvety microfoam latte art into ceramic cup',
    caption: 'Morning dial-in at the espresso bar · Sunrise Avenue',
  },
  {
    index: '02',
    eyebrow: 'Cultured Butter Lamination',
    title: '27 crisp eggless layers, rested 48 hours before the oven.',
    description:
      'True flaky viennoiserie without a single egg. Our bakers fold cold cultured butter into chilled dough over two days, baking in small waves so croissants shatter warm on the plate.',
    metric: '27 Layers',
    metricLabel: '48-hour cold fermentation · Baked fresh from 8:00 AM',
    image: '/images/gallery/gallery-pastry-layers.webp',
    imageAlt: 'Freshly laminated golden eggless butter croissants with coffee',
    caption: 'First bake out of the deck oven at 8:00 AM daily',
  },
  {
    index: '03',
    eyebrow: 'Zero-Compromise Kitchen',
    title: '100% vegetarian & eggless — from tiramisu to sourdough melts.',
    description:
      'Every custard, mascarpone whip, pesto, glaze, and brioche in our Satellite kitchen is crafted strictly vegetarian and eggless from scratch — never substituting flavour or texture.',
    metric: '100%',
    metricLabel: 'Vegetarian & eggless menu across all 43 café creations',
    image: '/images/hero/atmosphere-spread.webp',
    imageAlt: 'Artisan vegetarian café spread with pastries, coffee, and sourdough',
    caption: 'Sourdough plates, desserts, and house sauces made in-house',
  },
  {
    index: '04',
    eyebrow: 'The Satellite Dining Room',
    title: 'Warm linen, morning light, and unhurried Ahmedabad tables.',
    description:
      'Designed as a quiet neighbourhood salon on Sunrise Avenue — whether you stop by for a five-minute counter pickup or linger over a slow weekend brunch with friends.',
    metric: '~20 Mins',
    metricLabel: 'Average counter pickup prep · Walk-ins welcome all day',
    image: '/images/hero/atmosphere-interior.webp',
    imageAlt: 'Sunlit architectural seating inside Brew & Butter café',
    caption: '24, Sunrise Avenue · Open from 8:00 AM every day',
  },
];

/**
 * Sticky Scroll Storytelling Band with deterministic viewport-midpoint tracking
 * and pre-mounted eager-decoded photographic layers so images transition instantaneously
 * with zero black flash or loading lag across every laptop, tablet, and desktop viewport.
 */
export function CraftStoryPinned() {
  const [activeIndex, setActiveIndex] = useState(0);
  const chapterRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const prefersReduced = useReducedMotion();

  // Deterministic scroll-midpoint sync (works reliably on every viewport height & scroll speed)
  useEffect(() => {
    let rafId = 0;

    const syncActiveChapter = () => {
      rafId = 0;
      const targetY = window.innerHeight * 0.44;
      let bestIdx = 0;
      let bestDist = Number.POSITIVE_INFINITY;

      chapterRefs.current.forEach((node, idx) => {
        if (!node) return;
        const rect = node.getBoundingClientRect();
        const center = rect.top + rect.height * 0.5;
        const dist = Math.abs(center - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });

      setActiveIndex((prev) => (prev === bestIdx ? prev : bestIdx));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncActiveChapter);
      }
    };

    syncActiveChapter();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const current = CRAFT_CHAPTERS[activeIndex] || CRAFT_CHAPTERS[0];

  const handleSelectChapter = (idx: number) => {
    setActiveIndex(idx);
    const node = chapterRefs.current[idx];
    if (node && window.innerWidth >= 1024) {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <section
      aria-label="Our Craft Philosophy"
      className="bg-[#1E1916] text-[#F5F0E8] py-14 md:py-20 border-b border-[#F5F0E8]/10"
    >
      <div className="max-w-[1380px] mx-auto px-5 md:px-10">
        {/* Section Opening */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end pb-9 md:pb-11 border-b border-[#F5F0E8]/12">
          <div className="lg:col-span-7">
            <Reveal y={10}>
              <p className="text-xs font-semibold text-[#C8AE8C]">
                The Brew &amp; Butter Philosophy
              </p>
            </Reveal>
            <TextMaskReveal delay={0.06}>
              <h2 className="font-serif text-3xl md:text-[2.75rem] font-bold text-[#FAF7F2] mt-2 leading-[1.08]">
                Four quiet obsessions behind every cup and{' '}
                <span className="italic text-[#C8AE8C]">warm croissant.</span>
              </h2>
            </TextMaskReveal>
          </div>
          <Reveal delay={0.1} className="lg:col-span-5 lg:text-right">
            <p className="text-sm text-[#F5F0E8]/72 max-w-md lg:ml-auto leading-relaxed">
              Scroll through our kitchen chapters — or select any chapter to inspect the craft behind our Satellite café.
            </p>
          </Reveal>
        </div>

        {/* Pinned Split Storytelling Grid */}
        <div className="mt-10 md:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Narrative Chapters */}
          <div className="lg:col-span-5 space-y-5 lg:space-y-6">
            {CRAFT_CHAPTERS.map((chapter, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={chapter.index}
                  ref={(el) => {
                    chapterRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => handleSelectChapter(idx)}
                  className={`w-full text-left p-5 md:p-6 border transition-all duration-300 ${
                    isActive
                      ? 'bg-[#28211C] border-[#C8AE8C]/55 opacity-100'
                      : 'bg-[#231D19] lg:bg-transparent border-[#F5F0E8]/14 opacity-100 lg:opacity-55 lg:hover:opacity-90 hover:border-[#F5F0E8]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 text-xs font-mono font-bold">
                    <span className="text-[#C8AE8C] tabular-nums">
                      {chapter.index} · {chapter.eyebrow}
                    </span>
                    <span className="text-[#F5F0E8]/85 tabular-nums">{chapter.metric}</span>
                  </div>

                  <h3 className="font-serif text-xl sm:text-[1.45rem] font-bold text-[#FAF7F2] mt-2.5 leading-snug">
                    {chapter.title}
                  </h3>

                  <p className="text-sm text-[#F5F0E8]/76 mt-2.5 leading-relaxed">
                    {chapter.description}
                  </p>

                  {/* Mobile / tablet inline photo (always eager-loaded for crisp scrolling) */}
                  <div className="mt-4 lg:hidden overflow-hidden border border-[#F5F0E8]/14 aspect-[16/10] bg-[#161210]">
                    <img
                      src={chapter.image}
                      alt={chapter.imageAlt}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </button>
              );
            })}

            <div className="pt-3">
              <BotanicalDivider tone="light" className="mb-5" />
              <Link
                to="/gallery"
                className="bb-editorial-link inline-flex items-center gap-2.5 text-sm font-medium text-[#C8AE8C] hover:text-[#FAF7F2] transition-colors"
              >
                Step inside the café gallery
                <AnimatedArrowRightIcon className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right Column: Sticky Photographic Viewport (Desktop) — All 4 images pre-mounted for instant 60fps crossfade */}
          <div className="hidden lg:block lg:col-span-7 lg:sticky lg:top-24">
            <div className="relative overflow-hidden border border-[#F5F0E8]/14 bg-[#14100E] h-[min(520px,calc(100svh-136px))] w-full">
              {CRAFT_CHAPTERS.map((chapter, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <motion.div
                    key={chapter.index}
                    initial={false}
                    animate={{
                      opacity: isActive ? 1 : 0,
                      scale: prefersReduced ? 1 : isActive ? 1 : 1.04,
                    }}
                    transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 will-change-transform ${
                      isActive ? 'z-10' : 'z-0 pointer-events-none'
                    }`}
                  >
                    <img
                      src={chapter.image}
                      alt={chapter.imageAlt}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1E1916]/88 via-[#1E1916]/20 to-[#1E1916]/25" />
                  </motion.div>
                );
              })}

              {/* Top Chapter Progress Bars */}
              <div className="absolute top-5 inset-x-6 flex items-center gap-2 z-20">
                {CRAFT_CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.index}
                    type="button"
                    aria-label={`View chapter ${ch.index}: ${ch.eyebrow}`}
                    onClick={() => handleSelectChapter(idx)}
                    className="h-1 flex-1 bg-[#F5F0E8]/25 overflow-hidden cursor-pointer"
                  >
                    <span
                      className={`block h-full bg-[#C8AE8C] transition-transform duration-400 origin-left ${
                        idx <= activeIndex ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                ))}
              </div>

              {/* Bottom Editorial Spec Overlay */}
              <div className="absolute bottom-6 inset-x-7 z-20 flex items-end justify-between gap-6">
                <motion.div
                  key={`caption-${current.index}`}
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                >
                  <p className="font-mono font-bold text-xs text-[#C8AE8C] tabular-nums">
                    Chapter {current.index} / 04 · {current.eyebrow}
                  </p>
                  <p className="font-serif font-bold text-xl text-[#FAF7F2] mt-1">{current.caption}</p>
                </motion.div>
                <motion.div
                  key={`metric-${current.index}`}
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                  className="text-right shrink-0"
                >
                  <p className="font-mono font-bold text-3xl sm:text-4xl text-[#C8AE8C] tabular-nums leading-none tracking-tight">
                    {current.metric}
                  </p>
                  <p className="text-[11px] font-medium text-[#F5F0E8]/78 mt-1.5 max-w-[195px]">
                    {current.metricLabel}
                  </p>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
