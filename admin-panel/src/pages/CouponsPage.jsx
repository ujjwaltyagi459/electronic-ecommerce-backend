import React, { useState } from 'react';
import { Plus, Tag, Trash2 } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { formatINR } from '../services/mockAdminData';
import Modal from '../components/Modal';

export default function CouponsPage() {
  const { coupons, addCoupon, toggleCoupon, deleteCoupon } = useAdmin();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', discount: '', minOrder: '1000', expiry: '2027-06-30', active: true });

  const [saveError, setSaveError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    const res = await addCoupon({
      code: form.code.toUpperCase().trim(),
      discount: form.discount.trim(),
      minOrder: Number(form.minOrder) || 0,
      expiry: form.expiry,
      active: form.active,
    });
    if (res?.ok === false) {
      setSaveError(res.message || 'Failed to save coupon.');
      return;
    }
    setForm({ code: '', discount: '', minOrder: '1000', expiry: '2027-06-30', active: true });
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Offers & Coupons</h1>
          <p className="text-sm text-slate-500">Manage promo codes and seasonal campaigns.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          New Coupon
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {coupons.map((cp) => (
          <div key={cp.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-1.5 font-mono text-sm font-bold text-brand-700">
                <Tag className="h-4 w-4" />
                {cp.code}
              </div>
              <button
                type="button"
                onClick={() => toggleCoupon(cp.id)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  cp.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {cp.active ? 'Active' : 'Paused'}
              </button>
            </div>
            <p className="mt-4 text-2xl font-extrabold text-slate-900">{cp.discount}</p>
            <p className="mt-1 text-xs text-slate-500">
              Min order: {formatINR(cp.minOrder)} · Expires {cp.expiry}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>{cp.usage} uses</span>
              <button
                type="button"
                onClick={() => deleteCoupon(cp.id)}
                className="text-rose-600 hover:underline inline-flex items-center gap-1 font-medium"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Coupon" size="sm">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600">Coupon Code *</label>
            <input
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="FESTIVE20"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Discount Label *</label>
            <input
              required
              value={form.discount}
              onChange={(e) => setForm({ ...form, discount: e.target.value })}
              placeholder="20% Off"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Min Order (₹)</label>
              <input
                type="number"
                value={form.minOrder}
                onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Expiry Date</label>
              <input
                type="date"
                value={form.expiry}
                onChange={(e) => setForm({ ...form, expiry: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          {saveError && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {saveError}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700">Save Coupon</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
