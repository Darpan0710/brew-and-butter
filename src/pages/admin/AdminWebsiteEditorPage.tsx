import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import type { GalleryImage, MenuItem, SiteContent, StoreSettings } from '../../types';
import { EditorialImage } from '../../components/EditorialImage';
import {
  AnimatedPlusIcon,
  AnimatedSaveIcon,
  AnimatedTrashIcon,
} from '../../components/AnimatedIcons';

export function AdminWebsiteEditorPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();

  const [siteContent, setSiteContent] = useState<SiteContent | null>(null);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Add gallery image state
  const [galTitle, setGalTitle] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galCategory, setGalCategory] = useState<GalleryImage['category']>('Atmosphere');
  const [galAspect, setGalAspect] = useState<GalleryImage['aspect']>('square');
  const [galUrl, setGalUrl] = useState('/images/gallery/gallery-latte-art.webp');

  useEffect(() => {
    api
      .getAdminWebsite()
      .then((res) => {
        setSiteContent(res.siteContent);
        setSettings(res.settings);
        setGallery(res.gallery);
        setMenuItems(res.menuItems);
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to load editor.', 'error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteContent || !settings) return;
    setSaving(true);
    try {
      await api.updateAdminWebsite({
        siteContent,
        contactPatch: {
          address: settings.address,
          phone: settings.phone,
          email: settings.email,
          openingHours: settings.openingHours,
        },
      });
      await refreshStore();
      showToast('Website content saved and published to storefront.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save website changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleFeaturedItem = (id: string) => {
    if (!siteContent) return;
    const exists = siteContent.featuredItemIds.includes(id);
    const next = exists
      ? siteContent.featuredItemIds.filter((x) => x !== id)
      : [...siteContent.featuredItemIds, id].slice(0, 6);
    setSiteContent({ ...siteContent, featuredItemIds: next });
  };

  const handleAddGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.addGalleryImage({
        title: galTitle,
        caption: galCaption,
        category: galCategory,
        aspect: galAspect,
        image: galUrl,
      });
      setGallery((prev) => [...prev, res.image]);
      setGalTitle('');
      setGalCaption('');
      await refreshStore();
      showToast('Photograph added to gallery.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add gallery image.', 'error');
    }
  };

  const handleDeleteGallery = async (id: string) => {
    try {
      await api.deleteGalleryImage(id);
      setGallery((prev) => prev.filter((g) => g.id !== id));
      await refreshStore();
      showToast('Photograph removed from gallery.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove photograph.', 'error');
    }
  };

  if (loading || !siteContent || !settings) {
    return <div className="h-72 bg-[#EBE4D8] animate-pulse" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-medium text-[#26201B]">Website Editor</h1>
        <p className="text-xs text-[#6E6359] mt-1">
          Edit homepage hero copy, promotional banner, featured items, contact details, footer copy, and gallery imagery. Changes publish immediately.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Hero & Banner */}
        <section className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-4">
          <h2 className="font-serif text-xl font-medium text-[#26201B]">Homepage Hero &amp; Announcement</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Hero Headline</label>
              <input
                type="text"
                value={siteContent.heroHeadline}
                onChange={(e) => setSiteContent({ ...siteContent, heroHeadline: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Hero Eyebrow Line</label>
              <input
                type="text"
                value={siteContent.heroSubheadline}
                onChange={(e) => setSiteContent({ ...siteContent, heroSubheadline: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Hero Description</label>
            <textarea
              rows={2}
              value={siteContent.heroDescription}
              onChange={(e) => setSiteContent({ ...siteContent, heroDescription: e.target.value })}
              className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
            />
          </div>

          <div className="pt-3 border-t border-[#26201B]/10 space-y-2.5">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={siteContent.promoBannerEnabled}
                onChange={(e) =>
                  setSiteContent({ ...siteContent, promoBannerEnabled: e.target.checked })
                }
                className="accent-[#3B2E26]"
              />
              Display top promotional banner on customer website
            </label>
            <input
              type="text"
              value={siteContent.promoBannerText}
              onChange={(e) => setSiteContent({ ...siteContent, promoBannerText: e.target.value })}
              className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
            />
          </div>
        </section>

        {/* Featured Products Selector */}
        <section className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-xl font-medium text-[#26201B]">Featured Homepage Products</h2>
            <span className="text-xs text-[#6E6359] tabular-nums">
              {siteContent.featuredItemIds.length} / 6 selected
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
            {menuItems.map((item) => {
              const active = siteContent.featuredItemIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleFeaturedItem(item.id)}
                  className={`text-left px-3 py-2 border text-xs transition-colors truncate ${
                    active
                      ? 'bg-[#3B2E26] text-[#F5F0E8] border-[#3B2E26]'
                      : 'bg-[#F5F0E8] text-[#26201B] border-[#26201B]/15 hover:border-[#3B2E26]'
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        </section>

        {/* Contact, Hours & Footer */}
        <section className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-4">
          <h2 className="font-serif text-xl font-medium text-[#26201B]">
            Visit Us, Hours &amp; Footer Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Café Address</label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Contact Phone</label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Weekday Hours</label>
              <input
                type="text"
                value={settings.openingHours.weekdays}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    openingHours: { ...settings.openingHours, weekdays: e.target.value },
                  })
                }
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Weekend Hours</label>
              <input
                type="text"
                value={settings.openingHours.weekends}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    openingHours: { ...settings.openingHours, weekends: e.target.value },
                  })
                }
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Footer Tagline</label>
              <input
                type="text"
                value={siteContent.footerTagline}
                onChange={(e) => setSiteContent({ ...siteContent, footerTagline: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Footer Legal / Demo Note</label>
              <input
                type="text"
                value={siteContent.footerNote}
                onChange={(e) => setSiteContent({ ...siteContent, footerNote: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] px-6 py-2.5 text-sm font-medium"
            >
              <AnimatedSaveIcon className="w-4 h-4" />
              {saving ? 'Publishing...' : 'Save & Publish Website Changes'}
            </button>
          </div>
        </section>
      </form>

      {/* Gallery Image Manager */}
      <section className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-5">
        <h2 className="font-serif text-xl font-medium text-[#26201B]">
          Gallery Photographs ({gallery.length})
        </h2>

        <form onSubmit={handleAddGallery} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-[#F5F0E8] p-4 border border-[#26201B]/10">
          <input
            type="text"
            required
            value={galTitle}
            onChange={(e) => setGalTitle(e.target.value)}
            placeholder="Photograph title"
            className="bg-[#FAF7F2] border border-[#26201B]/18 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={galCaption}
            onChange={(e) => setGalCaption(e.target.value)}
            placeholder="Short editorial caption"
            className="bg-[#FAF7F2] border border-[#26201B]/18 px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            value={galUrl}
            onChange={(e) => setGalUrl(e.target.value)}
            placeholder="/images/gallery/... or https://..."
            className="bg-[#FAF7F2] border border-[#26201B]/18 px-3 py-2 text-xs font-mono"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={galCategory}
              onChange={(e) => setGalCategory(e.target.value as GalleryImage['category'])}
              className="bg-[#FAF7F2] border border-[#26201B]/18 px-2 py-2 text-xs"
            >
              <option value="Coffee">Coffee</option>
              <option value="Pastries">Pastries</option>
              <option value="Desserts">Desserts</option>
              <option value="Interiors">Interiors</option>
              <option value="Atmosphere">Atmosphere</option>
            </select>
            <select
              value={galAspect}
              onChange={(e) => setGalAspect(e.target.value as GalleryImage['aspect'])}
              className="bg-[#FAF7F2] border border-[#26201B]/18 px-2 py-2 text-xs"
            >
              <option value="square">Square</option>
              <option value="wide">Wide</option>
              <option value="tall">Tall</option>
            </select>
          </div>
          <button
            type="submit"
            className="bg-[#3B2E26] text-[#F5F0E8] px-4 py-2 text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <AnimatedPlusIcon className="w-3.5 h-3.5" /> Add Photo
          </button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {gallery.map((g) => (
            <div key={g.id} className="border border-[#26201B]/12 bg-[#F5F0E8] flex flex-col">
              <EditorialImage src={g.image} alt={g.title} aspectClassName="aspect-[4/3]" />
              <div className="p-3 flex items-start justify-between gap-2 text-xs flex-1">
                <div className="min-w-0">
                  <p className="font-medium text-[#26201B] truncate">{g.title}</p>
                  <p className="text-[11px] text-[#6E6359]">{g.category}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteGallery(g.id)}
                  aria-label={`Remove ${g.title}`}
                  className="text-[#6E6359] hover:text-[#8C3B32] shrink-0"
                >
                  <AnimatedTrashIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
