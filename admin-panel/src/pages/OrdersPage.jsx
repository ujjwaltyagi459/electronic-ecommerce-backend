import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Search, ShoppingBag } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { formatINR } from '../services/mockAdminData';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

function formatShippingAddress(addr) {
  if (!addr) return '—';
  if (typeof addr === 'string') return addr;
  if (typeof addr === 'object') {
    const parts = [
      addr.fullName,
      addr.street || addr.line1,
      addr.city,
      addr.state,
      addr.postalCode || addr.pincode,
      addr.country,
    ].filter(Boolean);
    const base = parts.join(', ');
    return addr.phone ? `${base} (Phone: ${addr.phone})` : base || '—';
  }
  return String(addr);
}

export default function OrdersPage() {
  const { isApiMode, loading, apiError, orders, updateOrderStatus } = useAdmin();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    setStatusFilter(searchParams.get('status') || 'all');
  }, [searchParams]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const orderStatus = String(o.orderStatus || o.status || '').toLowerCase();
      if (statusFilter !== 'all' && orderStatus !== statusFilter.toLowerCase()) return false;
      if (paymentFilter !== 'all' && o.paymentStatus !== paymentFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          String(o.id || o._id || '').toLowerCase().includes(q) ||
          String(o.customerName || o.user?.name || '').toLowerCase().includes(q) ||
          String(o.customerEmail || o.user?.email || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  return (
    <div className="space-y-6">
      {isApiMode && apiError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          Backend error: {apiError}
        </div>
      )}
      {isApiMode && loading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-500">
          Loading orders from backend...
        </div>
      )}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Order Management</h1>
        <p className="text-sm text-slate-500">
          Review orders, update order status, and manage payment state.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
        <div className="relative w-full min-w-[200px] sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID or customer..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            const val = e.target.value;
            setStatusFilter(val);
            if (val === 'all') {
              setSearchParams({});
            } else {
              setSearchParams({ status: val });
            }
          }}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 sm:w-auto"
        >
          <option value="all">All Order Status</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Processing">Processing</option>
          <option value="Shipped">Shipped</option>
          <option value="Delivered">Delivered</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 sm:w-auto"
        >
          <option value="all">All Payments</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Refunded">Refunded</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Order ID</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Order Status</th>
                <th className="px-4 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">{order.id}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-800">{order.customerName}</p>
                    <p className="text-xs text-slate-400">{order.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">{order.date}</td>
                  <td className="px-4 py-3.5 font-bold text-slate-900 whitespace-nowrap">{formatINR(order.total)}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap"><StatusBadge status={order.paymentStatus} /></td>
                  <td className="px-4 py-3.5 whitespace-nowrap"><StatusBadge status={order.orderStatus} /></td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <ShoppingBag className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-600">
                      No orders found{statusFilter !== 'all' ? ` with status "${statusFilter}"` : ''}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order Details · ${selectedOrder?.id || ''}`}
        size="md"
      >
        {selectedOrder && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2 sm:gap-4">
              <div>
                <p className="text-xs text-slate-500">Customer</p>
                <p className="font-bold text-slate-900">{selectedOrder.customerName}</p>
                <p className="text-xs text-slate-500">{selectedOrder.customerEmail}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Shipping Address</p>
                <p className="text-xs font-medium text-slate-700">
                  {formatShippingAddress(selectedOrder.shippingAddress)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Ordered Items</h4>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {(selectedOrder.items || []).map((item, idx) => {
                  const qty = Number(item.quantity ?? item.qty ?? 1);
                  const unitPrice = Number(item.price ?? item.product?.price ?? 0);
                  const itemName = item.name || item.product?.name || 'Product';
                  return (
                    <div key={idx} className="flex items-center justify-between px-4 py-3 text-sm">
                      <div>
                        <p className="font-semibold text-slate-800">{itemName}</p>
                        <p className="text-xs text-slate-400">Qty: {qty}</p>
                      </div>
                      <span className="font-bold text-slate-900">{formatINR(unitPrice * qty)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex justify-between text-base font-extrabold text-slate-900">
                <span>Order Total</span>
                <span>{formatINR(selectedOrder.total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Order Status (UI)</label>
                <select
                  value={selectedOrder.orderStatus}
                  onChange={async (e) => {
                    const next = e.target.value;
                    const oid = selectedOrder.id || selectedOrder._id;
                    const res = await updateOrderStatus(oid, next, null);
                    if (res?.ok !== false) {
                      setSelectedOrder({ ...selectedOrder, orderStatus: next, status: next.toLowerCase() });
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Payment Status (UI)</label>
                <select
                  value={selectedOrder.paymentStatus}
                  onChange={async (e) => {
                    const next = e.target.value;
                    const oid = selectedOrder.id || selectedOrder._id;
                    const res = await updateOrderStatus(oid, null, next);
                    if (res?.ok !== false) {
                      setSelectedOrder({ ...selectedOrder, paymentStatus: next });
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Refunded">Refunded</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
