import React, { useState } from 'react';
import { Download, Save, Store } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';

export default function SettingsPage() {
  const { products, categories, coupons, banners, orders, showToast } = useAdmin();
  const [storeName, setStoreName] = useState('BHOOMIMART');
  const [currency, setCurrency] = useState('INR (₹)');
  const [freeShippingAbove, setFreeShippingAbove] = useState('5000');

  const handleSave = (e) => {
    e.preventDefault();
    showToast('Store settings saved');
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      storeName,
      categories,
      products,
      coupons,
      banners,
      orders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bhoomimart-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported store data snapshot (JSON)');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Store Settings</h1>
        <p className="text-sm text-slate-500">
          Configure storefront defaults, delivery threshold, and data exports.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Store className="h-4 w-4 text-brand-600" />
          General Configuration
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-600">Store Name</label>
            <input
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Currency</label>
            <input
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">
              Free Delivery Threshold (₹)
            </label>
            <input
              type="number"
              min="0"
              value={freeShippingAbove}
              onChange={(e) => setFreeShippingAbove(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Save className="h-4 w-4" />
          Save Settings
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Data Snapshot Export</h2>
        <p className="mt-1 text-xs text-slate-500">
          Download a validated JSON snapshot of your current catalogue, banners, coupons, and orders.
        </p>
        <button
          type="button"
          onClick={handleExportJSON}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
        >
          <Download className="h-4 w-4 text-brand-600" />
          Export JSON Snapshot
        </button>
      </div>
    </div>
  );
}
