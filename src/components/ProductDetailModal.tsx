import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { MenuItem, SelectedCustomization } from '../types';
import { formatINR } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { EditorialImage } from './EditorialImage';
import {
  AnimatedCheckIcon,
  AnimatedCloseIcon,
  AnimatedMinusIcon,
  AnimatedPlusIcon,
} from './AnimatedIcons';

interface ProductDetailModalProps {
  item: MenuItem | null;
  categoryName?: string;
  onClose: () => void;
}

export function ProductDetailModal({ item, categoryName, onClose }: ProductDetailModalProps) {
  const { addToCart, setDrawerOpen } = useCart();
  const { showToast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [selections, setSelections] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!item) return;
    setQuantity(1);
    const defaults: Record<string, string[]> = {};
    for (const group of item.customizations) {
      if (group.type === 'single' && group.options.length > 0) {
        defaults[group.id] = [group.options[0].id];
      } else {
        defaults[group.id] = [];
      }
    }
    setSelections(defaults);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  const selectedList = useMemo<SelectedCustomization[]>(() => {
    if (!item) return [];
    const list: SelectedCustomization[] = [];
    for (const group of item.customizations) {
      const chosenIds = selections[group.id] || [];
      for (const optId of chosenIds) {
        const opt = group.options.find((o) => o.id === optId);
        if (opt) {
          list.push({
            groupId: group.id,
            groupName: group.name,
            optionId: opt.id,
            optionLabel: opt.label,
            priceDelta: opt.priceDelta,
          });
        }
      }
    }
    return list;
  }, [item, selections]);

  const addonTotal = selectedList.reduce((sum, s) => sum + s.priceDelta, 0);
  const unitPrice = (item?.price || 0) + addonTotal;
  const lineTotal = unitPrice * quantity;

  const toggleOption = (groupId: string, optionId: string, type: 'single' | 'multiple') => {
    setSelections((prev) => {
      const current = prev[groupId] || [];
      if (type === 'single') {
        return { ...prev, [groupId]: [optionId] };
      }
      const exists = current.includes(optionId);
      return {
        ...prev,
        [groupId]: exists ? current.filter((id) => id !== optionId) : [...current, optionId],
      };
    });
  };

  const handleAdd = () => {
    if (!item || !item.available) return;
    addToCart(item, quantity, selectedList);
    showToast(`Added ${quantity} × ${item.name} to your bag.`);
    onClose();
    setDrawerOpen(true);
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[110] flex items-end md:items-center justify-center bg-[#26201B]/60 p-0 md:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="w-full max-w-3xl max-h-[92vh] bg-[#FAF7F2] border border-[#26201B]/15 grid grid-cols-1 md:grid-cols-12 overflow-hidden"
          >
            {/* Left image column */}
            <div className="md:col-span-5 relative bg-[#EBE4D8] h-56 md:h-auto">
              <EditorialImage
                src={item.image}
                alt={item.name}
                aspectClassName="h-full w-full"
                priority
              />
            </div>

            {/* Right details + customizations */}
            <div className="md:col-span-7 flex flex-col max-h-[calc(92vh-14rem)] md:max-h-[85vh]">
              <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-[#26201B]/10">
                <div>
                  <p className="text-xs text-[#6E6359] tracking-wide">
                    {categoryName || 'Brew & Butter Menu'} · 100% Veg &amp; Eggless
                  </p>
                  <h2 id="product-modal-title" className="font-serif text-2xl font-medium text-[#26201B] mt-1">
                    {item.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close product details"
                  className="p-2 text-[#6E6359] hover:text-[#26201B] transition-colors"
                >
                  <AnimatedCloseIcon className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto px-6 py-5 space-y-6 flex-1">
                <div>
                  <p className="text-sm text-[#6E6359] leading-relaxed">{item.description}</p>
                  <p className="mt-2.5 text-xs text-[#3B2E26] font-medium">
                    {item.dietaryNote}
                  </p>
                </div>

                {!item.available && (
                  <div className="p-3.5 bg-[#EBE4D8] text-sm text-[#6E6359]">
                    Currently sold out for this bake cycle. Please check back shortly.
                  </div>
                )}

                {item.customizations.map((group) => {
                  const chosen = selections[group.id] || [];
                  return (
                    <div key={group.id} className="pt-4 border-t border-[#26201B]/10">
                      <div className="flex items-baseline justify-between mb-3">
                        <h3 className="font-sans text-sm font-semibold text-[#26201B]">
                          {group.name}
                        </h3>
                        <span className="text-xs text-[#6E6359]">
                          {group.required ? 'Choose one' : group.type === 'single' ? 'Optional · One' : 'Optional · Multiple'}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {group.options.map((opt) => {
                          const isSelected = chosen.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => toggleOption(group.id, opt.id, group.type)}
                              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 border text-left text-sm transition-colors ${
                                isSelected
                                  ? 'border-[#3B2E26] bg-[#3B2E26]/8 text-[#26201B]'
                                  : 'border-[#26201B]/12 hover:border-[#26201B]/30 text-[#26201B]'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span
                                  className={`w-4 h-4 flex items-center justify-center border transition-colors ${
                                    group.type === 'single' ? 'rounded-full' : 'rounded-xs'
                                  } ${
                                    isSelected
                                      ? 'border-[#3B2E26] bg-[#3B2E26] text-[#F5F0E8]'
                                      : 'border-[#26201B]/30 bg-transparent'
                                  }`}
                                >
                                  {isSelected && <AnimatedCheckIcon className="w-3 h-3" />}
                                </span>
                                <span>{opt.label}</span>
                              </span>
                              <span className="font-mono text-xs tabular-nums text-[#6E6359]">
                                {opt.priceDelta > 0 ? `+${formatINR(opt.priceDelta)}` : 'Included'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sticky bottom purchase bar */}
              <div className="px-6 py-4 border-t border-[#26201B]/12 bg-[#F5F0E8] flex items-center justify-between gap-4">
                <div className="flex items-center border border-[#26201B]/20 bg-[#FAF7F2]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#26201B] hover:bg-[#EBE4D8] transition-colors"
                  >
                    <AnimatedMinusIcon className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm tabular-nums font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                    aria-label="Increase quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#26201B] hover:bg-[#EBE4D8] transition-colors"
                  >
                    <AnimatedPlusIcon className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!item.available}
                  onClick={handleAdd}
                  className="flex-1 bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] disabled:opacity-45 disabled:cursor-not-allowed py-3 px-5 text-sm font-medium flex items-center justify-between transition-colors whitespace-nowrap"
                >
                  <span>{item.available ? 'Add to Bag' : 'Sold Out'}</span>
                  <span className="font-mono tabular-nums">{formatINR(lineTotal)}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
