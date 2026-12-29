import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Trash2,
  User,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getCategoryFallback } from '../services/mockData';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ONLY_RE = /^(?=.*\d)\+?[0-9\s\-()]+$/;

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

function mapAuthError(res) {
  const status = res?.error?.status;
  const code = res?.error?.code;
  if (status === 401) return 'Invalid email or password.';
  if (status === 403) return 'You are not authorized to access this account.';
  if (status === 0 || code === 'BACKEND_UNAVAILABLE') return 'Unable to connect. Please try again.';
  if (status >= 500) return 'Something went wrong. Please try again.';
  return res?.message || 'Invalid email or password.';
}

export default function AccountPage() {
  const {
    isApiMode,
    loading: storeLoading,
    apiError,
    clearApiError,
    customer,
    isLoggedIn,
    orders,
    wishlist,
    registerDemoCustomer,
    loginDemoCustomer,
    logoutDemoCustomer,
    updateCustomerProfile,
    addCustomerAddress,
    removeCustomerAddress,
    cancelOrder,
  } = useStore();

  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [authForm, setAuthForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [authFieldErrors, setAuthFieldErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const [tab, setTab] = useState('orders');
  const [name, setName] = useState(customer.name);
  const [email, setEmail] = useState(customer.email);
  const [phone, setPhone] = useState(customer.phone);

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    line1: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [showAddrForm, setShowAddrForm] = useState(false);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (authLoading) return;
    setAuthError('');

    const trimmedEmail = authForm.email.trim();
    const errs = {};

    if (authMode === 'forgot') {
      if (!trimmedEmail) errs.email = 'Email address is required.';
      else if (!EMAIL_RE.test(trimmedEmail)) errs.email = 'Please enter a valid email address.';
      setAuthFieldErrors(errs);
      if (Object.keys(errs).length > 0) return;
      setForgotSent(true);
      return;
    }

    if (authMode === 'register' && authForm.name.trim().length < 2) {
      errs.name = 'Please enter your full name.';
    }
    if (!trimmedEmail) {
      errs.email = 'Email address is required.';
    } else if (authMode === 'login' && PHONE_ONLY_RE.test(trimmedEmail)) {
      errs.email = 'Mobile number is not allowed. Please enter your email address.';
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!authForm.password || authForm.password.trim().length === 0) {
      errs.password = 'Password is required.';
    } else if (authMode === 'register' && authForm.password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }

    setAuthFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setAuthLoading(true);
    try {
      // Trim email only; NEVER trim or modify password value
      const res =
        authMode === 'register'
          ? await registerDemoCustomer({
              name: authForm.name.trim(),
              email: trimmedEmail,
              phone: authForm.phone.trim(),
              password: authForm.password,
            })
          : await loginDemoCustomer({
              email: trimmedEmail,
              password: authForm.password,
            });

      if (res?.ok === false) {
        setAuthError(mapAuthError(res));
      } else {
        if (authMode === 'register') setName(authForm.name.trim());
        setEmail(trimmedEmail);
        if (authMode === 'register') setPhone(authForm.phone.trim());
        setAuthForm((prev) => ({ ...prev, password: '' }));
      }
    } catch {
      setAuthError('Unable to connect. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    clearApiError?.();
    await updateCustomerProfile({ name, email, phone });
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    clearApiError?.();
    const res = await addCustomerAddress({
      ...addrForm,
      fullName: name || customer.name,
      phone: phone || customer.phone,
      street: addrForm.line1,
      postalCode: addrForm.pincode,
      country: 'India',
    });
    if (res?.ok !== false) {
      setAddrForm({ label: 'Home', line1: '', city: '', state: '', pincode: '' });
      setShowAddrForm(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
        <Breadcrumb items={[{ label: authMode === 'register' ? 'Create Account' : 'Sign In' }]} />

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:grid md:grid-cols-12">
          {/* Left Branding Panel */}
          <div className="hidden flex-col justify-between bg-brand-600 p-8 text-white md:col-span-5 md:flex">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                  <Zap className="h-5 w-5 text-amber-300" />
                </div>
                <span className="text-xl font-extrabold tracking-tight">
                  BHOOMI<span className="text-brand-300">MART</span>
                </span>
              </div>
              <h2 className="mt-8 text-2xl font-extrabold leading-tight">
                {authMode === 'register'
                  ? 'Welcome to BHOOMIMART'
                  : 'Good to see you again'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                Access your orders, manage saved addresses, track deliveries, and save your favourite Electronics, Electrical, and Furniture items.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-xs text-slate-200 backdrop-blur-sm">
              Free shipping on orders above ₹5,000 · Use code <strong className="text-white">WELCOME10</strong> at checkout.
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-7 sm:p-10 md:col-span-7">
            {authMode === 'forgot' ? (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                    setForgotSent(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Sign In
                </button>
                <h1 className="text-2xl font-extrabold text-slate-900">Forgot Password</h1>
                <p className="text-sm text-slate-500">
                  Enter your registered email address and we will send you a password reset link.
                </p>

                {authError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {authError}
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-slate-700">Email Address *</label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      placeholder="name@example.com"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                </div>

                {forgotSent ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
                    If an account matches <strong>{authForm.email}</strong>, a password reset instruction has been queued.
                  </div>
                ) : (
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
                  >
                    Send Reset Link
                  </button>
                )}
              </form>
            ) : (
              <>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  {authMode === 'login' ? 'Welcome to BHOOMIMART' : 'Create Your Account'}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  {authMode === 'login'
                    ? 'Enter your email and password to continue.'
                    : 'Register to manage your orders, wishlist, and addresses.'}
                </p>

                {/* Switch Tabs */}
                <div className="mt-6 flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setAuthError(''); }}
                    className={`flex-1 rounded-lg py-2 transition ${
                      authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('register'); setAuthError(''); }}
                    className={`flex-1 rounded-lg py-2 transition ${
                      authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Register / Create Account
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} noValidate className="mt-5 space-y-4">
                  {authError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                    >
                      {authError}
                    </div>
                  )}

                  {authMode === 'register' && (
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Full Name *</label>
                      <div className="relative mt-1.5">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          required
                          value={authForm.name}
                          onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                          placeholder="Enter your full name"
                          className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Email Address *</label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="customer-email"
                        type="email"
                        autoComplete="email"
                        aria-invalid={Boolean(authFieldErrors.email)}
                        aria-describedby={authFieldErrors.email ? 'customer-email-err' : undefined}
                        value={authForm.email}
                        onChange={(e) => {
                          const nextEmail = e.target.value;
                          setAuthForm((prev) => ({ ...prev, email: nextEmail }));
                          if (authMode === 'login') {
                            const trimmed = nextEmail.trim();
                            if (trimmed && PHONE_ONLY_RE.test(trimmed)) {
                              setAuthFieldErrors((prev) => ({
                                ...prev,
                                email: 'Mobile number is not allowed. Please enter your email address.',
                              }));
                            } else if (authFieldErrors.email) {
                              setAuthFieldErrors((prev) => ({ ...prev, email: '' }));
                            }
                          } else if (authFieldErrors.email) {
                            setAuthFieldErrors((prev) => ({ ...prev, email: '' }));
                          }
                        }}
                        placeholder="you@example.com"
                        className={`w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm focus:outline-none focus:ring-2 ${
                          authFieldErrors.email
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                            : 'border-slate-200 focus:border-brand-500 focus:ring-brand-500/20'
                        }`}
                      />
                    </div>
                    {authFieldErrors.email && (
                      <p id="customer-email-err" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                        {authFieldErrors.email}
                      </p>
                    )}
                  </div>

                  {authMode === 'register' && (
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Phone Number *</label>
                      <div className="relative mt-1.5">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          required
                          value={authForm.phone}
                          onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                          placeholder="+91 98765 43210"
                          className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">Password *</label>
                      {authMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('forgot');
                            setAuthError('');
                            setForgotSent(false);
                          }}
                          className="text-xs font-semibold text-brand-600 hover:underline"
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="customer-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                        aria-invalid={Boolean(authFieldErrors.password)}
                        aria-describedby={authFieldErrors.password ? 'customer-password-err' : undefined}
                        value={authForm.password}
                        onChange={(e) => {
                          setAuthForm({ ...authForm, password: e.target.value });
                          if (authFieldErrors.password) setAuthFieldErrors((prev) => ({ ...prev, password: '' }));
                        }}
                        placeholder="Enter your password"
                        className={`w-full rounded-xl border py-2.5 pl-10 pr-10 text-sm focus:outline-none focus:ring-2 ${
                          authFieldErrors.password
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                            : 'border-slate-200 focus:border-brand-500 focus:ring-brand-500/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {authFieldErrors.password && (
                      <p id="customer-password-err" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                        {authFieldErrors.password}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-brand-400"
                  >
                    {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {authMode === 'login'
                      ? authLoading
                        ? 'Signing In...'
                        : 'Sign In'
                      : 'Create Account'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'My Account' }]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
              {(customer.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{customer.name}</p>
              <p className="truncate text-xs text-slate-500">{customer.email}</p>
            </div>
          </div>

          <div className="mt-4 space-y-1">
            {[
              { id: 'orders', label: 'My Orders', icon: Package, badge: orders.length },
              { id: 'profile', label: 'Profile Settings', icon: User },
              { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  tab === item.id ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>
                {typeof item.badge === 'number' && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}

            <Link
              to="/wishlist"
              className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2.5">
                <Heart className="h-4 w-4" />
                Wishlist
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {wishlist.length}
              </span>
            </Link>

            <button
              type="button"
              onClick={logoutDemoCustomer}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </aside>

        <div className="lg:col-span-3">
          {isApiMode && apiError && (
            <div
              role="alert"
              className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
            >
              <span>{apiError}</span>
              <button
                type="button"
                onClick={() => clearApiError?.()}
                className="shrink-0 font-bold text-rose-600 hover:text-rose-800"
              >
                Dismiss
              </button>
            </div>
          )}
          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900">Order History</h2>
              {orders.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No orders placed yet"
                  description="Your completed orders will appear here."
                  actionLabel="Shop Products"
                  actionTo="/products"
                />
              ) : (
                orders.map((order, orderIdx) => {
                  const oid = order.id || order._id || `order-${orderIdx}`;
                  const orderDate =
                    order.date || (order.createdAt ? String(order.createdAt).slice(0, 10) : '');
                  const orderStatus = order.orderStatus || order.status || 'Pending';
                  const orderTotal = Number(order.total ?? order.totalAmount ?? 0);
                  return (
                    <div key={oid} className="rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{oid}</p>
                          {orderDate && (
                            <p className="text-xs text-slate-500">Placed on {orderDate}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                            {orderStatus}
                          </span>
                          <span className="text-sm font-extrabold text-slate-900">
                            {formatINR(orderTotal)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 space-y-3">
                        {(order.items || []).map((item, itemIdx) => {
                          const itemKey = `${oid}-${item.id || item._id || item.product?._id || itemIdx}`;
                          const itemName = item.name || item.product?.name || 'Product';
                          const itemQty = Number(item.quantity ?? item.qty ?? 1);
                          const itemPrice = Number(item.price ?? item.product?.price ?? 0);
                          const rawImg =
                            (typeof item.image === 'string' ? item.image : item.image?.url) ||
                            item.product?.images?.[0]?.url ||
                            item.product?.images?.[0];
                          const imgSrc =
                            (typeof rawImg === 'string' ? rawImg : '') ||
                            getCategoryFallback(item.category);
                          return (
                            <div key={itemKey} className="flex items-center gap-3">
                              <img
                                src={imgSrc}
                                alt={itemName}
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = getCategoryFallback(item.category);
                                }}
                                className="h-12 w-14 rounded-lg bg-slate-100 object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-800">{itemName}</p>
                                <p className="text-xs text-slate-500">
                                  Qty {itemQty} · {formatINR(itemPrice)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-slate-400">
                          Ship to: {formatShippingAddress(order.shippingAddress)}
                        </p>
                        {['pending', 'confirmed', 'processing'].includes(String(orderStatus).toLowerCase()) && (
                          <button
                            type="button"
                            disabled={storeLoading}
                            onClick={() => cancelOrder(oid)}
                            className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-bold text-slate-900">Profile Settings</h2>
              <p className="mt-1 text-xs text-slate-500">
                Keep your contact details up to date for faster checkout.
              </p>
              <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Full Name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Phone</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'addresses' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Saved Addresses</h2>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Address
                </button>
              </div>

              {showAddrForm && (
                <form
                  onSubmit={handleAddAddress}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2"
                >
                  <input
                    required
                    placeholder="Label (Home / Office)"
                    value={addrForm.label}
                    onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="PIN Code"
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Street Address"
                    value={addrForm.line1}
                    onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="City"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="State"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <div className="flex justify-end gap-2 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => setShowAddrForm(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                    >
                      Save Address
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(customer.addresses || []).map((addr, idx) => {
                  const addrId = addr.id || addr._id || `addr-${idx}`;
                  return (
                    <div key={addrId} className="rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">
                          {addr.label || (addr.isDefault ? 'Default' : 'Saved')}
                        </span>
                        <div className="flex items-center gap-2">
                          {addr.isDefault && (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              Default
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeCustomerAddress(addrId)}
                            className="rounded p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{addr.line1 || addr.street}</p>
                      <p className="text-sm text-slate-600">
                        {addr.city}, {addr.state} - {addr.pincode || addr.postalCode}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
