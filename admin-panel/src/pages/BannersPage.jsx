import React, { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Edit2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { LOCAL_ASSET_OPTIONS } from '../services/mockAdminData';
import Modal from '../components/Modal';

const BANNER_ASSET_OPTIONS = [
  '/assets/banners/electronics-banner.jpg',
  '/assets/banners/electrical-banner.jpg',
  '/assets/banners/furniture-banner.jpg',
  ...LOCAL_ASSET_OPTIONS,
];

const EMPTY_BANNER = {
  eyebrow: 'FEATURED COLLECTION',
  title: '',
  subtitle: '',
  slideType: 'category',
  linkedCategory: 'electronics',
  linkedProductId: '',
  ctaText: 'Explore Collection',
  ctaLink: '/products?category=electronics',
  image: '/assets/banners/electronics-banner.jpg',
  startDate: '',
  expiryDate: '',
  displayOrder: 1,
  active: true,
};

export default function BannersPage() {
  const { banners, products, categories, addBanner, toggleBanner, deleteBanner } = useAdmin();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_BANNER);

  const sortedBanners = useMemo(
    () => [...banners].sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99)),
    [banners]
  );

  const handleProductLink = (prodId) => {
    const prod = products.find((p) => p.id === prodId);
    if (!prod) {
      setForm((prev) => ({ ...prev, linkedProductId: '' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      linkedProductId: prod.id,
      linkedCategory: prod.category,
      eyebrow: `${prod.category.toUpperCase()} SPOTLIGHT`,
      title: prod.name,
      subtitle: prod.description || prev.subtitle,
      image: prod.images?.[0] || prev.image,
      ctaText: 'View Product',
      ctaLink: `/products/${prod.id}`,
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    addBanner({
      ...form,
      placement: form.eyebrow || form.slideType,
      displayOrder: Number(form.displayOrder) || 1,
    });
    setForm(EMPTY_BANNER);
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Banners &amp; Hero Slider</h1>
          <p className="text-sm text-slate-500">
            Manage homepage slides, linked categories, product spotlights, start/expiry dates, and display order.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({ ...EMPTY_BANNER, displayOrder: banners.length + 1 });
            setOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add Slide
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {sortedBanners.map((bn) => (
          <div
            key={bn.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="relative aspect-[16/7] bg-slate-900">
              <img
                src={bn.image}
                alt={bn.title}
                className="h-full w-full object-cover opacity-85"
              />
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-r from-navy-950/90 via-navy-900/55 to-transparent p-5 text-white">
                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300 backdrop-blur-sm">
                  <Sparkles className="h-2.5 w-2.5" />
                  {bn.eyebrow || bn.placement}
                </span>
                <h3 className="mt-1.5 text-lg font-extrabold leading-tight">{bn.title}</h3>
                <p className="mt-0.5 line-clamp-2 max-w-md text-xs text-slate-200">
                  {bn.subtitle}
                </p>
                {bn.ctaText && (
                  <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-lg bg-brand-600 px-3 py-1 text-[11px] font-semibold">
                    {bn.ctaText}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleBanner(bn.id)}
                  className={`rounded-full px-3 py-1 font-semibold transition ${
                    bn.active
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {bn.active ? 'Active' : 'Inactive'}
                </button>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
                  Order #{bn.displayOrder ?? 1}
                </span>
                {(bn.startDate || bn.expiryDate) && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Calendar className="h-3 w-3" />
                    {bn.startDate || 'Now'} → {bn.expiryDate || 'No expiry'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => deleteBanner(bn.id)}
                className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Promotional Slide" size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          {/* Live Final Slide Preview */}
          <div className="relative aspect-[16/6] overflow-hidden rounded-2xl bg-slate-900">
            <img
              src={form.image}
              alt="Preview"
              className="h-full w-full object-cover opacity-85"
            />
            <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-navy-950/90 via-navy-900/55 to-transparent p-5 text-white">
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                {form.eyebrow || 'SLIDE LABEL'}
              </span>
              <h3 className="mt-1.5 text-xl font-extrabold">
                {form.title || 'Slide Heading Preview'}
              </h3>
              <p className="mt-1 line-clamp-2 max-w-md text-xs text-slate-200">
                {form.subtitle || 'Short promotional description appears over the banner image.'}
              </p>
              <span className="mt-2.5 inline-flex w-fit items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold">
                {form.ctaText || 'Explore'} <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">Slide Type</label>
              <select
                value={form.slideType}
                onChange={(e) => setForm({ ...form, slideType: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="category">Category Promotion</option>
                <option value="product">Product Spotlight</option>
                <option value="offer">Special Offer</option>
                <option value="seasonal">Seasonal Promotion</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Link Product (Optional)</label>
              <select
                value={form.linkedProductId}
                onChange={(e) => handleProductLink(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">None (Custom / Category)</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Label / Eyebrow *</label>
              <input
                required
                value={form.eyebrow}
                onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
                placeholder="e.g., ELECTRONICS COLLECTION"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Linked Category</label>
              <select
                value={form.linkedCategory}
                onChange={(e) =>
                  setForm({
                    ...form,
                    linkedCategory: e.target.value,
                    ctaLink: `/products?category=${e.target.value}`,
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">Headline *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Upgrade Your Home Entertainment"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">Description</label>
              <textarea
                rows={2}
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Short promotional copy shown over the banner image..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">CTA Button Text</label>
              <input
                value={form.ctaText}
                onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">CTA Destination</label>
              <input
                value={form.ctaLink}
                onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Expiry Date</label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Display Order</label>
              <input
                type="number"
                min="1"
                value={form.displayOrder}
                onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-end">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="h-4 w-4 accent-brand-600"
                />
                Active on Slider
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Select Local Image</label>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {BANNER_ASSET_OPTIONS.map((img) => (
                <button
                  key={img}
                  type="button"
                  title={img}
                  onClick={() => setForm({ ...form, image: img })}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                    form.image === img ? 'border-brand-600 ring-2 ring-brand-200' : 'border-slate-200'
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Save Slide
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
