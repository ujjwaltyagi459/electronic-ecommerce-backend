import React, { useMemo, useState } from 'react';
import { Eye, Mail, MapPin, Phone, Search } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { formatINR } from '../services/mockAdminData';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

export default function CustomersPage() {
  const { isApiMode, customers, orders } = useAdmin();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  // In Live API mode, the documented backend has no endpoint to list all registered customers.
  // Derive real customers from live orders (never invent undocumented endpoints or show fake mock users).
  const displayCustomers = useMemo(() => {
    if (!isApiMode) return customers;
    const map = new Map();
    for (const o of orders || []) {
      const userId = o.user?._id || o.user?.id || o.customerEmail || o.user?.email || o.shippingAddress?.phone || o.id;
      const key = String(userId || o.id);
      const existing = map.get(key);
      const name =
        o.user?.name ||
        o.customerName ||
        o.shippingAddress?.fullName ||
        'Customer';
      const email = o.user?.email || o.customerEmail || '—';
      const phone = o.user?.phone || o.shippingAddress?.phone || '—';
      const city =
        typeof o.shippingAddress === 'object' && o.shippingAddress?.city
          ? o.shippingAddress.city
          : '—';
      const orderTotal = Number(o.total ?? o.totalAmount ?? 0);
      const orderDate = o.date || (o.createdAt ? String(o.createdAt).slice(0, 10) : '—');
      if (existing) {
        existing.orders += 1;
        existing.totalSpent += orderTotal;
        if (existing.city === '—' && city !== '—') existing.city = city;
        if (existing.phone === '—' && phone !== '—') existing.phone = phone;
      } else {
        map.set(key, {
          id: key,
          name,
          email,
          phone,
          city,
          orders: 1,
          totalSpent: orderTotal,
          status: 'Active',
          joined: orderDate,
        });
      }
    }
    return Array.from(map.values());
  }, [isApiMode, customers, orders]);

  const filtered = useMemo(() => {
    return displayCustomers.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          String(c.name || '').toLowerCase().includes(q) ||
          String(c.email || '').toLowerCase().includes(q) ||
          String(c.city || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [displayCustomers, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Customer Management</h1>
        <p className="text-sm text-slate-500">Customer directory and order spend overview.</p>
      </div>

      {isApiMode && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
          Live API mode: Backend documentation does not currently provide a customer list endpoint.
          This list shows customers from live orders only — registered customers with zero orders require a backend API from your backend team.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, or city..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="all">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">City</th>
                <th className="px-4 py-3.5">Orders</th>
                <th className="px-4 py-3.5">Total Spent</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((cust) => (
                <tr key={cust.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                        {String(cust.name || 'C').split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{cust.name}</p>
                        <p className="text-xs text-slate-400">{cust.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{cust.city}</td>
                  <td className="px-4 py-3.5 font-semibold text-slate-800">{cust.orders}</td>
                  <td className="px-4 py-3.5 font-bold text-slate-900">{formatINR(cust.totalSpent)}</td>
                  <td className="px-4 py-3.5"><StatusBadge status={cust.status} /></td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(cust)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm font-medium text-slate-500">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Customer Profile" size="sm">
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">
                {String(selected.name || 'C').split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">{selected.name}</h4>
                <p className="text-xs text-slate-500">ID: {selected.id} · Joined {selected.joined}</p>
              </div>
            </div>
            <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-slate-400" /> {selected.email}</p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-slate-400" /> {selected.phone}</p>
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-slate-400" /> {selected.city}, India</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-xs text-slate-500">Orders</p>
                <p className="text-xl font-extrabold text-slate-900">{selected.orders}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-xs text-slate-500">Total Spent</p>
                <p className="text-lg font-extrabold text-emerald-600">{formatINR(selected.totalSpent)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
