import React, { useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Clock,
  FolderTree,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackageX,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  Truck,
  UserCircle,
  Users,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import ConfirmDialog from './ConfirmDialog';

const SIDEBAR_GROUPS = [
  {
    heading: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true }],
  },
  {
    heading: 'Catalog Management',
    items: [
      { to: '/products', label: 'Products', icon: Package, exact: true },
      { to: '/categories', label: 'Categories', icon: FolderTree },
      { to: '/brands', label: 'Brands', icon: Award },
    ],
  },
  {
    heading: 'Order Management',
    items: [
      { to: '/orders', label: 'All Orders', icon: ShoppingBag, exact: true },
      { to: '/orders?status=Pending', label: 'Pending Orders', icon: Clock },
      { to: '/orders?status=Processing', label: 'Processing Orders', icon: RefreshCw },
      { to: '/orders?status=Shipped', label: 'Shipped Orders', icon: Truck },
      { to: '/orders?status=Delivered', label: 'Delivered Orders', icon: CheckCircle2 },
      { to: '/orders?status=Cancelled', label: 'Cancelled Orders', icon: XCircle },
    ],
  },
  {
    heading: 'Customer Management',
    items: [{ to: '/customers', label: 'Customers', icon: Users }],
  },
  {
    heading: 'Inventory Management',
    items: [
      { to: '/inventory', label: 'Inventory Overview', icon: Boxes, exact: true },
      { to: '/inventory?filter=low', label: 'Low Stock Products', icon: AlertTriangle },
      { to: '/inventory?filter=out', label: 'Out of Stock Products', icon: PackageX },
    ],
  },
  {
    heading: 'Marketing & Promotions',
    items: [
      { to: '/coupons', label: 'Offers & Coupons', icon: Tag },
      { to: '/banners', label: 'Homepage Banners', icon: ImageIcon },
    ],
  },
  {
    heading: 'Analytics & Reports',
    items: [{ to: '/reports', label: 'Reports & Analytics', icon: BarChart3 }],
  },
  {
    heading: 'Administration',
    items: [
      { to: '/admin-users', label: 'Admin Users & Roles', icon: Shield },
      { to: '/login-activity', label: 'Login Activity', icon: History },
      { to: '/settings', label: 'General Settings', icon: Settings },
    ],
  },
];

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/products': 'Products',
  '/categories': 'Categories',
  '/brands': 'Brands',
  '/orders': 'Orders',
  '/customers': 'Customers',
  '/inventory': 'Inventory',
  '/coupons': 'Offers & Coupons',
  '/banners': 'Homepage Banners',
  '/reports': 'Reports & Analytics',
  '/admin-users': 'Admin Users & Roles',
  '/login-activity': 'Login Activity',
  '/profile': 'Admin Profile',
  '/settings': 'General Settings',
};

export default function AdminLayout({ children }) {
  const { logoutMock, orders, currentAdmin } = useAdmin();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const pendingOrdersCount = orders.filter((o) => o.orderStatus === 'Pending').length;
  const pageTitle = ROUTE_TITLES[location.pathname] || 'Admin Console';

  const currentFull = `${location.pathname}${location.search}`;

  const isLinkActive = (item) => {
    if (item.exact) {
      return location.pathname === item.to && !location.search;
    }
    if (item.to.includes('?')) {
      return currentFull === item.to;
    }
    return location.pathname === item.to;
  };

  const requestLogout = () => {
    setProfileOpen(false);
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = () => {
    setLogoutConfirmOpen(false);
    logoutMock();
    navigate('/login', { replace: true });
  };

  const adminInitials = useMemo(
    () => (currentAdmin?.name || 'AD').slice(0, 2).toUpperCase(),
    [currentAdmin]
  );

  const renderSidebarContent = (isMobile = false) => {
    const showLabels = isMobile || !collapsed;

    return (
      <div className="flex h-full flex-col bg-navy-900 text-white">
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/15 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            {showLabels && (
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold leading-none tracking-tight">
                  BHOOMI<span className="text-brand-400">MART</span>
                </p>
                <p className="mt-1 truncate text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  Admin Console
                </p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:inline-flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Grouped Navigation (Open Storefront & Admin Profile removed) */}
        <nav className="sidebar-scroll flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.heading}>
              {showLabels && (
                <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-blue-200/80">
                  {group.heading}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isLinkActive(item);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={!showLabels ? item.label : undefined}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                        active
                          ? 'bg-white text-brand-600 font-semibold shadow-sm'
                          : 'text-white/90 hover:bg-white/15 hover:text-white'
                      } ${!showLabels ? 'justify-center' : ''}`}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {showLabels && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden truncate text-[11px] font-medium text-slate-400 sm:block">
                BHOOMIMART Admin / <span className="text-slate-600">{pageTitle}</span>
              </p>
              <h2 className="truncate text-sm font-bold leading-none text-slate-900 sm:text-base">
                {pageTitle}
              </h2>
            </div>
          </div>

          {/* Right Controls: Notifications + Profile Dropdown */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <NavLink
              to="/orders?status=Pending"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Pending orders"
              title={`${pendingOrdersCount} pending orders`}
            >
              <Bell className="h-4 w-4" />
              {pendingOrdersCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
              )}
            </NavLink>

            {/* Top-Right Profile Dropdown Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1 pl-1.5 pr-2.5 transition hover:bg-slate-50"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy-900 text-xs font-bold text-white">
                  {adminInitials}
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-20 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl"
                  >
                    <div className="border-b border-slate-100 px-4 py-2.5">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {currentAdmin?.name || 'Admin'}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {currentAdmin?.email || 'admin@bhoomimart.in'}
                      </p>
                    </div>
                    <NavLink
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <UserCircle className="h-4 w-4 text-slate-400" />
                      Profile
                    </NavLink>
                    <NavLink
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="h-4 w-4 text-slate-400" />
                      Account Settings
                    </NavLink>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={requestLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden p-3.5 sm:p-6 lg:p-8">{children}</main>
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={confirmLogout}
        title="Logout"
        message="Are you sure you want to logout?"
        confirmLabel="Logout"
      />
    </div>
  );
}
