import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/api';
import type { MenuItem } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { ProductDetailModal } from '../components/ProductDetailModal';
import {
  CurtainReveal,
  EDITORIAL_EASE,
  InteractiveCard,
  ParallaxFrame,
  Reveal,
  TextMaskReveal,
} from '../components/Reveal';
import { HeroDualityStage, type HeroWorld } from '../components/HeroDualityStage';
import { CraftStoryPinned } from '../components/CraftStoryPinned';
import {
  BistroHouseSeal,
  BotanicalDivider,
  CoffeeSprigIllustration,
  CroissantLineArt,
} from '../components/BrandFlourishes';
import {
  AnimatedArrowRightIcon,
  AnimatedArrowUpRightIcon,
  AnimatedClockIcon,
  AnimatedMapPinIcon,
  AnimatedPhoneIcon,
  AnimatedPlusIcon,
} from '../components/AnimatedIcons';

const MARQUEE_PHRASES = [
  '100% Vegetarian & Eggless Kitchen',
  'Chikmagalur Single-Origin Espresso',
  '27-Layer Cultured Butter Viennoiserie',
  'Baked Fresh Daily at 8:00 AM',
  'Satellite · Sunrise Avenue, Ahmedabad',
  'Counter Pickup Ready in ~20 Mins',
];

