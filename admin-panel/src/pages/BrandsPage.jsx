import React, { useMemo, useState } from 'react';
import { Award, Search } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { formatINR } from '../services/mockAdminData';

export default function BrandsPage() {
  const { products } = useAdmin();
  const [search, setSearch] = useState('');

  const brands = useMemo(() => {
    const map = {};
    for (const p of products) {
      const name = p.brand || 'Unbranded';
      if (!map[name]) {
        map[name] = {
          name,
          productsCount: 0,
          totalStock: 0,
          categories: new Set(),
          totalValue: 0,
        };
      }
      map[name].productsCount += 1;
      map[name].totalStock += Number(p.stock) || 0;
      map[name].categories.add(p.category);
      map[name].totalValue += (Number(p.price) || 0) * (Number(p.stock) || 0);
    }
    return Object.values(map)
      .map((b) => ({ ...b, categories: [...b.categories] }))
      .sort((a, b) => b.productsCount - a.productsCount);
  }, [products]);

  const filtered = brands.filter((b) =>
    b.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Brands</h1>
          <p className="text-sm text-slate-500">
            Dynamically derived from active catalogue products ({brands.length} brands).
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brands..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((b) => (
          <div
            key={b.name}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{b.name}</h3>
                <p className="text-xs capitalize text-slate-500">
                  {b.categories.join(' · ')}
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
              <div>
                <p className="font-extrabold text-slate-900">{b.productsCount}</p>
                <p className="text-slate-400">Products</p>
              </div>
              <div>
                <p className="font-extrabold text-slate-900">{b.totalStock}</p>
                <p className="text-slate-400">Stock</p>
              </div>
              <div>
                <p className="font-extrabold text-slate-900">
                  {formatINR(b.totalValue)}
                </p>
                <p className="text-slate-400">Value</p>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="col-span-full py-12 text-center text-sm text-slate-500">
            No matching brands found.
          </p>
        )}
      </div>
    </div>
  );
}
