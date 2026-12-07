import React, { useEffect, useMemo, useState } from 'react';
import { api, formatINR } from '../../lib/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import type { CustomizationGroup, MenuCategory, MenuItem } from '../../types';
import { EditorialImage } from '../../components/EditorialImage';
import {
  AnimatedCloseIcon,
  AnimatedEyeIcon,
  AnimatedEyeOffIcon,
  AnimatedPencilIcon,
  AnimatedPlusIcon,
  AnimatedSearchIcon,
  AnimatedTrashIcon,
} from '../../components/AnimatedIcons';

interface ProductFormState {
  id?: string;
  name: string;
  categoryId: string;
  price: number;
  description: string;
  image: string;
  available: boolean;
  featured: boolean;
  signature: boolean;
  dietaryNote: string;
  customizations: CustomizationGroup[];
}

export function AdminMenuPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const [editing, setEditing] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);

  // Per-group customization option draft state so groups never share input values
  const [newGroupName, setNewGroupName] = useState('');
  const [optionDrafts, setOptionDrafts] = useState<Record<string, { label: string; price: number }>>({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminMenu();
      setCategories(res.categories);
      setItems(res.menuItems);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load menu.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const catNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (catFilter !== 'all' && item.categoryId !== catFilter) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
    });
  }, [items, search, catFilter]);

  const toggleCategoryVisible = async (cat: MenuCategory) => {
    try {
      await api.updateCategoryVisibility(cat.id, !cat.visible);
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, visible: !c.visible } : c))
      );
      await refreshStore();
      showToast(`${cat.name} is now ${!cat.visible ? 'visible' : 'hidden'} on storefront.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update category.', 'error');
    }
  };

  const toggleItemAvailable = async (item: MenuItem) => {
    try {
      const res = await api.updateMenuItem(item.id, { available: !item.available });
      setItems((prev) => prev.map((i) => (i.id === item.id ? res.item : i)));
      await refreshStore();
      showToast(`${item.name} marked ${res.item.available ? 'Available' : 'Sold Out'}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update availability.', 'error');
    }
  };

  const handleDelete = async (item: MenuItem) => {
    try {
      await api.deleteMenuItem(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      await refreshStore();
      showToast(`Deleted "${item.name}" from menu.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete product.', 'error');
    }
  };

  const openCreateModal = () => {
    setNewGroupName('');
    setOptionDrafts({});
    setEditing({
      name: '',
      categoryId: categories[0]?.id || 'cat-coffee',
      price: 180,
      description: '',
      image: '/images/menu/cappuccino.webp',
      available: true,
      featured: false,
      signature: false,
      dietaryNote: '100% Vegetarian · Eggless',
      customizations: [],
    });
  };

  const openEditModal = (item: MenuItem) => {
    setNewGroupName('');
    setOptionDrafts({});
    setEditing({
      id: item.id,
      name: item.name,
      categoryId: item.categoryId,
      price: item.price,
      description: item.description,
      image: item.image,
      available: item.available,
      featured: item.featured,
      signature: item.signature,
      dietaryNote: item.dietaryNote,
      customizations: JSON.parse(JSON.stringify(item.customizations || [])),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        const res = await api.updateMenuItem(editing.id, editing);
        setItems((prev) => prev.map((i) => (i.id === editing.id ? res.item : i)));
        showToast(`Updated "${res.item.name}".`);
      } else {
        const res = await api.createMenuItem(editing);
        setItems((prev) => [...prev, res.item]);
        showToast(`Added "${res.item.name}" to menu.`);
      }
      await refreshStore();
      setEditing(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const addCustomGroup = () => {
    if (!editing || !newGroupName.trim()) return;
    const grp: CustomizationGroup = {
      id: `grp-${Date.now()}`,
      name: newGroupName.trim(),
      type: 'multiple',
      required: false,
      options: [],
    };
    setEditing({ ...editing, customizations: [...editing.customizations, grp] });
    setNewGroupName('');
  };

  const addOptionToGroup = (groupId: string) => {
    if (!editing) return;
    const draft = optionDrafts[groupId] || { label: '', price: 30 };
    const cleanLabel = draft.label.trim();
    if (!cleanLabel) return;
    setEditing({
      ...editing,
      customizations: editing.customizations.map((g) =>
        g.id === groupId
          ? {
              ...g,
              options: [
                ...g.options,
                {
                  id: `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  label: cleanLabel,
                  priceDelta: Math.max(0, Number(draft.price) || 0),
                },
              ],
            }
          : g
      ),
    });
    setOptionDrafts((prev) => ({
      ...prev,
      [groupId]: { label: '', price: 30 },
    }));
  };

  const updateExistingOption = (
    groupId: string,
    optionId: string,
    patch: { label?: string; priceDelta?: number }
  ) => {
    if (!editing) return;
    setEditing({
      ...editing,
      customizations: editing.customizations.map((g) =>
        g.id === groupId
          ? {
              ...g,
              options: g.options.map((o) =>
                o.id === optionId
                  ? {
                      ...o,
                      label: patch.label !== undefined ? patch.label : o.label,
                      priceDelta:
                        patch.priceDelta !== undefined
                          ? Math.max(0, Number(patch.priceDelta) || 0)
                          : o.priceDelta,
                    }
                  : o
              ),
            }
          : g
      ),
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#26201B]">Menu Management</h1>
          <p className="text-xs text-[#6E6359] mt-1">
            {categories.length} categories · {items.length} products (100% vegetarian &amp; eggless). Edits appear immediately on the storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] px-4 py-2.5 text-xs font-medium whitespace-nowrap self-start sm:self-auto"
        >
          <AnimatedPlusIcon className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      {/* Category Visibility Management */}
      <section className="bg-[#FAF7F2] border border-[#26201B]/12 p-5">
        <h2 className="font-serif text-lg font-medium text-[#26201B] mb-3">Category Visibility</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-2 border border-[#26201B]/12 bg-[#F5F0E8] px-3.5 py-2.5 text-xs"
            >
              <span className={cat.visible ? 'font-medium text-[#26201B]' : 'text-[#6E6359] line-through'}>
                {cat.name}
              </span>
              <button
                type="button"
                onClick={() => toggleCategoryVisible(cat)}
                className="inline-flex items-center gap-1 text-[#3B2E26] hover:underline shrink-0"
              >
                {cat.visible ? (
                  <AnimatedEyeIcon className="w-3.5 h-3.5" />
                ) : (
                  <AnimatedEyeOffIcon className="w-3.5 h-3.5" />
                )}
                {cat.visible ? 'Visible' : 'Hidden'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Search & Category Filter */}
      <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <AnimatedSearchIcon className="w-4 h-4 text-[#6E6359] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu products..."
            className="w-full bg-[#F5F0E8] border border-[#26201B]/18 pl-9 pr-3 py-2 text-sm focus:border-[#3B2E26] focus:outline-none"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="bg-[#F5F0E8] border border-[#26201B]/18 px-3 py-2 text-sm focus:border-[#3B2E26] focus:outline-none"
        >
          <option value="all">All Categories ({items.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Product Table */}
      <div className="bg-[#FAF7F2] border border-[#26201B]/12 overflow-x-auto">
        {loading ? (
          <div className="p-8 text-sm text-[#6E6359]">Loading menu...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6E6359]">No products found.</div>
        ) : (
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#26201B]/12 text-xs text-[#6E6359] bg-[#F5F0E8]/60">
                <th className="py-3 px-4 font-medium">Product</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Price</th>
                <th className="py-3 px-4 font-medium">Availability</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26201B]/10">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#F5F0E8]/60">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <EditorialImage
                        src={item.image}
                        alt={item.name}
                        aspectClassName="w-12 h-12 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[#26201B] truncate">{item.name}</p>
                        <p className="text-xs text-[#6E6359] line-clamp-1 max-w-md">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#6E6359] whitespace-nowrap">
                    {catNameById.get(item.categoryId) || item.categoryId}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-medium text-[#3B2E26]">
                    {formatINR(item.price)}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleItemAvailable(item)}
                      className={`px-2.5 py-1 border text-xs font-medium ${
                        item.available
                          ? 'border-[#3B2E26]/35 text-[#3B2E26] bg-[#3B2E26]/8'
                          : 'border-[#8C3B32]/35 text-[#8C3B32] bg-[#8C3B32]/8'
                      }`}
                    >
                      {item.available ? 'Available' : 'Sold Out'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        aria-label={`Edit ${item.name}`}
                        className="p-1.5 border border-[#26201B]/15 text-[#26201B] hover:bg-[#EBE4D8]"
                      >
                        <AnimatedPencilIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete ${item.name}`}
                        className="p-1.5 border border-[#8C3B32]/25 text-[#8C3B32] hover:bg-[#8C3B32]/10"
                      >
                        <AnimatedTrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-[120] bg-[#26201B]/65 flex items-center justify-center p-4"
          onClick={() => !saving && setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FAF7F2] border border-[#26201B]/20 p-6 md:p-8 space-y-5"
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#26201B]/10">
              <h2 className="font-serif text-2xl font-medium text-[#26201B]">
                {editing.id ? 'Edit Menu Product' : 'Add Menu Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[#6E6359] hover:text-[#26201B]"
              >
                <AnimatedCloseIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category *</label>
                <select
                  value={editing.categoryId}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Price (INR) *</label>
                <input
                  type="number"
                  required
                  min={10}
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Image Path or HTTPS URL *</label>
                <input
                  type="text"
                  required
                  value={editing.image}
                  onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Description *</label>
              <textarea
                rows={2}
                required
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Vegetarian &amp; Eggless Dietary Note</label>
              <input
                type="text"
                value={editing.dietaryNote}
                onChange={(e) => setEditing({ ...editing, dietaryNote: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-5 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.available}
                  onChange={(e) => setEditing({ ...editing, available: e.target.checked })}
                  className="accent-[#3B2E26]"
                />
                Available in stock
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="accent-[#3B2E26]"
                />
                Featured item
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.signature}
                  onChange={(e) => setEditing({ ...editing, signature: e.target.checked })}
                  className="accent-[#3B2E26]"
                />
                Signature item
              </label>
            </div>

            {/* Customizations Builder */}
            <div className="pt-4 border-t border-[#26201B]/12 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6359]">
                Customisation Groups ({editing.customizations.length})
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="New group name (e.g. Milk Choice, Toppings)"
                  className="flex-1 bg-[#F5F0E8] border border-[#26201B]/18 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={addCustomGroup}
                  className="border border-[#26201B]/20 px-3 py-1.5 text-xs font-medium hover:bg-[#EBE4D8]"
                >
                  Add Group
                </button>
              </div>

              {editing.customizations.map((group) => {
                const draft = optionDrafts[group.id] || { label: '', price: 30 };
                return (
                <div key={group.id} className="bg-[#F5F0E8] border border-[#26201B]/12 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#26201B]">
                      {group.name} ({group.type})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          customizations: editing.customizations.filter((g) => g.id !== group.id),
                        })
                      }
                      className="text-[#8C3B32] hover:underline"
                    >
                      Remove group
                    </button>
                  </div>

                  <ul className="space-y-1.5">
                    {group.options.map((opt) => (
                      <li key={opt.id} className="flex items-center justify-between gap-2 bg-[#FAF7F2] px-2.5 py-1.5 border border-[#26201B]/8">
                        <input
                          type="text"
                          required
                          aria-label={`Option label for ${opt.label}`}
                          value={opt.label}
                          onChange={(e) =>
                            updateExistingOption(group.id, opt.id, { label: e.target.value })
                          }
                          className="flex-1 min-w-0 bg-transparent border-b border-transparent focus:border-[#3B2E26]/40 focus:outline-none py-0.5 text-xs text-[#26201B]"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-[#6E6359]">+₹</span>
                          <input
                            type="number"
                            min={0}
                            aria-label={`Price delta for ${opt.label}`}
                            value={opt.priceDelta}
                            onChange={(e) =>
                              updateExistingOption(group.id, opt.id, {
                                priceDelta: Number(e.target.value),
                              })
                            }
                            className="w-16 bg-[#F5F0E8] border border-[#26201B]/12 px-1.5 py-0.5 text-xs font-mono tabular-nums text-[#3B2E26] text-right"
                          />
                          <button
                            type="button"
                            aria-label={`Remove option ${opt.label}`}
                            onClick={() =>
                              setEditing({
                                ...editing,
                                customizations: editing.customizations.map((g) =>
                                  g.id === group.id
                                    ? { ...g, options: g.options.filter((o) => o.id !== opt.id) }
                                    : g
                                ),
                              })
                            }
                            className="text-[#6E6359] hover:text-[#8C3B32] px-1"
                          >
                            ×
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={draft.label}
                      onChange={(e) =>
                        setOptionDrafts((prev) => ({
                          ...prev,
                          [group.id]: { label: e.target.value, price: draft.price },
                        }))
                      }
                      placeholder="Option label"
                      className="flex-1 bg-[#FAF7F2] border border-[#26201B]/15 px-2.5 py-1 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={draft.price}
                      onChange={(e) =>
                        setOptionDrafts((prev) => ({
                          ...prev,
                          [group.id]: {
                            label: draft.label,
                            price: Math.max(0, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-20 bg-[#FAF7F2] border border-[#26201B]/15 px-2 py-1 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => addOptionToGroup(group.id)}
                      className="bg-[#26201B] text-[#F5F0E8] px-2.5 py-1 text-xs"
                    >
                      + Option
                    </button>
                  </div>
                </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#26201B]/12 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="border border-[#26201B]/20 px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] px-5 py-2 text-xs font-medium"
              >
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