export function HomePage() {
  const { categories, menuItems, siteContent, settings, loading } = useStore();
  const [activeWorld, setActiveWorld] = useState<HeroWorld>('brew');
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null);
  const prefersReduced = useReducedMotion();

  const handleFlipWorld = (next?: HeroWorld) => {
    setActiveWorld((prev) => next ?? (prev === 'brew' ? 'butter' : 'brew'));
  };

  const scrollToIntro = () => {
    document.getElementById('cafe-intro')?.scrollIntoView({ behavior: 'smooth' });
  };

  const featuredProducts = useMemo(() => {
    if (!siteContent?.featuredItemIds?.length) {
      return menuItems.filter((m) => m.featured).slice(0, 6);
    }
    const map = new Map(menuItems.map((m) => [m.id, m]));
    return siteContent.featuredItemIds
      .map((id) => map.get(id))
      .filter((x): x is MenuItem => Boolean(x))
      .slice(0, 6);
  }, [menuItems, siteContent]);

  const signatureProducts = useMemo(() => {
    if (!siteContent?.signatureItemIds?.length) {
      return menuItems.filter((m) => m.signature).slice(0, 4);
    }
    const map = new Map(menuItems.map((m) => [m.id, m]));
    return siteContent.signatureItemIds
      .map((id) => map.get(id))
      .filter((x): x is MenuItem => Boolean(x))
      .slice(0, 4);
  }, [menuItems, siteContent]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const countByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of menuItems) {
      counts.set(item.categoryId, (counts.get(item.categoryId) || 0) + 1);
    }
    return counts;
  }, [menuItems]);

  const previewCategoryItem = useMemo(() => {
    const activeCatId = hoveredCategoryId || categories[0]?.id;
    if (!activeCatId) return null;
    return (
      menuItems.find((m) => m.categoryId === activeCatId && m.signature) ||
      menuItems.find((m) => m.categoryId === activeCatId) ||
      null
    );
  }, [hoveredCategoryId, categories, menuItems]);

  const directionsUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(
    settings?.address || 'Satellite, Ahmedabad, Gujarat, India'
  )}`;

  return (
    <div>
      {/* 1. STRICT FULL-VIEWPORT (100svh) INTERACTIVE SEEING DOUBLE FIRST SCREEN */}
      <HeroDualityStage
        activeWorld={activeWorld}
        onFlipWorld={handleFlipWorld}
        subheadline={siteContent?.heroSubheadline}
        onScrollDown={scrollToIntro}
      />

      {/* QUIET EDITORIAL MARQUEE RIBBON IN WARM ROASTED UMBER */}
      <div
        aria-hidden="true"
        className="bg-[#3B2E26] text-[#F5F0E8] border-b border-[#26201B]/12 overflow-hidden py-3"
      >
        <div className="bb-marquee-track flex items-center gap-10 text-xs font-medium tracking-wide">
          {[...MARQUEE_PHRASES, ...MARQUEE_PHRASES].map((phrase, idx) => (
            <span key={`${phrase}-${idx}`} className="inline-flex items-center gap-10 whitespace-nowrap">
              <span>{phrase}</span>
              <span className="text-[#C8AE8C]">·</span>
            </span>
          ))}
        </div>
      </div>

      {/* 2. TIGHT SCULPTURAL CAFÉ INTRODUCTION & HOUSE LEDGER (BALANCED, ZERO EXCESS WHITESPACE) */}
      <section id="cafe-intro" className="py-12 md:py-16 bg-[#F5F0E8] border-b border-[#26201B]/10">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left 7 Cols: Editorial Headline, Copy, and Inline Actions */}
            <div className="lg:col-span-7">
              <Reveal y={10}>
                <p className="text-xs font-semibold text-[#9E7B56]">
                  Morning Espresso &amp; Cultured Viennoiserie
                </p>
              </Reveal>
              <TextMaskReveal delay={0.05}>
                <h2 className="font-serif text-3xl sm:text-4xl md:text-[3.1rem] font-bold text-[#26201B] mt-2 leading-[1.06]">
                  {siteContent?.heroHeadline || 'Coffee. Pastries. Good Moments.'}
                </h2>
              </TextMaskReveal>
              <Reveal delay={0.1}>
                <p className="mt-4 text-base text-[#6E6359] leading-relaxed max-w-xl">
                  {siteContent?.heroDescription ||
                    'Small-batch Indian single-origin espresso, 27-layer eggless butter viennoiserie, and warm sourdough plates served in a sunlit corner of Sunrise Avenue.'}
                </p>
              </Reveal>
              <Reveal delay={0.14} className="mt-7 flex flex-wrap items-center gap-3.5">
                <motion.div whileTap={prefersReduced ? undefined : { scale: 0.98 }}>
                  <Link
                    to="/menu"
                    className="inline-flex items-center gap-2.5 bg-[#3B2E26] text-[#FAF7F2] hover:bg-[#26201B] px-6 py-3 text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    Explore Menu
                    <AnimatedArrowRightIcon className="w-4 h-4" />
                  </Link>
                </motion.div>
                <motion.div whileTap={prefersReduced ? undefined : { scale: 0.98 }}>
                  <Link
                    to="/reservations"
                    className="inline-flex items-center gap-2 border border-[#26201B]/25 text-[#26201B] hover:bg-[#3B2E26] hover:text-[#FAF7F2] hover:border-[#3B2E26] px-6 py-3 text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    Reserve a Table
                  </Link>
                </motion.div>
              </Reveal>
            </div>

            {/* Right 5 Cols: Architectural Café House Ledger Card */}
            <Reveal delay={0.12} className="lg:col-span-5">
              <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 md:p-7">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#26201B]/10">
                  <div>
                    <p className="text-xs font-semibold text-[#9E7B56]">House Ledger</p>
                    <p className="font-serif font-bold text-lg text-[#26201B] mt-0.5">
                      Satellite, Ahmedabad
                    </p>
                  </div>
                  <BistroHouseSeal className="w-13 h-13 text-[#9E7B56]/80 shrink-0" />
                </div>

                <dl className="divide-y divide-[#26201B]/10 text-sm">
                  {[
                    { label: 'First Morning Bake', value: '8:00 AM Daily' },
                    { label: 'Kitchen Standard', value: '100% Veg & Eggless' },
                    {
                      label: 'Counter Pickup',
                      value: `Ready in ~${settings?.prepTimeMinutes || 20} mins`,
                    },
                    {
                      label: 'Dining Room',
                      value: settings?.openingHours.weekdays?.split(': ')[1] || '8:00 AM – 10:30 PM',
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="py-3 last:pb-0 flex items-baseline justify-between gap-4"
                    >
                      <dt className="text-xs font-medium text-[#6E6359]">{row.label}</dt>
                      <dd className="font-mono font-bold text-sm text-[#26201B] tabular-nums text-right">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. FEATURED PRODUCTS — LA LISTE ASYMMETRICAL MAGAZINE SPREAD */}
      <section className="py-14 md:py-20 bg-[#FAF7F2] border-b border-[#26201B]/10">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10 md:mb-12">
            <div>
              <Reveal y={10}>
                <p className="text-xs font-semibold text-[#9E7B56]">
                  Curated from the Morning Counter
                </p>
              </Reveal>
              <TextMaskReveal delay={0.06}>
                <h2 className="font-serif text-3xl md:text-[2.75rem] font-bold text-[#26201B] mt-1.5 leading-tight">
                  Featured House <span className="italic">Favourites</span>
                </h2>
              </TextMaskReveal>
            </div>
            <Link
              to="/menu"
              className="bb-editorial-link inline-flex items-center gap-2 text-sm font-medium text-[#3B2E26] whitespace-nowrap self-start md:self-auto"
            >
              View all {menuItems.length || 43} menu creations
              <AnimatedArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-96 bg-[#EBE4D8] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              {/* Dominant 7-Column Photo-First Magazine Feature with Scroll Parallax */}
              {featuredProducts[0] && (
                <div className="lg:col-span-7">
                  <InteractiveCard
                    onClick={() => setSelectedProduct(featuredProducts[0])}
                    className="group cursor-pointer h-full flex flex-col"
                  >
                    <CurtainReveal className="border border-[#26201B]/10">
                      <ParallaxFrame offset={12}>
                        <EditorialImage
                          src={featuredProducts[0].image}
                          alt={featuredProducts[0].name}
                          aspectClassName="aspect-[16/11]"
                          className="scale-105 group-hover:scale-[1.09]"
                          priority
                        />
                      </ParallaxFrame>
                    </CurtainReveal>
                    <div className="pt-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-4 text-xs text-[#6E6359]">
                          <span>
                            {categoryMap.get(featuredProducts[0].categoryId) || 'Featured'} · 100% Eggless
                          </span>
                          <span className="font-mono text-base text-[#3B2E26] tabular-nums font-bold">
                            {formatINR(featuredProducts[0].price)}
                          </span>
                        </div>
                        <h3 className="font-serif text-2xl md:text-3xl font-bold text-[#26201B] group-hover:text-[#9E7B56] transition-colors mt-2">
                          {featuredProducts[0].name}
                        </h3>
                        <p className="mt-2.5 text-sm md:text-base text-[#6E6359] leading-relaxed max-w-xl">
                          {featuredProducts[0].description}
                        </p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-[#26201B]/12 flex items-center justify-between text-sm">
                        <span className="text-xs text-[#6E6359]">Prepared fresh to order</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3B2E26] group-hover:text-[#9E7B56] transition-colors">
                          <AnimatedPlusIcon className="w-4 h-4" />
                          Customise &amp; Add to Bag
                        </span>
                      </div>
                    </div>
                  </InteractiveCard>
                </div>
              )}

              {/* Right 5-Column Hairline-Divided Editorial Companion Stack */}
              <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-[#26201B]/12 border-t lg:border-t-0 lg:border-l lg:pl-10 border-[#26201B]/12">
                {featuredProducts.slice(1, 4).map((item, idx) => (
                  <Reveal key={item.id} delay={idx * 0.06} className="py-5 first:pt-0 last:pb-0">
                    <InteractiveCard
                      onClick={() => setSelectedProduct(item)}
                      className="group cursor-pointer grid grid-cols-12 gap-4 sm:gap-5 items-center"
                    >
                      <div className="col-span-5 overflow-hidden border border-[#26201B]/10">
                        <EditorialImage
                          src={item.image}
                          alt={item.name}
                          aspectClassName="aspect-[4/3]"
                          className="group-hover:scale-[1.06]"
                          priority
                        />
                      </div>
                      <div className="col-span-7 flex flex-col justify-between">
                        <p className="text-xs text-[#6E6359]">
                          {categoryMap.get(item.categoryId) || 'Menu'}
                        </p>
                        <h3 className="font-serif text-lg sm:text-xl font-bold text-[#26201B] group-hover:text-[#9E7B56] transition-colors mt-1 leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#6E6359] mt-1 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="font-mono text-sm tabular-nums font-bold text-[#3B2E26]">
                            {formatINR(item.price)}
                          </span>
                          <span className="text-xs font-semibold text-[#6E6359] group-hover:text-[#26201B]">
                            Customise +
                          </span>
                        </div>
                      </div>
                    </InteractiveCard>
                  </Reveal>
                ))}
              </div>
            </div>
          )}

          {/* Secondary Alternating 2-Up La Liste Spread */}
          {featuredProducts.length > 4 && (
            <div className="mt-10 pt-10 border-t border-[#26201B]/10 grid grid-cols-1 md:grid-cols-12 gap-7">
              {featuredProducts.slice(4, 6).map((item, idx) => (
                <Reveal
                  key={item.id}
                  delay={idx * 0.08}
                  className={idx === 0 ? 'md:col-span-7' : 'md:col-span-5'}
                >
                  <InteractiveCard
                    onClick={() => setSelectedProduct(item)}
                    className="group cursor-pointer bg-[#F5F0E8] border border-[#26201B]/10 h-full grid grid-cols-1 sm:grid-cols-12 overflow-hidden"
                  >
                    <div className={idx === 0 ? 'sm:col-span-6' : 'sm:col-span-5'}>
                      <EditorialImage
                        src={item.image}
                        alt={item.name}
                        aspectClassName="aspect-[4/3] sm:h-full"
                        className="group-hover:scale-[1.05]"
                      />
                    </div>
                    <div
                      className={`${
                        idx === 0 ? 'sm:col-span-6' : 'sm:col-span-7'
                      } p-5 sm:p-6 flex flex-col justify-between`}
                    >
                      <div>
                        <p className="text-xs text-[#6E6359]">
                          {categoryMap.get(item.categoryId)} · 100% Veg &amp; Eggless
                        </p>
                        <h3 className="font-serif text-xl font-bold text-[#26201B] group-hover:text-[#9E7B56] transition-colors mt-1.5">
                          {item.name}
                        </h3>
                        <p className="text-sm text-[#6E6359] mt-2 leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-[#26201B]/10 flex items-center justify-between">
                        <span className="font-mono text-sm tabular-nums font-bold text-[#3B2E26]">
                          {formatINR(item.price)}
                        </span>
                        <span className="text-xs font-semibold text-[#9E7B56] group-hover:text-[#26201B] transition-colors">
                          Customise &amp; Add
                        </span>
                      </div>
                    </div>
                  </InteractiveCard>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. NITEHAWK PINNED SCROLL STORYTELLING BAND (DEEP ROAST ESPRESSO) */}
      <CraftStoryPinned />

      {/* 5. BLANCHETTE SOHO MENU CHAPTER INDEX + LIVE HOVER VIGNETTE & HOUSE SIGNATURES */}
      <section className="py-14 md:py-20 bg-[#EBE4D8]/80 border-b border-[#26201B]/10">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left: Editorial Seven-Chapter Index */}
            <div className="lg:col-span-7">
              <div className="flex items-end justify-between gap-4 mb-7">
                <div>
                  <Reveal y={10}>
                    <p className="text-xs font-semibold text-[#9E7B56]">
                      Seven Crafted Chapters
                    </p>
                  </Reveal>
                  <TextMaskReveal delay={0.06}>
                    <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#26201B] mt-1.5">
                      Browse the Café Menu
                    </h2>
                  </TextMaskReveal>
                </div>
                <CoffeeSprigIllustration className="w-20 h-10 text-[#9E7B56]/75 hidden sm:block shrink-0" />
              </div>

              <div className="divide-y divide-[#26201B]/14 border-t border-b border-[#26201B]/14">
                {categories.map((cat, idx) => {
                  const isHighlighted =
                    hoveredCategoryId === cat.id || (!hoveredCategoryId && idx === 0);
                  return (
                    <Reveal key={cat.id} delay={idx * 0.03}>
                      <Link
                        to={`/menu?category=${cat.slug}`}
                        onMouseEnter={() => setHoveredCategoryId(cat.id)}
                        onFocus={() => setHoveredCategoryId(cat.id)}
                        className="group py-4.5 flex items-baseline justify-between gap-6 transition-all duration-200 hover:pl-2"
                      >
                        <div className="flex items-baseline gap-4 min-w-0">
                          <span
                            className={`font-mono text-xs font-bold tabular-nums shrink-0 transition-colors ${
                              isHighlighted ? 'text-[#9E7B56]' : 'text-[#6E6359]'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-serif text-xl md:text-2xl font-bold text-[#26201B] group-hover:text-[#9E7B56] transition-colors">
                              {cat.name}
                            </h3>
                            <p className="text-sm text-[#6E6359] mt-0.5 line-clamp-1">
                              {cat.description}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono font-bold text-xs tabular-nums text-[#6E6359]">
                            {countByCategory.get(cat.id) || 0} items
                          </span>
                          <AnimatedArrowRightIcon className="w-4 h-4 text-[#9E7B56] opacity-70 group-hover:opacity-100" />
                        </div>
                      </Link>
                    </Reveal>
                  );
                })}
              </div>
            </div>

            {/* Right: Live Chapter Tasting Preview + Regulars' Signature List */}
            <div className="lg:col-span-5 space-y-6">
              {previewCategoryItem && (
                <Reveal>
                  <div className="bg-[#FAF7F2] border border-[#26201B]/10 overflow-hidden">
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#EBE4D8]">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={previewCategoryItem.id}
                          initial={prefersReduced ? { opacity: 1 } : { opacity: 0.25, scale: 1.03 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={prefersReduced ? { opacity: 1 } : { opacity: 0.25 }}
                          transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
                          className="w-full h-full"
                        >
                          <img
                            src={previewCategoryItem.image}
                            alt={previewCategoryItem.name}
                            loading="eager"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </motion.div>
                      </AnimatePresence>
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1E1916]/78 via-transparent to-transparent pointer-events-none" />
                      <div className="absolute bottom-4 inset-x-5 flex items-end justify-between gap-3 text-[#FAF7F2]">
                        <div>
                          <p className="font-mono font-semibold text-[11px] text-[#DFCCB1]">
                            Chapter Tasting Note · {categoryMap.get(previewCategoryItem.categoryId)}
                          </p>
                          <p className="font-serif font-bold text-lg mt-0.5">{previewCategoryItem.name}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(previewCategoryItem)}
                          className="text-xs font-mono font-bold bg-[#3B2E26] text-[#FAF7F2] hover:bg-[#26201B] px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors"
                        >
                          {formatINR(previewCategoryItem.price)} +
                        </button>
                      </div>
                    </div>
                  </div>
                </Reveal>
              )}

              <Reveal delay={0.06}>
                <div className="bg-[#FAF7F2] border border-[#26201B]/10 p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#9E7B56]">
                        House Signatures
                      </p>
                      <h3 className="font-serif text-2xl font-bold text-[#26201B] mt-1">
                        What regulars order first
                      </h3>
                    </div>
                    <CroissantLineArt className="w-14 h-7 text-[#9E7B56]/70 shrink-0" />
                  </div>
                  <div className="mt-5 divide-y divide-[#26201B]/10">
                    {signatureProducts.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedProduct(item)}
                        className="w-full py-3 first:pt-0 last:pb-0 flex items-center gap-4 text-left group"
                      >
                        <EditorialImage
                          src={item.image}
                          alt={item.name}
                          aspectClassName="w-14 h-14 shrink-0"
                          className="group-hover:scale-105"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-serif text-base font-bold text-[#26201B] group-hover:text-[#9E7B56] transition-colors">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#6E6359] truncate mt-0.5">
                            {item.dietaryNote}
                          </p>
                        </div>
                        <span className="font-mono text-sm tabular-nums text-[#3B2E26] font-bold shrink-0">
                          {formatINR(item.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* 6. SEASONAL SPECIALS & PAIRINGS (WARM ROASTED UMBER TONAL BAND) */}
      {siteContent?.seasonalSpecials && siteContent.seasonalSpecials.length > 0 && (
        <section className="py-14 md:py-20 bg-[#2C231D] text-[#F5F0E8]">
          <div className="max-w-[1380px] mx-auto px-5 md:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <Reveal y={10}>
                  <p className="text-xs font-semibold text-[#C8AE8C]">
                    Seasonal Highlights
                  </p>
                </Reveal>
                <TextMaskReveal delay={0.06}>
                  <h2 className="font-serif text-3xl md:text-4xl font-bold mt-1.5">
                    Pairings Worth Stopping For
                  </h2>
                </TextMaskReveal>
              </div>
              <Link
                to="/menu"
                className="bb-editorial-link text-sm text-[#C8AE8C] hover:text-[#FAF7F2] inline-flex items-center gap-1.5 whitespace-nowrap self-start md:self-auto"
              >
                Order from the menu
                <AnimatedArrowRightIcon className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {siteContent.seasonalSpecials.map((special, idx) => {
                const linkedItem = menuItems.find((m) => m.id === special.menuItemId);
                return (
                  <Reveal key={special.id} delay={idx * 0.06}>
                    <InteractiveCard className="bg-[#241C17] border border-[#F5F0E8]/12 h-full flex flex-col group">
                      <CurtainReveal delay={idx * 0.05}>
                        <EditorialImage
                          src={special.image}
                          alt={special.title}
                          aspectClassName="aspect-[4/3]"
                          className="group-hover:scale-[1.05]"
                        />
                      </CurtainReveal>
                      <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-xs font-medium text-[#C8AE8C]">{special.subtitle}</p>
                          <h3 className="font-serif text-xl font-bold mt-1.5 leading-snug text-[#FAF7F2]">
                            {special.title}
                          </h3>
                          <p className="text-sm text-[#F5F0E8]/74 mt-2 leading-relaxed">
                            {special.description}
                          </p>
                        </div>
                        <div className="mt-5 pt-4 border-t border-[#F5F0E8]/12 flex items-center justify-between">
                          <span className="font-mono font-bold text-sm tabular-nums text-[#DFCCB1]">
                            {special.priceLabel}
                          </span>
                          {linkedItem ? (
                            <button
                              type="button"
                              onClick={() => setSelectedProduct(linkedItem)}
                              className="text-xs font-medium text-[#FAF7F2] hover:text-[#DFCCB1] underline underline-offset-4"
                            >
                              Order now
                            </button>
                          ) : (
                            <Link
                              to="/menu"
                              className="text-xs font-medium text-[#FAF7F2] hover:text-[#DFCCB1] underline underline-offset-4"
                            >
                              Explore
                            </Link>
                          )}
                        </div>
                      </div>
                    </InteractiveCard>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 7. AROUND THE TABLES — REGULARS' NOTES */}
      {siteContent?.testimonials && siteContent.testimonials.length > 0 && (
        <section className="py-14 md:py-20 bg-[#F5F0E8] border-b border-[#26201B]/10">
          <div className="max-w-[1380px] mx-auto px-5 md:px-10">
            <div className="max-w-2xl mb-10">
              <Reveal y={10}>
                <p className="text-xs font-semibold text-[#9E7B56]">
                  Around the Tables
                </p>
              </Reveal>
              <TextMaskReveal delay={0.06}>
                <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#26201B] mt-1.5">
                  Notes from Our Regulars
                </h2>
              </TextMaskReveal>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x md:divide-[#26201B]/12">
              {siteContent.testimonials.map((t, idx) => (
                <Reveal
                  key={t.id}
                  delay={idx * 0.06}
                  className={idx === 0 ? 'md:pr-9' : idx === 1 ? 'md:px-9' : 'md:pl-9'}
                >
                  <figure className="h-full flex flex-col justify-between">
                    <blockquote className="font-serif text-lg sm:text-xl text-[#26201B] leading-relaxed">
                      “{t.quote}”
                    </blockquote>
                    <figcaption className="mt-6 pt-4 border-t border-[#26201B]/10">
                      <p className="text-sm font-semibold text-[#26201B]">{t.author}</p>
                      <p className="text-xs text-[#6E6359] mt-0.5">
                        {t.role} · Orders {t.favoriteItem}
                      </p>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>

            <BotanicalDivider className="mt-12" />
          </div>
        </section>
      )}

      {/* 8. FINAL FULL-WIDTH VISIT US SECTION */}
      <section id="visit-us" className="py-14 md:py-20 bg-[#EBE4D8]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <Reveal className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-[#9E7B56]">
                  Visit Satellite Café
                </p>
                <TextMaskReveal delay={0.06}>
                  <h2 className="font-serif text-3xl md:text-[2.75rem] font-bold text-[#26201B] mt-1.5 leading-tight">
                    Pull up a chair on <span className="italic">Sunrise Avenue.</span>
                  </h2>
                </TextMaskReveal>
                <p className="mt-3.5 text-base text-[#6E6359] leading-relaxed max-w-lg">
                  Walk in for morning espresso and warm eggless croissants, order ahead for counter pickup, or book a quiet table for your weekend group.
                </p>

                <dl className="mt-8 space-y-5 border-t border-[#26201B]/12 pt-7 text-sm">
                  <div className="flex items-start gap-4">
                    <AnimatedMapPinIcon className="w-5 h-5 text-[#9E7B56] shrink-0 mt-0.5" />
                    <div>
                      <dt className="font-medium text-[#26201B]">Address</dt>
                      <dd className="text-[#6E6359] mt-0.5">
                        {settings?.address || '24, Sunrise Avenue, Satellite, Ahmedabad, Gujarat, India'}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <AnimatedClockIcon className="w-5 h-5 text-[#9E7B56] shrink-0 mt-0.5" />
                    <div>
                      <dt className="font-medium text-[#26201B]">Opening Hours</dt>
                      <dd className="text-[#6E6359] mt-0.5 space-y-0.5">
                        <p>{settings?.openingHours.weekdays || 'Mon – Fri: 8:00 AM – 10:30 PM'}</p>
                        <p>{settings?.openingHours.weekends || 'Sat – Sun: 8:00 AM – 11:30 PM'}</p>
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <AnimatedPhoneIcon className="w-5 h-5 text-[#9E7B56] shrink-0 mt-0.5" />
                    <div>
                      <dt className="font-medium text-[#26201B]">Café Desk</dt>
                      <dd className="text-[#6E6359] mt-0.5 font-mono tabular-nums">
                        {settings?.phone || '1234567890'} · {settings?.email || 'hello@brewandbutter.demo'}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/reservations"
                  className="bg-[#3B2E26] text-[#FAF7F2] hover:bg-[#26201B] px-6 py-3 text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Reserve a Table
                </Link>
                <a
                  href={`tel:${settings?.phone || '1234567890'}`}
                  className="border border-[#26201B]/25 text-[#26201B] hover:bg-[#3B2E26] hover:text-[#FAF7F2] hover:border-[#3B2E26] px-6 py-3 text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Call Café
                </a>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3B2E26] px-2 py-2 hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Get Directions
                  <AnimatedArrowUpRightIcon className="w-4 h-4" />
                </a>
              </div>
            </Reveal>

            {/* Warm Tonal Architectural Neighborhood Map Illustration */}
            <Reveal delay={0.08} className="lg:col-span-6">
              <div className="h-full min-h-[360px] bg-[#FAF7F2] border border-[#26201B]/12 p-6 md:p-7 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[#6E6359] pb-4 border-b border-[#26201B]/10">
                  <span>Satellite · Ahmedabad, Gujarat</span>
                  <span className="font-mono tabular-nums">23.0258° N, 72.5293° E</span>
                </div>

                <div className="my-5 flex-1 relative bg-[#F5F0E8] border border-[#26201B]/10 overflow-hidden min-h-[220px]">
                  <svg
                    viewBox="0 0 600 320"
                    className="w-full h-full object-cover"
                    role="img"
                    aria-label="Architectural street map showing Brew & Butter at 24 Sunrise Avenue, Satellite, Ahmedabad"
                  >
                    <rect width="600" height="320" fill="#F5F0E8" />
                    <rect x="40" y="34" width="130" height="82" fill="#E3D9C8" />
                    <rect x="415" y="196" width="145" height="90" fill="#E3D9C8" />
                    <rect x="200" y="34" width="175" height="82" fill="#EBE4D8" />
                    <rect x="405" y="34" width="155" height="120" fill="#EBE4D8" />
                    <rect x="40" y="150" width="130" height="136" fill="#EBE4D8" />
                    <rect x="200" y="150" width="175" height="136" fill="#EBE4D8" />
                    <line x1="0" y1="133" x2="600" y2="133" stroke="#FAF7F2" strokeWidth="16" />
                    <line x1="0" y1="133" x2="600" y2="133" stroke="#26201B" strokeOpacity="0.14" strokeWidth="1" />
                    <line x1="185" y1="0" x2="185" y2="320" stroke="#FAF7F2" strokeWidth="14" />
                    <line x1="390" y1="0" x2="390" y2="320" stroke="#FAF7F2" strokeWidth="12" />
                    <line x1="390" y1="176" x2="600" y2="176" stroke="#FAF7F2" strokeWidth="10" />
                    <text x="235" y="137" fill="#6E6359" fontSize="10" fontFamily="sans-serif" letterSpacing="2">
                      SUNRISE AVENUE
                    </text>
                    <text x="64" y="80" fill="#6E6359" fontSize="10" fontFamily="sans-serif">
                      SATELLITE GARDEN
                    </text>
                    <text x="435" y="246" fill="#6E6359" fontSize="10" fontFamily="sans-serif">
                      PRAHLAD NAGAR RD
                    </text>
                    <g transform="translate(295, 133)">
                      <circle r="24" fill="#9E7B56" fillOpacity="0.2" />
                      <circle r="10" fill="#3B2E26" />
                      <circle r="4" fill="#FAF7F2" />
                    </g>
                    <g transform="translate(314, 108)">
                      <rect x="0" y="0" width="144" height="36" fill="#26201B" />
                      <text x="12" y="16" fill="#FAF7F2" fontSize="11" fontFamily="Georgia, serif">
                        Brew &amp; Butter
                      </text>
                      <text x="12" y="29" fill="#DFCCB1" fontSize="9" fontFamily="sans-serif">
                        24, Sunrise Avenue
                      </text>
                    </g>
                  </svg>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6359]">
                  <span>Complimentary two-wheeler &amp; shaded street parking outside</span>
                  <span className="text-[#3B2E26] font-medium">Walk-ins Welcome Daily</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <ProductDetailModal
        item={selectedProduct}
        categoryName={selectedProduct ? categoryMap.get(selectedProduct.categoryId) : undefined}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
