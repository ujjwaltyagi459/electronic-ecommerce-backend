import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Minus, Plus, Search } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { getCategoryFallback } from '../services/mockAdminData';
import StatusBadge from '../components/StatusBadge';

export default function InventoryPage() {
  const { products, adjustStock } = useAdmin();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState(searchParams.get('filter') || 'all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setFilter(searchParams.get('filter') || 'all');
  }, [searchParams]);

  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5);
  const outOfStock = products.filter((p) => p.stock <= 0);

  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      if (filter === 'low' && !(p.stock > 0 && p.stock <= 5)) return false;
      if (filter === 'out' && p.stock > 0) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, filter, search]);

  const setFilterTab = (val) => {
    setFilter(val);
    if (val === 'all') setSearchParams({});
    else setSearchParams({ filter: val });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Inventory Management</h1>
        <p className="text-sm text-slate-500">
          Monitor stock levels, low-stock alerts, and adjust quantities with history tracking.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setFilterTab('all')}
          className={`rounded-2xl border p-5 text-left transition ${
            filter === 'all' ? 'border-brand-600 bg-brand-50/40' : 'border-slate-200 bg-white'
          }`}
        >
          <p className="text-xs font-semibold uppercase text-slate-500">Total SKUs</p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">{products.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setFilterTab('low')}
          className={`rounded-2xl border p-5 text-left transition ${
            filter === 'low' ? 'border-amber-500 bg-amber-50' : 'border-amber-200 bg-amber-50/60'
          }`}
        >
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-amber-700">
            <AlertTriangle className="h-3.5 w-3.5" /> Low Stock (1–5)
          </p>
          <p className="mt-1 text-3xl font-extrabold text-amber-800">{lowStock.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setFilterTab('out')}
          className={`rounded-2xl border p-5 text-left transition ${
            filter === 'out' ? 'border-rose-500 bg-rose-50' : 'border-rose-200 bg-rose-50/60'
          }`}
        >
          <p className="text-xs font-semibold uppercase text-rose-700">Out of Stock</p>
          <p className="mt-1 text-3xl font-extrabold text-rose-800">{outOfStock.length}</p>
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product name, SKU, or category..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Product</th>
                <th className="px-4 py-3.5">SKU</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Stock Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleProducts.map((prod) => (
                <tr key={prod.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={prod.images?.[0] || getCategoryFallback(prod.category)}
                        alt={prod.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getCategoryFallback(prod.category);
                        }}
                        className="h-10 w-12 shrink-0 rounded-lg bg-slate-100 object-cover"
                      />
                      <span className="font-semibold text-slate-900">{prod.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{prod.sku}</td>
                  <td className="px-4 py-3 capitalize text-slate-600">{prod.category}</td>
                  <td className="px-4 py-3"><StatusBadge status={prod.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => adjustStock(prod.id, Math.max(0, prod.stock - 1), 'Quick -1')}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center font-bold text-slate-900">{prod.stock}</span>
                      <button
                        type="button"
                        onClick={() => adjustStock(prod.id, prod.stock + 5, 'Quick +5 restock')}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100"
                        title="+5 units"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visibleProducts.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm text-slate-500">
                    No inventory items match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
