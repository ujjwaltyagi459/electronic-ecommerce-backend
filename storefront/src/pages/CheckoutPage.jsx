import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ChevronDown, Lock, MapPin, Tag, Truck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getCategoryFallback } from '../services/mockData';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const isBuyNow = searchParams.get('mode') === 'buynow';

  const {
    isApiMode,
    isLoggedIn,
    cart,
    buyNowItem,
    customer,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    placeDemoOrder,
    apiError,
  } = useStore();

  const checkoutItems = useMemo(() => {
    if (isBuyNow && buyNowItem) return [buyNowItem];
    return cart;
  }, [isBuyNow, buyNowItem, cart]);

  const subtotal = checkoutItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const couponDiscount = appliedCoupon
    ? Number.isFinite(Number(appliedCoupon.discountAmount)) && Number(appliedCoupon.discountAmount) > 0
      ? Number(appliedCoupon.discountAmount)
      : Math.round((subtotal * (Number(appliedCoupon.discountPercent) || 0)) / 100)
    : 0;
  const shippingFee = subtotal === 0 || subtotal >= 5000 ? 0 : 299;
  const totalAmount = Math.max(0, subtotal - couponDiscount + shippingFee);

  const [form, setForm] = useState({
    fullName: customer.name || '',
    phone: customer.phone || '',
    line1: customer.addresses?.[0]?.line1 || '',
    city: customer.addresses?.[0]?.city || '',
    state: customer.addresses?.[0]?.state || '',
    pincode: customer.addresses?.[0]?.pincode || '',
    paymentMethod: 'Card / UPI',
  });
  const [placedOrder, setPlacedOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState(null);
  const [couponOpen, setCouponOpen] = useState(false);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) {
      setCouponMsg({ ok: false, message: 'Please enter a coupon code.' });
      return;
    }
    const res = await applyCoupon(couponInput, subtotal);
    setCouponMsg(res);
    if (res?.ok) setCouponInput('');
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
            Order Placed Successfully
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Order ID <strong className="text-slate-900">{placedOrder.id}</strong> has been confirmed.
            {isBuyNow && cart.length > 0 && ' Your other cart items remain saved.'}
          </p>
          <div className="mt-6 space-y-1.5 rounded-2xl bg-slate-50 p-4 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Items</span>
              <span className="font-semibold text-slate-900">
                {placedOrder.items.reduce((s, i) => s + i.quantity, 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Amount</span>
              <span className="font-bold text-slate-900">{formatINR(placedOrder.total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Mode</span>
              <span className="font-medium text-slate-800">{placedOrder.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Status</span>
              <span className="font-medium text-brand-600">{placedOrder.status}</span>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/account"
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              View Order History
            </Link>
            <Link
              to="/products"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center sm:px-6">
        <Breadcrumb items={[{ label: 'Cart', to: '/cart' }, { label: 'Checkout' }]} />
        <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
            Sign In Required to Checkout
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Please sign in or create an account to complete your order. Your cart items ({checkoutItems.length}) are safely saved.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/account"
              className="rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Sign In / Create Account
            </Link>
            <Link
              to="/cart"
              className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Cart
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <Breadcrumb items={[{ label: 'Checkout' }]} />
        <EmptyState
          title="No items to check out"
          description="Add products to your cart or use Buy Now on a product detail page."
          actionLabel="Browse Products"
          actionTo="/products"
        />
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const address = `${form.line1}, ${form.city}, ${form.state} ${form.pincode}`;
      const order = await placeDemoOrder({
        address,
        addressId: customer.addresses?.[0]?.id || customer.addresses?.[0]?._id,
        paymentMethod: form.paymentMethod,
        customerName: form.fullName,
        phone: form.phone,
        items: checkoutItems,
        mode: isBuyNow && buyNowItem ? 'buynow' : 'cart',
      });
      if (order) setPlacedOrder(order);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: 'Cart', to: '/cart' },
          { label: isBuyNow ? 'Buy Now Checkout' : 'Checkout' },
        ]}
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {apiError && (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 lg:col-span-3">
            {apiError}
          </div>
        )}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <MapPin className="h-5 w-5 text-brand-600" />
              Delivery Address
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Phone Number *</label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600">Street Address *</label>
                <input
                  required
                  value={form.line1}
                  onChange={(e) => setForm({ ...form, line1: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">City *</label>
                <input
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">State *</label>
                <input
                  required
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">PIN Code *</label>
                <input
                  required
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Lock className="h-5 w-5 text-brand-600" />
              Payment Method
            </h2>
            <div className="mt-4 space-y-3">
              {[
                'Card / UPI',
                'Cash on Delivery',
              ].map((method) => (
                <label
                  key={method}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                    form.paymentMethod === method
                      ? 'border-brand-500 bg-brand-50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={form.paymentMethod === method}
                    onChange={() => setForm({ ...form, paymentMethod: method })}
                    className="accent-brand-600"
                  />
                  <span className="text-sm font-medium text-slate-800">{method}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Order Review */}
        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Order Review ({checkoutItems.length})
          </h2>
          <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
            {checkoutItems.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <img
                  src={item.image || getCategoryFallback(item.category)}
                  alt={item.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getCategoryFallback(item.category);
                  }}
                  className="h-12 w-14 rounded-lg bg-slate-100 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-slate-500">Qty: {item.quantity}</p>
                </div>
                <span className="text-xs font-bold text-slate-900">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Collapsible Coupon / Promo Code Accordion (Checkout Only) */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setCouponOpen((v) => !v)}
              aria-expanded={couponOpen}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition hover:bg-slate-100"
            >
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <Tag className="h-4 w-4 text-brand-600" />
                Have a Promo Code? / Apply Coupon
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                  couponOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <div
              className={`grid transition-all duration-200 ease-out ${
                couponOpen ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyCoupon();
                      }
                    }}
                    placeholder={isApiMode ? 'Enter coupon code' : 'WELCOME10 / HOME15'}
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase focus:border-brand-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <p className={`mt-1.5 text-xs ${couponMsg.ok ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {couponMsg.message}
                  </p>
                )}
              </div>
            </div>

            {appliedCoupon && (
              <div className="mt-2.5 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                <span>
                  {appliedCoupon.code}
                  {appliedCoupon.discountType === 'percentage' && appliedCoupon.discountPercent
                    ? ` (${appliedCoupon.discountPercent}% off)`
                    : ''}{' '}
                  — -{formatINR(couponDiscount)}
                </span>
                <button
                  type="button"
                  aria-label="Remove coupon"
                  onClick={() => {
                    removeCoupon();
                    setCouponMsg(null);
                  }}
                  className="rounded p-0.5 hover:bg-emerald-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span>-{formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span className="flex items-center gap-1">
                <Truck className="h-3.5 w-3.5" /> Shipping
              </span>
              <span>{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
              <span>Final Payable</span>
              <span>{formatINR(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:bg-slate-400"
          >
            {submitting ? 'Placing Order...' : 'Place Order'}
          </button>
        </div>
      </form>
    </div>
  );
}
