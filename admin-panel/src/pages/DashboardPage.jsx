import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdmin } from '../context/AdminContext';
import { formatINR, getCategoryFallback } from '../services/mockAdminData';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';

const PIE_COLORS = ['#2f6bff', '#f59e0b', '#10b981'];

export default function DashboardPage() {
  const { isApiMode, dashboardStats, loading, apiError, products, orders, customers, categories } = useAdmin();

  const metrics = useMemo(() => {
    if (isApiMode && dashboardStats) {
      return {
        totalRevenue: Number(dashboardStats.totalRevenue ?? dashboardStats.revenue ?? 0),
        pendingOrders: Number(dashboardStats.pendingOrders ?? 0),
        completedOrders: Number(dashboardStats.deliveredOrders ?? dashboardStats.completedOrders ?? 0),
        cancelledOrders: Number(dashboardStats.cancelledOrders ?? 0),
        lowStock: Number(dashboardStats.lowStockCount ?? dashboardStats.lowStock ?? 0),
        outOfStock: Number(dashboardStats.outOfStockCount ?? dashboardStats.outOfStock ?? 0),
      };
    }
    const validOrders = orders.filter((o) => String(o.orderStatus || o.status || '').toLowerCase() !== 'cancelled');
    const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const pendingOrders = orders.filter((o) => String(o.orderStatus || o.status || '').toLowerCase() === 'pending').length;
    const completedOrders = orders.filter((o) => String(o.orderStatus || o.status || '').toLowerCase() === 'delivered').length;
    const cancelledOrders = orders.filter((o) => String(o.orderStatus || o.status || '').toLowerCase() === 'cancelled').length;
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
    const outOfStock = products.filter((p) => p.stock <= 0).length;

    return {
      totalRevenue,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      lowStock,
      outOfStock,
    };
  }, [isApiMode, dashboardStats, products, orders]);

  const categoryStats = useMemo(
    () =>
      categories.map((cat) => ({
        name: cat.name,
        value: products.filter((p) => p.category === cat.slug).length,
      })),
    [categories, products]
  );

  // Derive revenue/orders by date strictly from actual orders
  const ordersByDate = useMemo(() => {
    const map = {};
    for (const o of orders) {
      if (o.orderStatus === 'Cancelled') continue;
      const d = o.date || 'Unknown';
      if (!map[d]) map[d] = { date: d, revenue: 0, orders: 0 };
      map[d].revenue += Number(o.total) || 0;
      map[d].orders += 1;
    }
    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
  }, [orders]);

  const inventoryAlerts = useMemo(
    () => products.filter((p) => p.stock <= 5).slice(0, 6),
    [products]
  );

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      {isApiMode && apiError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          Backend error: {apiError}
        </div>
      )}
      {isApiMode && loading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-500">
          Loading live dashboard metrics...
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Dashboard Overview</h1>
          <p className="text-sm text-slate-500">
            Live summary across Electronics, Electrical &amp; Furniture.
          </p>
        </div>
        <Link
          to="/products"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 sm:w-auto"
        >
          Manage Products
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Revenue (Excl. Cancelled)"
          value={formatINR(metrics.totalRevenue)}
          icon={IndianRupee}
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          title="Total Orders"
          value={orders.length}
          icon={ShoppingBag}
          iconBg="bg-brand-50 text-brand-600"
        />
        <StatCard
          title="Total Products"
          value={products.length}
          icon={Package}
          iconBg="bg-amber-50 text-amber-600"
        />
        <StatCard
          title="Total Customers"
          value={customers.length}
          icon={Users}
          iconBg="bg-violet-50 text-violet-600"
        />
      </div>

      {/* Secondary Status KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {[
          { label: 'Pending Orders', value: metrics.pendingOrders, icon: Clock, cls: 'text-amber-700 bg-amber-50' },
          { label: 'Completed Orders', value: metrics.completedOrders, icon: CheckCircle2, cls: 'text-emerald-700 bg-emerald-50' },
          { label: 'Cancelled Orders', value: metrics.cancelledOrders, icon: XCircle, cls: 'text-rose-700 bg-rose-50' },
          { label: 'Low Stock Items', value: metrics.lowStock, icon: AlertTriangle, cls: 'text-orange-700 bg-orange-50' },
          { label: 'Out of Stock', value: metrics.outOfStock, icon: Package, cls: 'text-slate-700 bg-slate-100' },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition-shadow hover:shadow-md last:col-span-2 sm:p-4 sm:last:col-span-1"
          >
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.cls}`}>
              <item.icon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-lg font-extrabold leading-none text-slate-900">{item.value}</p>
              <p className="mt-1 text-[11px] font-medium text-slate-500">{item.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Revenue & Orders Chart</h2>
            <p className="text-xs text-slate-500">Generated strictly from recorded non-cancelled orders</p>
          </div>
          {ordersByDate.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center">
              <ShoppingBag className="h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-600">No order data yet</p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                Revenue and order charts populate automatically once orders are placed.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ordersByDate}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v, name) => [name === 'revenue' ? formatINR(v) : v, name]} />
                  <Bar dataKey="revenue" fill="#2f6bff" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Products by Category</h2>
          <p className="text-xs text-slate-500">Catalogue distribution</p>
          <div className="mt-2 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={82}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {categoryStats.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-2">
            {categoryStats.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span className="font-medium text-slate-700">{item.name}</span>
                </div>
                <span className="font-bold text-slate-900">{item.value} items</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom: Recent Orders + Inventory Alerts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
            <Link to="/orders" className="text-xs font-semibold text-brand-600 hover:underline">
              View All
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center">
              <p className="text-sm font-semibold text-slate-600">No orders recorded yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Orders placed at checkout will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase text-slate-400">
                    <th className="pb-3 pr-3">Order ID</th>
                    <th className="pb-3 pr-3">Customer</th>
                    <th className="pb-3 pr-3">Amount</th>
                    <th className="pb-3 pr-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/60">
                      <td className="whitespace-nowrap py-3 pr-3 font-semibold text-slate-900">{order.id}</td>
                      <td className="whitespace-nowrap py-3 pr-3 text-slate-600">{order.customerName}</td>
                      <td className="whitespace-nowrap py-3 pr-3 font-bold text-slate-900">{formatINR(order.total)}</td>
                      <td className="py-3"><StatusBadge status={order.orderStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Inventory Alerts</h2>
            <Link to="/inventory" className="text-xs font-semibold text-brand-600 hover:underline">
              Manage Stock
            </Link>
          </div>
          {inventoryAlerts.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">All products are adequately stocked.</p>
          ) : (
            <div className="space-y-3">
              {inventoryAlerts.map((prod) => (
                <div key={prod.id} className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-slate-50">
                  <img
                    src={prod.images?.[0] || getCategoryFallback(prod.category)}
                    alt={prod.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getCategoryFallback(prod.category);
                    }}
                    className="h-11 w-14 shrink-0 rounded-lg bg-slate-100 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-900">{prod.name}</p>
                    <p className="text-[11px] capitalize text-slate-500">{prod.category} · {prod.sku}</p>
                  </div>
                  <StatusBadge status={prod.stock <= 0 ? 'Out of Stock' : 'Low Stock'} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
