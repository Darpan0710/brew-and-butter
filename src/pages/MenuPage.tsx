import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../lib/api';
import { getLastOrder } from '../lib/lastOrder';
import type { MenuItem } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { ProductDetailModal } from '../components/ProductDetailModal';
import {
  CurtainReveal,
  EDITORIAL_EASE,
  HairlineDraw,
  InteractiveCard,
  Reveal,
  TextMaskReveal,
} from '../components/Reveal';
import { CoffeeSprigIllustration, CroissantLineArt } from '../components/BrandFlourishes';
import {
  AnimatedCloseIcon,
  AnimatedPlusIcon,
  AnimatedRefreshIcon,
  AnimatedSearchIcon,
  AnimatedSlidersIcon,
} from '../components/AnimatedIcons';

export function MenuPage() {
  const { categories, menuItems, loading, usingCachedData } = useStore();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefersReduced = useReducedMotion();

  const initialCat = searchParams.get('category') || 'all';
  const [activeCategory, setActiveCategory] = useState(initialCat);

  useEffect(() => {
    setActiveCategory(searchParams.get('category') || 'all');
  }, [searchParams]);
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null);
  const [reordering, setReordering] = useState(false);

  const lastOrder = useMemo(() => getLastOrder(), []);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const menuItemMap = useMemo(
    () => new Map(menuItems.map((m) => [m.id, m])),
    [menuItems]
  );

  const reorderableItems = useMemo(() => {
    if (!lastOrder || menuItems.length === 0) return [];
    return lastOrder.items
      .map((entry) => {
        const live = menuItemMap.get(entry.menuItemId);
        if (!live || !live.available) return null;
        return { live, entry };
      })
      .filter((x): x is { live: MenuItem; entry: (typeof lastOrder.items)[number] } => Boolean(x));
  }, [lastOrder, menuItems.length, menuItemMap]);

  const railPreviewItem = useMemo(() => {
    if (menuItems.length === 0) return null;
    const activeCatObj =
      (hoveredCategoryId && categoryMap.get(hoveredCategoryId)) ||
      (activeCategory !== 'all' && categories.find((c) => c.slug === activeCategory)) ||
      categories[0];
    if (!activeCatObj) return null;
    return (
      menuItems.find((m) => m.categoryId === activeCatObj.id && m.signature && m.available) ||
      menuItems.find((m) => m.categoryId === activeCatObj.id && m.available) ||
      menuItems.find((m) => m.categoryId === activeCatObj.id) ||
      null
    );
  }, [hoveredCategoryId, activeCategory, categories, categoryMap, menuItems]);

  const countByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of menuItems) {
      counts.set(item.categoryId, (counts.get(item.categoryId) || 0) + 1);
    }
    return counts;
  }, [menuItems]);

  const handleCategoryChange = (slug: string) => {
    setActiveCategory(slug);
    if (slug === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', slug);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredByCategory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories
      .filter((c) => activeCategory === 'all' || c.slug === activeCategory)
      .map((cat) => {
        const items = menuItems.filter((item) => {
          if (item.categoryId !== cat.id) return false;
          if (onlyAvailable && !item.available) return false;
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            cat.name.toLowerCase().includes(q)
          );
        });
        return { category: cat, items };
      })
      .filter((group) => group.items.length > 0);
  }, [categories, menuItems, activeCategory, searchQuery, onlyAvailable]);

  const totalMatches = useMemo(
    () => filteredByCategory.reduce((sum, g) => sum + g.items.length, 0),
    [filteredByCategory]
  );

  const handleQuickAdd = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation();
    if (!item.available) return;
    const defaults = item.customizations
      .filter((g) => g.type === 'single' && g.options.length > 0)
      .map((g) => ({
        groupId: g.id,
        groupName: g.name,
        optionId: g.options[0].id,
        optionLabel: g.options[0].label,
        priceDelta: g.options[0].priceDelta,
      }));
    addToCart(item, 1, defaults);
    showToast(`Added ${item.name} to your bag.`);
  };

  const handleReorderLastOrder = () => {
    if (!lastOrder || reorderableItems.length === 0) return;
    setReordering(true);
    let addedCount = 0;
    for (const { live, entry } of reorderableItems) {
      addToCart(live, entry.quantity, entry.selectedCustomizations);
      addedCount += entry.quantity;
    }
    showToast(
      `Added ${addedCount} item${addedCount === 1 ? '' : 's'} from order ${lastOrder.orderNumber} to your bag.`
    );
    window.setTimeout(() => setReordering(false), 550);
  };

  return (
    <div className="pb-24">
      {/* Blanchette Editorial Menu Header — Immediate Mount Choreography */}
      <section className="border-b border-[#26201B]/12 bg-[#FAF7F2]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-10 md:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7">
              <Reveal immediate delay={0.04} y={10}>
                <div className="flex items-center gap-4">
                  <p className="text-xs font-semibold text-[#9E7B56]">
                    100% Vegetarian · 100% Eggless Kitchen &amp; Bakery
                  </p>
                  <CoffeeSprigIllustration className="w-16 h-8 text-[#9E7B56]/70 hidden sm:block" />
                </div>
              </Reveal>
              <TextMaskReveal immediate delay={0.1}>
                <h1 className="font-serif text-4xl md:text-5xl font-bold text-[#26201B] mt-2">
                  The Café <span className="italic">Menu</span>
                </h1>
              </TextMaskReveal>
              <Reveal immediate delay={0.2} y={14}>
                <p className="mt-4 text-base text-[#6E6359] leading-relaxed max-w-2xl">
                  Every beverage is pulled to order and every pastry, sauce, dressing, and dessert is prepared strictly eggless in our Satellite kitchen. Select any dish to customise milk, shots, or toppings.
                </p>
              </Reveal>
            </div>
            <Reveal immediate delay={0.24} y={14} className="lg:col-span-5 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <AnimatedSearchIcon className="w-4 h-4 text-[#6E6359] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search coffee, croissants, tiramisu..."
                  aria-label="Search menu items"
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 pl-10 pr-9 py-3 text-sm text-[#26201B] placeholder:text-[#6E6359]/75 focus:border-[#3B2E26] focus:outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6359] hover:text-[#26201B]"
                  >
                    <AnimatedCloseIcon className="w-4 h-4" />
                  </button>
                )}
              </div>
              <motion.button
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                onClick={() => setOnlyAvailable((v) => !v)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  onlyAvailable
                    ? 'bg-[#3B2E26] text-[#F5F0E8] border-[#3B2E26]'
                    : 'bg-[#F5F0E8] text-[#26201B] border-[#26201B]/20 hover:border-[#26201B]/40'
                }`}
              >
                <AnimatedSlidersIcon className="w-3.5 h-3.5" />
                In Stock Only
              </motion.button>
            </Reveal>
          </div>

          {usingCachedData && (
            <p className="mt-5 text-xs text-[#3B2E26]">
              Showing cached menu for offline browsing.
            </p>
          )}
        </div>
      </section>

      {/* Mobile / Tablet Horizontal Chapter Strip */}
      <div className="lg:hidden border-b border-[#26201B]/12 bg-[#F5F0E8]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-3.5 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
              activeCategory === 'all'
                ? 'bg-[#3B2E26] text-[#F5F0E8] border-[#3B2E26]'
                : 'bg-transparent text-[#6E6359] border-transparent hover:text-[#26201B] hover:border-[#26201B]/15'
            }`}
          >
            All Chapters ({menuItems.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.slug)}
              className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
                activeCategory === cat.slug
                  ? 'bg-[#3B2E26] text-[#F5F0E8] border-[#3B2E26]'
                  : 'bg-transparent text-[#6E6359] border-transparent hover:text-[#26201B] hover:border-[#26201B]/15'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* La Liste Two-Column Architectural Layout: Sticky Chapter Rail + Editorial Spreads */}
      <div className="max-w-[1380px] mx-auto px-5 md:px-10 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Desktop Sticky Chapter Rail with Sliding Active Indicator */}
          <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-24">
            <Reveal immediate delay={0.22} y={12}>
              <HairlineDraw immediate delay={0.25} className="bg-[#26201B]/15 mb-5" />
              <p className="text-xs font-medium text-[#6E6359] mb-4">
                Menu Chapters
              </p>
              <nav
                aria-label="Menu chapters"
                className="space-y-1"
                onMouseLeave={() => setHoveredCategoryId(null)}
              >
                <button
                  type="button"
                  onClick={() => handleCategoryChange('all')}
                  onMouseEnter={() => setHoveredCategoryId(null)}
                  className={`relative w-full flex items-baseline justify-between gap-3 py-2.5 px-3 text-left text-sm transition-colors z-10 ${
                    activeCategory === 'all'
                      ? 'text-[#F5F0E8] font-semibold'
                      : 'text-[#6E6359] hover:text-[#26201B]'
                  }`}
                >
                  {activeCategory === 'all' && (
                    <motion.span
                      layoutId="activeMenuChapter"
                      transition={{ duration: 0.38, ease: EDITORIAL_EASE }}
                      className="absolute inset-0 bg-[#3B2E26] -z-10"
                    />
                  )}
                  <span>All Chapters</span>
                  <span className="font-mono font-bold text-xs tabular-nums opacity-85">
                    {menuItems.length}
                  </span>
                </button>

                {categories.map((cat, idx) => {
                  const isActive = activeCategory === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategoryChange(cat.slug)}
                      onMouseEnter={() => setHoveredCategoryId(cat.id)}
                      onFocus={() => setHoveredCategoryId(cat.id)}
                      className={`relative w-full flex items-baseline justify-between gap-3 py-2.5 px-3 text-left text-sm transition-colors z-10 ${
                        isActive
                          ? 'text-[#F5F0E8] font-semibold'
                          : 'text-[#6E6359] hover:text-[#26201B]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="activeMenuChapter"
                          transition={{ duration: 0.38, ease: EDITORIAL_EASE }}
                          className="absolute inset-0 bg-[#3B2E26] -z-10"
                        />
                      )}
                      <span className="truncate">
                        <span className="font-mono font-bold text-[11px] mr-2 opacity-75 tabular-nums">
                          0{idx + 1}
                        </span>
                        {cat.name}
                      </span>
                      <span className="font-mono font-bold text-xs tabular-nums opacity-80 shrink-0">
                        {countByCategory.get(cat.id) || 0}
                      </span>
                    </button>
                  );
                })}
              </nav>

              {/* Interactive Chapter Tasting-Note Hover Preview */}
              {railPreviewItem && (
                <div className="mt-6 bg-[#FAF7F2] border border-[#26201B]/12 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(railPreviewItem)}
                    className="w-full text-left group block"
                  >
                    <div className="relative aspect-[16/10] bg-[#EBE4D8] overflow-hidden">
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={railPreviewItem.id}
                          src={railPreviewItem.image}
                          alt={railPreviewItem.name}
                          loading="eager"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          initial={prefersReduced ? { opacity: 1 } : { opacity: 0.25, scale: 1.04 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={prefersReduced ? { opacity: 1 } : { opacity: 0.25 }}
                          transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                        />
                      </AnimatePresence>
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1E1916]/75 via-transparent to-transparent pointer-events-none" />
                      <span className="absolute bottom-2.5 left-3 font-mono font-bold text-[10px] text-[#DFCCB1] tracking-wide">
                        {categoryMap.get(railPreviewItem.categoryId)?.name}
                      </span>
                    </div>
                    <div className="p-3.5 flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-serif font-bold text-sm text-[#26201B] group-hover:text-[#9E7B56] transition-colors truncate">
                          {railPreviewItem.name}
                        </p>
                        <p className="text-[11px] text-[#6E6359] mt-0.5">
                          Click to customise
                        </p>
                      </div>
                      <span className="font-mono font-bold text-xs tabular-nums text-[#3B2E26] shrink-0">
                        {formatINR(railPreviewItem.price)}
                      </span>
                    </div>
                  </button>
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-[#26201B]/12 text-xs text-[#6E6359] space-y-2.5">
                <CroissantLineArt className="w-16 h-8 text-[#3B2E26]/70" />
                <p className="font-serif font-bold text-sm text-[#26201B]">Allergy &amp; Dietary Note</p>
                <p className="leading-relaxed">
                  Our entire bakery and kitchen is strictly vegetarian and eggless. Oat and almond milk swaps are available on espresso drinks.
                </p>
              </div>
            </Reveal>
          </aside>

          {/* Main Menu Chapters & Asymmetrical La Liste Cards */}
          <div className="lg:col-span-9 space-y-16">
            {/* Returning Guest "Order Again" Editorial Bar */}
            {lastOrder && reorderableItems.length > 0 && (
              <Reveal immediate delay={0.12} y={10}>
                <div className="bg-[#FAF7F2] border border-[#26201B]/14 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-[11px] text-[#9E7B56] tabular-nums">
                      Order Again · Last Order {lastOrder.orderNumber}
                    </p>
                    <p className="font-serif font-bold text-lg text-[#26201B] mt-1 truncate">
                      {reorderableItems
                        .map(({ entry }) => `${entry.quantity}× ${entry.name}`)
                        .join(', ')}
                    </p>
                    <p className="text-xs text-[#6E6359] mt-0.5">
                      Restores your saved picks and customisations straight into your bag.
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                    onClick={handleReorderLastOrder}
                    className="inline-flex items-center justify-center gap-2 bg-[#3B2E26] text-[#FAF7F2] hover:bg-[#26201B] px-5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <AnimatedRefreshIcon spinning={reordering} className="w-3.5 h-3.5" />
                    Reorder to Bag
                  </motion.button>
                </div>
              </Reveal>
            )}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-80 bg-[#EBE4D8] animate-pulse" />
                ))}
              </div>
            ) : totalMatches === 0 ? (
              <Reveal immediate>
                <div className="py-20 text-center bg-[#FAF7F2] border border-[#26201B]/12 p-10">
                  <h2 className="font-serif text-2xl text-[#26201B]">No matching menu items</h2>
                  <p className="text-sm text-[#6E6359] mt-2">
                    Try clearing your search or switching back to all seven menu categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setOnlyAvailable(false);
                      handleCategoryChange('all');
                    }}
                    className="mt-6 bg-[#3B2E26] text-[#F5F0E8] px-6 py-2.5 text-sm font-medium hover:bg-[#26201B]"
                  >
                    Reset Menu Filters
                  </button>
                </div>
              </Reveal>
            ) : (
              filteredByCategory.map(({ category, items }, catIndex) => (
                <section key={category.id} aria-labelledby={`cat-${category.slug}`}>
                  <Reveal immediate={catIndex === 0} delay={catIndex === 0 ? 0.15 : 0}>
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 mb-9">
                      <div>
                        <p className="font-mono font-bold text-xs text-[#9E7B56] tabular-nums">
                          Chapter 0{category.displayOrder} · {items.length} item
                          {items.length === 1 ? '' : 's'}
                        </p>
                        <h2
                          id={`cat-${category.slug}`}
                          className="font-serif text-2xl md:text-4xl font-bold text-[#26201B] mt-1"
                        >
                          {category.name}
                        </h2>
                      </div>
                      <p className="text-sm text-[#6E6359] max-w-md">{category.description}</p>
                    </div>
                    <HairlineDraw
                      immediate={catIndex === 0}
                      className="bg-[#26201B]/18 -mt-4 mb-9"
                    />
                  </Reveal>

                  {/* Asymmetrical La Liste Magazine Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
                    {items.map((item, idx) => {
                      const isEditorialLead = idx === 0 && items.length >= 4 && catIndex % 2 === 0;
                      const isAboveFold = catIndex === 0 && idx < 2;
                      return (
                        <Reveal
                          key={item.id}
                          immediate={isAboveFold}
                          delay={isAboveFold ? 0.18 + idx * 0.08 : Math.min(idx * 0.04, 0.22)}
                          className={isEditorialLead ? 'md:col-span-2' : ''}
                        >
                          <InteractiveCard
                            onClick={() => setSelectedProduct(item)}
                            className={`group cursor-pointer h-full ${
                              isEditorialLead
                                ? 'bg-[#FAF7F2] border border-[#26201B]/12 grid grid-cols-1 sm:grid-cols-12 overflow-hidden'
                                : 'flex flex-col border-b border-[#26201B]/12 pb-6'
                            } ${!item.available ? 'opacity-65' : ''}`}
                          >
                            <div
                              className={
                                isEditorialLead
                                  ? 'sm:col-span-6 overflow-hidden'
                                  : 'overflow-hidden border border-[#26201B]/10'
                              }
                            >
                              {isEditorialLead ? (
                                <CurtainReveal immediate={isAboveFold} className="h-full">
                                  <EditorialImage
                                    src={item.image}
                                    alt={item.name}
                                    aspectClassName="aspect-[4/3] sm:h-full"
                                    className="group-hover:scale-[1.05]"
                                    priority={isAboveFold}
                                  />
                                </CurtainReveal>
                              ) : (
                                <EditorialImage
                                  src={item.image}
                                  alt={item.name}
                                  aspectClassName="aspect-[4/3]"
                                  className="group-hover:scale-[1.05]"
                                  priority={isAboveFold}
                                />
                              )}
                            </div>

                            <div
                              className={`flex flex-col justify-between ${
                                isEditorialLead ? 'sm:col-span-6 p-6 md:p-8' : 'pt-4 flex-1'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2 text-xs text-[#6E6359]">
                                  <span>100% Veg · Eggless</span>
                                  {!item.available ? (
                                    <span className="text-[#8C3B32] font-medium">Sold Out</span>
                                  ) : item.signature ? (
                                    <span className="text-[#3B2E26] font-medium">House Signature</span>
                                  ) : null}
                                </div>

                                <div className="flex items-baseline justify-between gap-3 mt-2">
                                  <h3
                                    className={`font-serif font-bold text-[#26201B] group-hover:text-[#3B2E26] transition-colors ${
                                      isEditorialLead ? 'text-2xl md:text-3xl' : 'text-xl'
                                    }`}
                                  >
                                    {item.name}
                                  </h3>
                                  <span className="font-mono text-base tabular-nums font-bold text-[#3B2E26] shrink-0">
                                    {formatINR(item.price)}
                                  </span>
                                </div>

                                <p className="mt-2.5 text-sm text-[#6E6359] leading-relaxed line-clamp-3">
                                  {item.description}
                                </p>
                              </div>

                              <div className="mt-6 pt-4 border-t border-[#26201B]/10 flex items-center justify-between gap-3">
                                <span className="text-xs text-[#6E6359]">
                                  {item.customizations.length > 0 ? 'Customisable' : 'Served fresh'}
                                </span>
                                <div className="flex items-center gap-2 relative z-20">
                                  {item.customizations.length > 0 && item.available && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedProduct(item);
                                      }}
                                      className="text-xs text-[#6E6359] hover:text-[#26201B] px-2.5 py-1.5 border border-[#26201B]/15 whitespace-nowrap"
                                    >
                                      Customise
                                    </button>
                                  )}
                                  <motion.button
                                    type="button"
                                    whileTap={prefersReduced ? undefined : { scale: 0.94 }}
                                    disabled={!item.available}
                                    onClick={(e) => handleQuickAdd(e, item)}
                                    className="inline-flex items-center gap-1 bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] disabled:opacity-40 disabled:cursor-not-allowed px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap"
                                  >
                                    <AnimatedPlusIcon className="w-3.5 h-3.5" />
                                    Add
                                  </motion.button>
                                </div>
                              </div>
                            </div>
                          </InteractiveCard>
                        </Reveal>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        </div>
      </div>

      <ProductDetailModal
        item={selectedProduct}
        categoryName={selectedProduct ? categoryMap.get(selectedProduct.categoryId)?.name : undefined}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
