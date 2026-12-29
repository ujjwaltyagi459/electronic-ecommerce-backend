import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { env } from '../config/env';
import {
  addressesApi,
  cartApi,
  categoriesApi,
  couponsApi,
  customerAuthApi,
  normalizeCategory,
  normalizeProduct,
  ordersApi,
  paymentsApi,
  productsApi,
  reviewsApi,
  wishlistApi,
} from '../services/api';
import { customerTokens } from '../services/apiClient';
import { CATEGORIES, COUPONS, DEMO_CUSTOMER, INITIAL_ORDERS, PRODUCTS } from '../services/mockData';

const StoreContext = createContext(null);

const STORAGE_KEYS = {
  cart: 'electromart_store_cart_v3',
  wishlist: 'electromart_store_wishlist_v3',
  orders: 'electromart_store_orders_v3',
  customer: 'electromart_store_customer_v3',
  registeredCustomers: 'electromart_store_registered_customers_v1',
  auth: 'electromart_store_auth_v3',
  recentlyViewed: 'electromart_store_recent_v3',
  buyNow: 'electromart_store_buynow_v3',
  coupon: 'electromart_store_coupon_v3',
};

async function hashPassword(password) {
  const value = String(password || '');
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback non-plaintext digest if Web Crypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv1a_${(h >>> 0).toString(16)}`;
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeCartItems(data) {
  const rawItems = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
  return rawItems
    .map((entry) => {
      const p = entry.product && typeof entry.product === 'object' ? normalizeProduct(entry.product) : null;
      if (p) {
        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          brand: p.brand,
          category: p.category,
          categoryLabel: p.categoryLabel,
          subcategory: p.subcategory,
          price: p.price,
          mrp: p.mrp,
          image: p.image,
          stock: p.stock,
          quantity: Number(entry.quantity || 1),
        };
      }
      return {
        id: entry.productId || entry.product || entry.id,
        name: entry.name || 'Product',
        price: Number(entry.price || 0),
        mrp: Number(entry.mrp || entry.price || 0),
        image: entry.image || '',
        stock: Number(entry.stock ?? 99),
        quantity: Number(entry.quantity || 1),
      };
    })
    .filter((i) => i.id);
}

export function StoreProvider({ children }) {
  const isApiMode = !env.useMockData;

  const [products, setProducts] = useState(() =>
    isApiMode ? [] : PRODUCTS.filter((p) => p.status === 'active')
  );
  const [categories, setCategories] = useState(() => (isApiMode ? [] : CATEGORIES));
  const [catalogLoading, setCatalogLoading] = useState(isApiMode);
  const [catalogError, setCatalogError] = useState(null);
  const [cart, setCart] = useState(() => readStorage(STORAGE_KEYS.cart, []));
  const [wishlist, setWishlist] = useState(() => readStorage(STORAGE_KEYS.wishlist, []));
  const [orders, setOrders] = useState(() => readStorage(STORAGE_KEYS.orders, INITIAL_ORDERS));
  const [customer, setCustomer] = useState(() =>
    isApiMode ? { name: '', email: '', phone: '', addresses: [] } : readStorage(STORAGE_KEYS.customer, DEMO_CUSTOMER)
  );
  const [isLoggedIn, setIsLoggedIn] = useState(() =>
    isApiMode ? Boolean(customerTokens.getAccess()) : readStorage(STORAGE_KEYS.auth, false)
  );
  const [recentlyViewed, setRecentlyViewed] = useState(() =>
    readStorage(STORAGE_KEYS.recentlyViewed, [])
  );
  const [buyNowItem, setBuyNowItem] = useState(() => readStorage(STORAGE_KEYS.buyNow, null));
  const [appliedCoupon, setAppliedCoupon] = useState(() => readStorage(STORAGE_KEYS.coupon, null));
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [toast, setToast] = useState(null);
  const orderSubmittingRef = useRef(false);

  useEffect(() => { localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist)); }, [wishlist]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders)); }, [orders]);
  useEffect(() => {
    if (!isApiMode) localStorage.setItem(STORAGE_KEYS.customer, JSON.stringify(customer));
  }, [customer, isApiMode]);
  useEffect(() => {
    if (!isApiMode) localStorage.setItem(STORAGE_KEYS.auth, JSON.stringify(isLoggedIn));
  }, [isLoggedIn, isApiMode]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.recentlyViewed, JSON.stringify(recentlyViewed)); }, [recentlyViewed]);
  useEffect(() => {
    if (buyNowItem) {
      localStorage.setItem(STORAGE_KEYS.buyNow, JSON.stringify(buyNowItem));
    } else {
      localStorage.removeItem(STORAGE_KEYS.buyNow);
    }
  }, [buyNowItem]);
  useEffect(() => {
    if (appliedCoupon) {
      localStorage.setItem(STORAGE_KEYS.coupon, JSON.stringify(appliedCoupon));
    } else {
      localStorage.removeItem(STORAGE_KEYS.coupon);
    }
  }, [appliedCoupon]);

  const clearApiError = useCallback(() => setApiError(null), []);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev));
    }, 3000);
  }, []);

  const handleApiFailure = useCallback(
    (err, fallbackMsg = 'Request failed') => {
      const msg = err?.message || fallbackMsg;
      setApiError(msg);
      showToast(msg, 'error');
      return { ok: false, message: msg, error: err };
    },
    [showToast]
  );

  // Load public catalog from backend in live API mode (zero mock fallback on failure)
  const refreshCatalog = useCallback(async () => {
    if (!isApiMode) return;
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [catRes, prodRes] = await Promise.all([
        categoriesApi.list({ isActive: true }),
        productsApi.list({ page: 1, limit: 100 }),
      ]);
      setCategories(
        Array.isArray(catRes?.data) ? catRes.data.map(normalizeCategory).filter(Boolean) : []
      );
      setProducts(
        Array.isArray(prodRes?.data) ? prodRes.data.map(normalizeProduct).filter(Boolean) : []
      );
    } catch (err) {
      setCatalogError(err?.message || 'Could not load catalogue from backend.');
      setCategories([]);
      setProducts([]);
    } finally {
      setCatalogLoading(false);
    }
  }, [isApiMode]);

  useEffect(() => {
    if (isApiMode) refreshCatalog();
  }, [isApiMode, refreshCatalog]);

  // Sync authenticated customer resources from backend (API mode only)
  const syncCustomerData = useCallback(async () => {
    if (!isApiMode || !customerTokens.getAccess()) return;
    setLoading(true);
    setApiError(null);
    try {
      const [profileRes, cartRes, wishRes, addrRes, ordersRes] = await Promise.all([
        customerAuthApi.getProfile(),
        cartApi.get(),
        wishlistApi.get(),
        addressesApi.list(),
        ordersApi.listMine(),
      ]);

      const profile = profileRes?.data || {};
      const addresses = Array.isArray(addrRes?.data) ? addrRes.data : [];
      setCustomer({
        id: profile.id || profile._id,
        name: profile.name || '',
        email: profile.email || '',
        role: profile.role || 'customer',
        phone: profile.phone || '',
        addresses,
      });
      setCart(normalizeCartItems(cartRes?.data));
      const wishRaw = Array.isArray(wishRes?.data?.products)
        ? wishRes.data.products
        : Array.isArray(wishRes?.data)
        ? wishRes.data
        : [];
      setWishlist(wishRaw.map(normalizeProduct).filter(Boolean));
      setOrders(Array.isArray(ordersRes?.data) ? ordersRes.data : []);
      setIsLoggedIn(true);
    } catch (err) {
      handleApiFailure(err, 'Could not load account data from backend.');
    } finally {
      setLoading(false);
    }
  }, [isApiMode, handleApiFailure]);

  useEffect(() => {
    if (isApiMode && customerTokens.getAccess()) {
      syncCustomerData();
    }
  }, [isApiMode, syncCustomerData]);

  const addRecentlyViewed = useCallback((product) => {
    if (!product?.id) return;
    setRecentlyViewed((prev) => {
      const next = [product.id, ...prev.filter((id) => id !== product.id)];
      return next.slice(0, 8);
    });
  }, []);

  // ================= CART =================
  const addToCart = async (product, quantity = 1) => {
    const maxStock = Number(product.stock ?? 0);
    if (maxStock <= 0) {
      showToast(`"${product.name}" is currently out of stock`, 'info');
      return { ok: false, message: 'Out of stock' };
    }
    const safeQty = Math.max(1, Math.min(Number(quantity) || 1, maxStock));

    if (isApiMode) {
      if (!isLoggedIn) {
        const msg = 'Please sign in to add items to your cart.';
        showToast(msg, 'info');
        return { ok: false, message: msg };
      }
      setLoading(true);
      try {
        const res = await cartApi.add({ productId: product.id, quantity: safeQty });
        setCart(normalizeCartItems(res?.data));
        showToast(`Added "${product.name}" to cart`);
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Failed to add item to cart');
      } finally {
        setLoading(false);
      }
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: Math.min(item.quantity + safeQty, maxStock), stock: maxStock }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          sku: product.sku,
          name: product.name,
          brand: product.brand,
          category: product.category,
          categoryLabel: product.categoryLabel,
          subcategory: product.subcategory,
          price: product.price,
          mrp: product.mrp,
          image: product.image,
          stock: maxStock,
          quantity: safeQty,
        },
      ];
    });
    showToast(`Added "${product.name}" to cart (local mock)`);
    return { ok: true };
  };

  const updateCartQuantity = async (productId, quantity) => {
    if (quantity <= 0) return removeFromCart(productId);

    if (isApiMode) {
      setLoading(true);
      try {
        const res = await cartApi.updateQuantity(productId, quantity);
        setCart(normalizeCartItems(res?.data));
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Failed to update quantity');
      } finally {
        setLoading(false);
      }
    }

    setCart((prev) =>
      prev.map((item) =>
        item.id === productId
          ? { ...item, quantity: Math.max(1, Math.min(quantity, item.stock || 99)) }
          : item
      )
    );
    return { ok: true };
  };

  const removeFromCart = async (productId) => {
    if (isApiMode) {
      setLoading(true);
      try {
        const res = await cartApi.remove(productId);
        setCart(normalizeCartItems(res?.data));
        showToast('Removed item from cart', 'info');
        return { ok: true };
      } catch (err) {
        return handleApiFailure(err, 'Failed to remove item from cart');
      } finally {
        setLoading(false);
      }
    }

    setCart((prev) => prev.filter((item) => item.id !== productId));
    showToast('Removed item from cart (local mock)', 'info');
    return { ok: true };
  };

  const moveToWishlist = async (item) => {
    if (isApiMode) {
      const wishRes = await toggleWishlist(item);
      if (wishRes?.ok) await removeFromCart(item.id);
      return wishRes;
    }

    setWishlist((prev) => {
      if (prev.some((w) => w.id === item.id)) return prev;
      return [
        ...prev,
        {
          id: item.id,
          sku: item.sku,
          name: item.name,
          brand: item.brand,
          category: item.category,
          categoryLabel: item.categoryLabel,
          subcategory: item.subcategory,
          price: item.price,
          mrp: item.mrp,
          rating: item.rating,
          image: item.image,
          stock: item.stock,
        },
      ];
    });
    setCart((prev) => prev.filter((c) => c.id !== item.id));
    showToast(`Moved "${item.name}" to wishlist`);
    return { ok: true };
  };

  const clearCart = async () => {
    if (isApiMode) {
      setLoading(true);
      try {
        await cartApi.clear();
        setCart([]);
        setAppliedCoupon(null);
        return { ok: true };
      } catch (err) {
        return handleApiFailure(err, 'Failed to clear cart');
      } finally {
        setLoading(false);
      }
    }
    setCart([]);
    setAppliedCoupon(null);
    return { ok: true };
  };

  const startBuyNow = (product, quantity = 1) => {
    const maxStock = Number(product.stock ?? 0);
    if (maxStock <= 0) {
      showToast(`"${product.name}" is out of stock`, 'info');
      return false;
    }
    const safeQty = Math.max(1, Math.min(Number(quantity) || 1, maxStock));
    setBuyNowItem({
      id: product.id,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      category: product.category,
      categoryLabel: product.categoryLabel,
      subcategory: product.subcategory,
      price: product.price,
      mrp: product.mrp,
      image: product.image,
      stock: maxStock,
      quantity: safeQty,
    });
    return true;
  };

  const clearBuyNow = () => setBuyNowItem(null);

  // ================= WISHLIST =================
  const toggleWishlist = async (product) => {
    const exists = wishlist.some((item) => item.id === product.id);

    if (isApiMode) {
      if (!isLoggedIn) {
        const msg = 'Please sign in to manage your wishlist.';
        showToast(msg, 'info');
        return { ok: false, message: msg };
      }
      setLoading(true);
      try {
        if (exists) {
          await wishlistApi.remove(product.id);
          setWishlist((prev) => prev.filter((item) => item.id !== product.id));
          showToast('Removed from wishlist', 'info');
        } else {
          await wishlistApi.add(product.id);
          setWishlist((prev) => [...prev, product]);
          showToast(`Saved "${product.name}" to wishlist`);
        }
        return { ok: true };
      } catch (err) {
        return handleApiFailure(err, 'Wishlist update failed');
      } finally {
        setLoading(false);
      }
    }

    if (exists) {
      setWishlist((prev) => prev.filter((item) => item.id !== product.id));
      showToast('Removed from wishlist (local mock)', 'info');
    } else {
      setWishlist((prev) => [
        ...prev,
        {
          id: product.id,
          sku: product.sku,
          name: product.name,
          brand: product.brand,
          category: product.category,
          categoryLabel: product.categoryLabel,
          subcategory: product.subcategory,
          price: product.price,
          mrp: product.mrp,
          rating: product.rating,
          image: product.image,
          stock: product.stock,
        },
      ]);
      showToast(`Saved "${product.name}" to wishlist`);
    }
    return { ok: true };
  };

  const isInWishlist = (productId) => wishlist.some((item) => item.id === productId);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const mrpTotal = cart.reduce((sum, item) => sum + (item.mrp || item.price) * item.quantity, 0);
  const productSavings = Math.max(0, mrpTotal - subtotal);

  // ================= COUPONS =================
  const applyCoupon = async (rawCode, baseSubtotal = subtotal) => {
    const code = rawCode.trim().toUpperCase();

    if (isApiMode) {
      setLoading(true);
      try {
        const res = await couponsApi.apply({ code, orderAmount: baseSubtotal });
        const d = res?.data || {};
        setAppliedCoupon({
          code: d.code || code,
          discountAmount: Number(d.discountAmount ?? d.discount ?? 0),
          discountPercent: Number(d.discountValue ?? 0),
          discountType: d.discountType || 'fixed',
        });
        showToast(`Coupon ${code} applied`);
        return { ok: true, message: res?.message || `${code} applied`, data: d };
      } catch (err) {
        return handleApiFailure(err, 'Coupon could not be applied');
      } finally {
        setLoading(false);
      }
    }

    const found = COUPONS.find((c) => c.code === code);
    if (!found) {
      return { ok: false, message: 'Invalid coupon code. Try WELCOME10 or HOME15.' };
    }
    if (found.minTotal && baseSubtotal < found.minTotal) {
      return { ok: false, message: `Minimum order value of ₹${found.minTotal.toLocaleString('en-IN')} required.` };
    }
    setAppliedCoupon(found);
    showToast(`Coupon ${found.code} applied (local mock)`);
    return { ok: true, message: `${found.code} applied: ${found.discountPercent}% off` };
  };

  const removeCoupon = () => setAppliedCoupon(null);

  const couponDiscount = appliedCoupon
    ? appliedCoupon.discountAmount !== undefined && appliedCoupon.discountType === 'fixed'
      ? Math.min(subtotal, Number(appliedCoupon.discountAmount))
      : Math.round((subtotal * (appliedCoupon.discountPercent || 0)) / 100)
    : 0;
  const shippingFee = subtotal === 0 || subtotal >= 5000 ? 0 : 299;
  const totalAmount = Math.max(0, subtotal - couponDiscount + shippingFee);

  // ================= CHECKOUT & ORDERS =================
  const previewCheckout = async (addressId) => {
    if (!isApiMode) return { ok: true, data: { subtotal, discount: couponDiscount, shippingFee, total: totalAmount } };
    try {
      const res = await ordersApi.checkoutPreview({ addressId });
      return { ok: true, data: res?.data };
    } catch (err) {
      return handleApiFailure(err, 'Checkout preview failed');
    }
  };

  const placeDemoOrder = async ({
    address,
    addressId,
    paymentMethod,
    customerName,
    phone,
    items,
    mode = 'cart',
  }) => {
    // Rule 1 & 2: Hard authentication guard — guests can NEVER create orders.
    if (!isLoggedIn || (isApiMode && !customerTokens.getAccess())) {
      const msg = 'Please sign in to place your order.';
      setApiError(msg);
      showToast(msg, 'error');
      return null;
    }

    // Prevent duplicate rapid order submissions
    if (orderSubmittingRef.current) {
      showToast('Order submission is already in progress.', 'info');
      return null;
    }
    orderSubmittingRef.current = true;

    try {
      if (isApiMode) {
        setLoading(true);
        try {
          const backendMethod = String(paymentMethod || '').toUpperCase().includes('RAZORPAY')
            ? 'RAZORPAY'
            : 'COD';
          const orderRes = await ordersApi.create({
            addressId: addressId || address?.id,
            paymentMethod: backendMethod,
          });
          const created = orderRes?.data;
          if (!created || (!created.id && !created._id)) {
            throw new Error('Backend did not return a valid created order.');
          }
          if (backendMethod === 'COD') {
            await paymentsApi.confirmCod(created.id || created._id);
          }
          setOrders((prev) => [created, ...prev]);
          setCart([]);
          setBuyNowItem(null);
          setAppliedCoupon(null);
          showToast(`Order ${created.id || created._id} placed successfully`);
          return created;
        } catch (err) {
          handleApiFailure(err, 'Order placement failed');
          return null;
        } finally {
          setLoading(false);
        }
      }

      const orderItems = items || cart;
      const orderSubtotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const orderDiscount = appliedCoupon
        ? Math.round((orderSubtotal * (appliedCoupon.discountPercent || 0)) / 100)
        : 0;
      const orderShipping = orderSubtotal === 0 || orderSubtotal >= 5000 ? 0 : 299;
      const orderTotal = Math.max(0, orderSubtotal - orderDiscount + orderShipping);

      const uniqueId = `ORD-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
      const newOrder = {
        id: uniqueId,
        date: new Date().toISOString().slice(0, 10),
        createdAt: new Date().toISOString(),
        status: 'Processing',
        paymentStatus: paymentMethod.includes('Cash') ? 'Pending (COD)' : 'Unverified (Demo)',
        paymentMethod,
        customerName: customerName || customer.name,
        phone: phone || customer.phone,
        subtotal: orderSubtotal,
        discount: orderDiscount,
        shippingFee: orderShipping,
        total: orderTotal,
        shippingAddress: address,
        items: orderItems.map((i) => ({
          id: i.id,
          sku: i.sku,
          name: i.name,
          category: i.category,
          price: i.price,
          mrp: i.mrp,
          quantity: i.quantity,
          image: i.image,
        })),
      };

      setOrders((prev) => [newOrder, ...prev]);

      if (mode === 'buynow') {
        setBuyNowItem(null);
        setAppliedCoupon(null);
      } else {
        const purchasedIds = new Set(orderItems.map((i) => i.id));
        setCart((prev) => prev.filter((item) => !purchasedIds.has(item.id)));
        setAppliedCoupon(null);
      }

      showToast(`Order ${newOrder.id} placed (local mock)`);
      return newOrder;
    } finally {
      orderSubmittingRef.current = false;
    }
  };

  const cancelOrder = async (orderId) => {
    if (isApiMode) {
      setLoading(true);
      try {
        const res = await ordersApi.cancel(orderId);
        setOrders((prev) => prev.map((o) => ((o.id || o._id) === orderId ? res?.data || { ...o, status: 'cancelled' } : o)));
        showToast('Order cancelled', 'info');
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Failed to cancel order');
      } finally {
        setLoading(false);
      }
    }
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'Cancelled' } : o)));
    showToast('Order cancelled', 'info');
    return { ok: true };
  };

  // ================= AUTH =================
  const registerDemoCustomer = async ({ name, email, phone, password }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    const cleanPhone = String(phone || '').trim();

    if (isApiMode) {
      setLoading(true);
      try {
        const res = await customerAuthApi.register({ name: cleanName, email: cleanEmail, password });
        if (!res?.accessToken) {
          const msg = 'Registration failed: backend did not return a valid access token.';
          setApiError(msg);
          showToast(msg, 'error');
          return { ok: false, message: msg };
        }
        setCustomer({ ...(res?.data || {}), phone: cleanPhone, addresses: [] });
        setIsLoggedIn(true);
        await syncCustomerData();
        showToast(`Account created for ${cleanName}`);
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Registration failed');
      } finally {
        setLoading(false);
      }
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, message: 'Please enter a valid email address.' };
    }
    if (!password || String(password).length < 6) {
      return { ok: false, message: 'Password must be at least 6 characters.' };
    }

    const registered = readStorage(STORAGE_KEYS.registeredCustomers, []);
    if (registered.some((u) => String(u.email || '').toLowerCase() === cleanEmail)) {
      const msg = 'An account with this email already exists. Please sign in.';
      showToast(msg, 'error');
      return { ok: false, message: msg };
    }

    const passwordHash = await hashPassword(password);
    const memberSince = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    const nextRegistered = [
      ...registered,
      { name: cleanName, email: cleanEmail, phone: cleanPhone, passwordHash, memberSince },
    ];
    localStorage.setItem(STORAGE_KEYS.registeredCustomers, JSON.stringify(nextRegistered));

    setCustomer({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      memberSince,
      addresses: cleanEmail === DEMO_CUSTOMER.email.toLowerCase() ? DEMO_CUSTOMER.addresses || [] : [],
    });
    setIsLoggedIn(true);
    showToast(`Account created for ${cleanName}`);
    return { ok: true };
  };

  const loginDemoCustomer = async ({ email, password }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (isApiMode) {
      setLoading(true);
      try {
        const res = await customerAuthApi.login({ email: cleanEmail, password });
        if (!res?.accessToken) {
          const msg = 'Login failed: backend did not return a valid access token.';
          setApiError(msg);
          showToast(msg, 'error');
          return { ok: false, message: msg };
        }
        setCustomer((prev) => ({ ...prev, ...(res?.data || {}) }));
        setIsLoggedIn(true);
        // Safely sync guest cart items into customer server cart on login with failure reporting
        const guestItems = readStorage(STORAGE_KEYS.cart, []);
        if (Array.isArray(guestItems) && guestItems.length > 0) {
          const syncResults = await Promise.allSettled(
            guestItems.map((item) =>
              cartApi.add({
                productId: item.id,
                quantity: Math.max(1, Number(item.quantity) || 1),
              })
            )
          );
          const failedCount = syncResults.filter((r) => r.status === 'rejected').length;
          if (failedCount > 0) {
            showToast(
              `${failedCount} guest cart item(s) could not be synced with your account.`,
              'info'
            );
          }
        }
        await syncCustomerData();
        showToast('Signed in successfully');
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Login failed');
      } finally {
        setLoading(false);
      }
    }

    const registered = readStorage(STORAGE_KEYS.registeredCustomers, []);
    const matched = registered.find((u) => String(u.email || '').toLowerCase() === cleanEmail);
    if (!matched) {
      const msg = 'No registered account found for this email. Please register first.';
      showToast(msg, 'error');
      return { ok: false, message: msg };
    }

    const attemptedHash = await hashPassword(password);
    if (!matched.passwordHash || attemptedHash !== matched.passwordHash) {
      const msg = 'Incorrect password. Please try again.';
      showToast(msg, 'error');
      return { ok: false, message: msg };
    }

    setCustomer((prev) => ({
      ...prev,
      name: matched.name || prev.name,
      email: matched.email,
      phone: matched.phone || prev.phone,
      memberSince: matched.memberSince || prev.memberSince,
    }));
    setIsLoggedIn(true);
    showToast('Signed in successfully');
    return { ok: true };
  };

  const logoutDemoCustomer = async () => {
    if (isApiMode) {
      setLoading(true);
      try {
        await customerAuthApi.logout();
      } catch {
        // Still clear local auth session on logout
      } finally {
        setLoading(false);
      }
      setCart([]);
      setWishlist([]);
      setOrders([]);
      setCustomer({ name: '', email: '', phone: '', addresses: [] });
    }
    setIsLoggedIn(false);
    showToast('Signed out successfully', 'info');
  };

  const updateCustomerProfile = async (updates) => {
    if (isApiMode) {
      setLoading(true);
      try {
        const res = await customerAuthApi.updateProfile({ name: updates.name, email: updates.email });
        setCustomer((prev) => ({ ...prev, ...(res?.data || updates) }));
        showToast('Profile updated');
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Profile update failed');
      } finally {
        setLoading(false);
      }
    }

    setCustomer((prev) => ({ ...prev, ...updates }));
    showToast('Profile updated locally');
    return { ok: true };
  };

  const changeCustomerPassword = async ({ currentPassword, newPassword }) => {
    if (!isApiMode) {
      return { ok: false, message: 'Password change requires backend connection.' };
    }
    setLoading(true);
    try {
      const res = await customerAuthApi.changePassword({ currentPassword, newPassword });
      showToast('Password updated successfully');
      return { ok: true, message: res?.message };
    } catch (err) {
      return handleApiFailure(err, 'Password change failed');
    } finally {
      setLoading(false);
    }
  };

  // ================= ADDRESSES =================
  const addCustomerAddress = async (addr) => {
    if (isApiMode) {
      setLoading(true);
      try {
        const payload = {
          fullName: (addr.fullName || customer.name || '').trim(),
          phone: (addr.phone || customer.phone || '').trim(),
          street: (addr.street || addr.line1 || '').trim(),
          city: (addr.city || '').trim(),
          state: (addr.state || '').trim(),
          postalCode: (addr.postalCode || addr.pincode || '').trim(),
          country: (addr.country || 'India').trim(),
          isDefault: Boolean(
            addr.isDefault !== undefined ? addr.isDefault : (customer.addresses || []).length === 0
          ),
        };
        const res = await addressesApi.add(payload);
        const created = res?.data;
        const normalized = {
          ...created,
          id: created?.id || created?._id,
          label: addr.label || (created?.isDefault ? 'Default' : 'Saved'),
          line1: created?.street || payload.street,
          pincode: created?.postalCode || payload.postalCode,
        };
        setCustomer((prev) => ({
          ...prev,
          addresses: [...(prev.addresses || []), normalized],
        }));
        showToast('Address saved');
        return { ok: true, data: normalized };
      } catch (err) {
        return handleApiFailure(err, 'Failed to save address');
      } finally {
        setLoading(false);
      }
    }

    const newAddr = {
      ...addr,
      id: `addr-${Date.now()}`,
      isDefault: (customer.addresses || []).length === 0,
    };
    setCustomer((prev) => ({
      ...prev,
      addresses: [...(prev.addresses || []), newAddr],
    }));
    showToast('Address saved locally');
    return { ok: true, data: newAddr };
  };

  const updateCustomerAddress = async (id, updates) => {
    if (isApiMode) {
      setLoading(true);
      try {
        const res = await addressesApi.update(id, updates);
        setCustomer((prev) => ({
          ...prev,
          addresses: (prev.addresses || []).map((a) => ((a.id || a._id) === id ? res?.data || { ...a, ...updates } : a)),
        }));
        showToast('Address updated');
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Failed to update address');
      } finally {
        setLoading(false);
      }
    }

    setCustomer((prev) => ({
      ...prev,
      addresses: (prev.addresses || []).map((a) => (a.id === id ? { ...a, ...updates } : a)),
    }));
    showToast('Address updated locally');
    return { ok: true };
  };

  const removeCustomerAddress = async (id) => {
    if (isApiMode) {
      setLoading(true);
      try {
        await addressesApi.remove(id);
        setCustomer((prev) => ({
          ...prev,
          addresses: (prev.addresses || []).filter((a) => (a.id || a._id) !== id),
        }));
        showToast('Address removed', 'info');
        return { ok: true };
      } catch (err) {
        return handleApiFailure(err, 'Failed to remove address');
      } finally {
        setLoading(false);
      }
    }

    setCustomer((prev) => ({
      ...prev,
      addresses: (prev.addresses || []).filter((a) => a.id !== id),
    }));
    showToast('Address removed', 'info');
    return { ok: true };
  };

  // ================= REVIEWS (API-backed, zero fake data) =================
  const loadProductReviews = useCallback(
    async (productId) => {
      if (!isApiMode) return { ok: true, data: [] };
      try {
        const res = await reviewsApi.listByProduct(productId);
        return { ok: true, data: Array.isArray(res?.data) ? res.data : [] };
      } catch (err) {
        return handleApiFailure(err, 'Could not load reviews');
      }
    },
    [isApiMode, handleApiFailure]
  );

  const submitProductReview = async (productId, { rating, comment }) => {
    if (!isApiMode) return { ok: false, message: 'Reviews require backend connection.' };
    try {
      const res = await reviewsApi.add(productId, { rating, comment });
      showToast('Review submitted');
      return { ok: true, data: res?.data };
    } catch (err) {
      return handleApiFailure(err, 'Could not submit review');
    }
  };

  const updateProductReview = async (reviewId, payload) => {
    if (!isApiMode) return { ok: false, message: 'Reviews require backend connection.' };
    try {
      const res = await reviewsApi.update(reviewId, payload);
      showToast('Review updated');
      return { ok: true, data: res?.data };
    } catch (err) {
      return handleApiFailure(err, 'Could not update review');
    }
  };

  const deleteProductReview = async (reviewId) => {
    if (!isApiMode) return { ok: false, message: 'Reviews require backend connection.' };
    try {
      await reviewsApi.remove(reviewId);
      showToast('Review deleted', 'info');
      return { ok: true };
    } catch (err) {
      return handleApiFailure(err, 'Could not delete review');
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        isApiMode,
        loading,
        apiError,
        clearApiError,
        products,
        categories,
        catalogSource: isApiMode ? 'live' : 'mock',
        catalogLoading,
        catalogError,
        refreshCatalog,
        syncCustomerData,
        cart,
        cartCount,
        wishlist,
        orders,
        customer,
        isLoggedIn,
        recentlyViewed,
        buyNowItem,
        appliedCoupon,
        toast,
        subtotal,
        mrpTotal,
        productSavings,
        couponDiscount,
        shippingFee,
        totalAmount,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        moveToWishlist,
        clearCart,
        startBuyNow,
        clearBuyNow,
        addRecentlyViewed,
        toggleWishlist,
        isInWishlist,
        applyCoupon,
        removeCoupon,
        previewCheckout,
        placeDemoOrder,
        cancelOrder,
        registerDemoCustomer,
        loginDemoCustomer,
        logoutDemoCustomer,
        updateCustomerProfile,
        changeCustomerPassword,
        addCustomerAddress,
        updateCustomerAddress,
        removeCustomerAddress,
        loadProductReviews,
        submitProductReview,
        updateProductReview,
        deleteProductReview,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
