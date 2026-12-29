import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { env } from '../config/env';
import {
  adminAuthApi,
  adminCategoriesApi,
  adminCouponsApi,
  adminDashboardApi,
  adminOrdersApi,
  adminProductsApi,
  buildCategoryPayload,
  buildProductMultipart,
  normalizeAdminCategory,
  normalizeAdminCoupon,
  normalizeAdminOrder,
  normalizeAdminProduct,
  toBackendProductPayload,
} from '../services/adminApi';
import { adminTokens } from '../services/apiClient';
import {
  INITIAL_ADMIN_USERS,
  INITIAL_BANNERS,
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_CUSTOMERS,
  INITIAL_LOGIN_ACTIVITY,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_STOCK_HISTORY,
} from '../services/mockAdminData';

const AdminContext = createContext(null);

const KEYS = {
  auth: 'electromart_admin_auth_v3',
  currentAdmin: 'electromart_admin_current_v3',
  products: 'electromart_admin_products_v3',
  categories: 'electromart_admin_categories_v3',
  orders: 'electromart_admin_orders_v3',
  customers: 'electromart_admin_customers_v3',
  coupons: 'electromart_admin_coupons_v3',
  banners: 'electromart_admin_banners_v3',
  adminUsers: 'electromart_admin_users_v3',
  loginActivity: 'electromart_admin_login_activity_v3',
  stockHistory: 'electromart_admin_stock_history_v3',
};

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function AdminProvider({ children }) {
  const isApiMode = !env.useMockData;

  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    isApiMode ? Boolean(adminTokens.getAccess()) : load(KEYS.auth, false)
  );
  const [currentAdmin, setCurrentAdmin] = useState(() =>
    isApiMode ? null : load(KEYS.currentAdmin, null)
  );
  const [products, setProducts] = useState(() =>
    isApiMode ? [] : load(KEYS.products, INITIAL_PRODUCTS)
  );
  const [categories, setCategories] = useState(() =>
    isApiMode ? [] : load(KEYS.categories, INITIAL_CATEGORIES)
  );
  const [orders, setOrders] = useState(() =>
    isApiMode ? [] : load(KEYS.orders, INITIAL_ORDERS)
  );
  const [coupons, setCoupons] = useState(() =>
    isApiMode ? [] : load(KEYS.coupons, INITIAL_COUPONS)
  );
  const [dashboardStats, setDashboardStats] = useState(null);

  // Frontend-only modules (no backend endpoints exist in FRONTEND_API_DOCUMENTATION.md)
  const [customers] = useState(() => load(KEYS.customers, INITIAL_CUSTOMERS));
  const [banners, setBanners] = useState(() => load(KEYS.banners, INITIAL_BANNERS));
  const [adminUsers, setAdminUsers] = useState(() => load(KEYS.adminUsers, INITIAL_ADMIN_USERS));
  const [loginActivity, setLoginActivity] = useState(() =>
    load(KEYS.loginActivity, INITIAL_LOGIN_ACTIVITY)
  );
  const [stockHistory, setStockHistory] = useState(() =>
    load(KEYS.stockHistory, INITIAL_STOCK_HISTORY)
  );

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!isApiMode) localStorage.setItem(KEYS.auth, JSON.stringify(isAuthenticated));
  }, [isAuthenticated, isApiMode]);
  useEffect(() => {
    if (!isApiMode) localStorage.setItem(KEYS.currentAdmin, JSON.stringify(currentAdmin));
  }, [currentAdmin, isApiMode]);
  useEffect(() => {
    if (!isApiMode) localStorage.setItem(KEYS.products, JSON.stringify(products));
  }, [products, isApiMode]);
  useEffect(() => {
    if (!isApiMode) localStorage.setItem(KEYS.categories, JSON.stringify(categories));
  }, [categories, isApiMode]);
  useEffect(() => {
    if (!isApiMode) localStorage.setItem(KEYS.orders, JSON.stringify(orders));
  }, [orders, isApiMode]);
  useEffect(() => {
    if (!isApiMode) localStorage.setItem(KEYS.coupons, JSON.stringify(coupons));
  }, [coupons, isApiMode]);

  useEffect(() => { localStorage.setItem(KEYS.customers, JSON.stringify(customers)); }, [customers]);
  useEffect(() => { localStorage.setItem(KEYS.banners, JSON.stringify(banners)); }, [banners]);
  useEffect(() => { localStorage.setItem(KEYS.adminUsers, JSON.stringify(adminUsers)); }, [adminUsers]);
  useEffect(() => { localStorage.setItem(KEYS.loginActivity, JSON.stringify(loginActivity)); }, [loginActivity]);
  useEffect(() => { localStorage.setItem(KEYS.stockHistory, JSON.stringify(stockHistory)); }, [stockHistory]);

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

  // Sync admin resources from documented backend endpoints (API mode only)
  const syncAdminData = useCallback(async () => {
    if (!isApiMode || !adminTokens.getAccess()) return;
    setLoading(true);
    setApiError(null);
    const extractList = (res, key) => {
      if (Array.isArray(res?.data)) return res.data;
      if (Array.isArray(res?.data?.[key])) return res.data[key];
      if (Array.isArray(res?.[key])) return res[key];
      if (Array.isArray(res)) return res;
      return [];
    };
    try {
      const results = await Promise.allSettled([
        adminAuthApi.getProfile(),
        adminCategoriesApi.list(),
        adminProductsApi.list({ page: 1, limit: 100 }),
        adminOrdersApi.listAll(),
        adminCouponsApi.list(),
        adminDashboardApi.getStats(10),
      ]);

      const [profileRes, catRes, prodRes, ordRes, cpnRes, dashRes] = results;
      const failures = [];

      if (profileRes.status === 'fulfilled') {
        setCurrentAdmin(profileRes.value?.data || null);
        setIsAuthenticated(true);
      } else {
        failures.push(profileRes.reason?.message || 'Failed to load admin profile.');
      }

      if (catRes.status === 'fulfilled') {
        setCategories(extractList(catRes.value, 'categories').map(normalizeAdminCategory).filter(Boolean));
      } else {
        failures.push(catRes.reason?.message || 'Failed to load categories.');
      }

      if (prodRes.status === 'fulfilled') {
        setProducts(extractList(prodRes.value, 'products').map(normalizeAdminProduct).filter(Boolean));
      } else {
        failures.push(prodRes.reason?.message || 'Failed to load products.');
      }

      if (ordRes.status === 'fulfilled') {
        setOrders(extractList(ordRes.value, 'orders').map(normalizeAdminOrder).filter(Boolean));
      } else {
        failures.push(ordRes.reason?.message || 'Failed to load orders.');
      }

      if (cpnRes.status === 'fulfilled') {
        setCoupons(extractList(cpnRes.value, 'coupons').map(normalizeAdminCoupon).filter(Boolean));
      } else {
        failures.push(cpnRes.reason?.message || 'Failed to load coupons.');
      }

      if (dashRes.status === 'fulfilled') {
        setDashboardStats(dashRes.value?.data || null);
      } else {
        failures.push(dashRes.reason?.message || 'Failed to load dashboard stats.');
      }

      if (failures.length > 0) {
        setApiError(failures[0]);
      }
    } catch (err) {
      handleApiFailure(err, 'Could not load admin data from backend.');
    } finally {
      setLoading(false);
    }
  }, [isApiMode, handleApiFailure]);

  useEffect(() => {
    if (isApiMode && adminTokens.getAccess()) {
      syncAdminData();
    }
  }, [isApiMode, syncAdminData]);

  // ================= AUTH =================
  const PREDEFINED_DEMO_ADMIN_EMAIL = 'admin@bhoomimart.in';

  const loginMock = async (email = '', password = '') => {
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (isApiMode) {
      setLoading(true);
      try {
        const res = await adminAuthApi.login({ email: cleanEmail, password });
        if (!res?.accessToken) {
          const msg = 'Admin login failed: backend did not return a valid access token.';
          setApiError(msg);
          showToast(msg, 'error');
          return { ok: false, message: msg };
        }
        setCurrentAdmin(res?.data || null);
        setIsAuthenticated(true);
        await syncAdminData();
        showToast('Signed in successfully');
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Admin login failed');
      } finally {
        setLoading(false);
      }
    }

    const matchedAdmin = adminUsers.find(
      (u) => String(u.email || '').trim().toLowerCase() === cleanEmail && u.status !== 'Inactive'
    );
    const isAllowedEmail =
      cleanEmail === PREDEFINED_DEMO_ADMIN_EMAIL || Boolean(matchedAdmin);

    if (!cleanEmail || !isAllowedEmail) {
      const msg = `Unauthorized admin email. Sign in with ${PREDEFINED_DEMO_ADMIN_EMAIL} or a registered active admin account.`;
      showToast(msg, 'error');
      return { ok: false, message: msg };
    }

    if (!password || String(password).length < 6) {
      const msg = 'Password must be at least 6 characters.';
      showToast(msg, 'error');
      return { ok: false, message: msg };
    }

    const now = new Date().toISOString();
    const adminSession = {
      name: matchedAdmin?.name || cleanEmail.split('@')[0],
      email: cleanEmail,
      role: matchedAdmin?.role || 'Store Admin',
      lastLogin: now,
    };
    setCurrentAdmin(adminSession);
    setIsAuthenticated(true);
    setLoginActivity((prev) => [
      {
        id: `evt-${Date.now()}`,
        user: cleanEmail,
        event: 'Login',
        timestamp: now,
        source: 'Admin Console',
      },
      ...prev,
    ]);
    showToast('Signed in successfully (local mock)');
    return { ok: true };
  };

  const logoutMock = async () => {
    if (isApiMode) {
      setLoading(true);
      try {
        await adminAuthApi.logout();
      } catch {
        // Clear local session regardless
      } finally {
        setLoading(false);
      }
      setProducts([]);
      setCategories([]);
      setOrders([]);
      setCoupons([]);
      setDashboardStats(null);
    } else if (currentAdmin?.email) {
      setLoginActivity((prev) => [
        {
          id: `evt-${Date.now()}`,
          user: currentAdmin.email,
          event: 'Logout',
          timestamp: new Date().toISOString(),
          source: 'Admin Console',
        },
        ...prev,
      ]);
    }
    setIsAuthenticated(false);
    setCurrentAdmin(null);
    localStorage.setItem(KEYS.auth, JSON.stringify(false));
    localStorage.removeItem(KEYS.currentAdmin);
  };

  // Hard authorization guard for all protected admin mutations
  const requireAdminAuth = useCallback(() => {
    if (!isAuthenticated || (isApiMode && !adminTokens.getAccess())) {
      const msg = 'Admin authentication required to perform this action.';
      setApiError(msg);
      showToast(msg, 'error');
      return { ok: false, message: msg };
    }
    return null;
  }, [isAuthenticated, isApiMode, showToast]);

  // ================= PRODUCTS & IMAGES =================
  const addProduct = async (product, imageFiles = []) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (isApiMode) {
      setLoading(true);
      try {
        const body =
          Array.isArray(imageFiles) && imageFiles.length > 0
            ? buildProductMultipart(product, imageFiles)
            : toBackendProductPayload(product);
        const res = await adminProductsApi.create(body);
        const normalized = normalizeAdminProduct(res?.data);
        setProducts((prev) => [normalized, ...prev]);
        showToast(`Added "${normalized.name}"`);
        return { ok: true, data: normalized };
      } catch (err) {
        return handleApiFailure(err, 'Failed to create product');
      } finally {
        setLoading(false);
      }
    }

    const newItem = { ...product, id: `prod-${Date.now()}`, sold: 0 };
    setProducts((prev) => [newItem, ...prev]);
    showToast(`Added "${newItem.name}" (local mock)`);
    return { ok: true, data: newItem };
  };

  const updateProduct = async (id, updates, imageFiles = []) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (isApiMode) {
      setLoading(true);
      try {
        const existing = products.find((p) => p.id === id) || {};
        const merged = { ...existing, ...updates };
        const body =
          Array.isArray(imageFiles) && imageFiles.length > 0
            ? buildProductMultipart(merged, imageFiles)
            : toBackendProductPayload(merged);
        const res = await adminProductsApi.update(id, body);
        const normalized = normalizeAdminProduct(res?.data);
        setProducts((prev) => prev.map((p) => (p.id === id ? normalized : p)));
        showToast('Product updated');
        return { ok: true, data: normalized };
      } catch (err) {
        return handleApiFailure(err, 'Failed to update product');
      } finally {
        setLoading(false);
      }
    }

    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    showToast('Product updated (local mock)');
    return { ok: true };
  };

  const deleteProduct = async (id) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (isApiMode) {
      setLoading(true);
      try {
        await adminProductsApi.remove(id);
        setProducts((prev) => prev.filter((p) => p.id !== id));
        showToast('Product deleted', 'info');
        return { ok: true };
      } catch (err) {
        return handleApiFailure(err, 'Failed to delete product');
      } finally {
        setLoading(false);
      }
    }

    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast('Product deleted (local mock)', 'info');
    return { ok: true };
  };

  const uploadProductImages = async (id, files) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (!isApiMode) return { ok: false, message: 'Server image upload requires backend connection.' };
    setLoading(true);
    try {
      const res = await adminProductsApi.uploadImages(id, files);
      const normalized = normalizeAdminProduct(res?.data);
      if (normalized) setProducts((prev) => prev.map((p) => (p.id === id ? normalized : p)));
      showToast('Images uploaded');
      return { ok: true, data: normalized };
    } catch (err) {
      return handleApiFailure(err, 'Image upload failed');
    } finally {
      setLoading(false);
    }
  };

  const deleteProductImage = async (id, publicId) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (!isApiMode) return { ok: false, message: 'Server image delete requires backend connection.' };
    setLoading(true);
    try {
      const res = await adminProductsApi.deleteImage(id, publicId);
      const normalized = normalizeAdminProduct(res?.data);
      if (normalized) setProducts((prev) => prev.map((p) => (p.id === id ? normalized : p)));
      showToast('Image deleted', 'info');
      return { ok: true, data: normalized };
    } catch (err) {
      return handleApiFailure(err, 'Image delete failed');
    } finally {
      setLoading(false);
    }
  };

  // ================= INVENTORY =================
  const adjustStock = async (productId, newStock, note = 'Manual adjustment') => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    const safeStock = Math.max(0, Number(newStock) || 0);
    const target = products.find((p) => p.id === productId);
    if (!target) return { ok: false, message: 'Product not found' };

    if (isApiMode) {
      setLoading(true);
      try {
        await adminDashboardApi.updateInventory(productId, { stock: safeStock });
      } catch (err) {
        setLoading(false);
        return handleApiFailure(err, 'Inventory update failed');
      } finally {
        setLoading(false);
      }
    }

    const prevStock = Number(target.stock ?? 0);
    const nextStatus = safeStock <= 0 ? 'Out of Stock' : safeStock <= 5 ? 'Low Stock' : 'Active';

    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stock: safeStock, status: nextStatus } : p))
    );
    setStockHistory((prev) => [
      {
        id: `stk-${Date.now()}`,
        productId,
        sku: target.sku,
        productName: target.name,
        previousStock: prevStock,
        newStock: safeStock,
        delta: safeStock - prevStock,
        note,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
    showToast(`Stock updated for ${target.sku}: ${prevStock} → ${safeStock}`);
    return { ok: true };
  };

  // ================= CATEGORIES (with GET /:id/fields + multipart image/customFields) =================
  const getCategoryFields = useCallback(
    async (idOrSlug) => {
      if (!isApiMode || !idOrSlug) return { ok: true, data: [] };
      try {
        const res = await adminCategoriesApi.getFields(idOrSlug);
        const fields = Array.isArray(res?.data?.customFields)
          ? res.data.customFields
          : Array.isArray(res?.data)
          ? res.data
          : [];
        return { ok: true, data: fields };
      } catch (err) {
        return handleApiFailure(err, 'Could not load category custom fields');
      }
    },
    [isApiMode, handleApiFailure]
  );

  const addCategory = async (cat, imageFile = null) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (isApiMode) {
      setLoading(true);
      try {
        const body = buildCategoryPayload({
          name: cat.name,
          description: cat.description || '',
          customFields: cat.customFields || [],
          isActive: cat.status !== 'Inactive',
          imageFile,
        });
        const res = await adminCategoriesApi.create(body);
        const created = normalizeAdminCategory(res?.data);
        setCategories((prev) => [...prev, created]);
        showToast(`Category "${created?.name || cat.name}" added`);
        return { ok: true, data: created };
      } catch (err) {
        return handleApiFailure(err, 'Failed to add category');
      } finally {
        setLoading(false);
      }
    }

    const newCat = {
      ...cat,
      id: `cat-${Date.now()}`,
      slug: cat.name.toLowerCase().replace(/\s+/g, '-'),
      subcategories: cat.subcategories || [],
      customFields: cat.customFields || [],
    };
    setCategories((prev) => [...prev, newCat]);
    showToast(`Category "${newCat.name}" added`);
    return { ok: true, data: newCat };
  };

  const updateCategory = async (id, updates, imageFile = null) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (isApiMode) {
      setLoading(true);
      try {
        const body = buildCategoryPayload({
          name: updates.name,
          description: updates.description || '',
          customFields: updates.customFields || [],
          isActive: updates.status !== 'Inactive',
          imageFile,
        });
        const res = await adminCategoriesApi.update(id, body);
        const updated = normalizeAdminCategory(res?.data);
        setCategories((prev) =>
          prev.map((c) => ((c.id || c._id) === id ? updated || { ...c, ...updates } : c))
        );
        showToast('Category updated');
        return { ok: true, data: updated };
      } catch (err) {
        return handleApiFailure(err, 'Failed to update category');
      } finally {
        setLoading(false);
      }
    }

    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    showToast('Category updated');
    return { ok: true };
  };

  const deleteCategory = async (id) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (isApiMode) {
      setLoading(true);
      try {
        await adminCategoriesApi.remove(id);
        setCategories((prev) => prev.filter((c) => (c.id || c._id) !== id));
        showToast('Category removed', 'info');
        return { ok: true };
      } catch (err) {
        return handleApiFailure(err, 'Failed to remove category');
      } finally {
        setLoading(false);
      }
    }

    setCategories((prev) => prev.filter((c) => c.id !== id));
    showToast('Category removed', 'info');
    return { ok: true };
  };

  // ================= ORDERS =================
  const updateOrderStatus = async (orderId, orderStatus, paymentStatus) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (isApiMode) {
      setLoading(true);
      try {
        const backendStatus = String(orderStatus || '').toLowerCase();
        const res = await adminOrdersApi.updateStatus(orderId, backendStatus);
        setOrders((prev) =>
          prev.map((o) => ((o.id || o._id) === orderId ? res?.data || { ...o, status: backendStatus } : o))
        );
        showToast(`Order ${orderId} updated`);
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Order status update failed');
      } finally {
        setLoading(false);
      }
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              ...(orderStatus ? { orderStatus } : {}),
              ...(paymentStatus ? { paymentStatus } : {}),
            }
          : o
      )
    );
    showToast(`Order ${orderId} updated`);
    return { ok: true };
  };

  // ================= COUPONS =================
  const addCoupon = async (coupon) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (isApiMode) {
      setLoading(true);
      try {
        const res = await adminCouponsApi.create({
          code: coupon.code,
          discountType: coupon.discountType || 'percentage',
          discountValue: Number(coupon.discountValue ?? coupon.value ?? 0),
          minOrderAmount: Number(coupon.minOrderAmount ?? coupon.minOrder ?? 0),
          maxDiscount: coupon.maxDiscount ? Number(coupon.maxDiscount) : undefined,
          usageLimit: coupon.usageLimit ? Number(coupon.usageLimit) : undefined,
          expiresAt: coupon.expiresAt || coupon.expiry,
        });
        setCoupons((prev) => [res?.data, ...prev]);
        showToast(`Coupon ${coupon.code} added`);
        return { ok: true, data: res?.data };
      } catch (err) {
        return handleApiFailure(err, 'Failed to create coupon');
      } finally {
        setLoading(false);
      }
    }

    setCoupons((prev) => [{ ...coupon, id: `cp-${Date.now()}`, usage: 0 }, ...prev]);
    showToast(`Coupon ${coupon.code} added`);
    return { ok: true };
  };

  const toggleCoupon = async (id) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    const target = coupons.find((c) => (c.id || c._id) === id);
    if (!target) return { ok: false };
    const nextActive = !(target.isActive ?? target.active);

    if (isApiMode) {
      setLoading(true);
      try {
        const res = await adminCouponsApi.update(id, { isActive: nextActive });
        setCoupons((prev) =>
          prev.map((c) => ((c.id || c._id) === id ? res?.data || { ...c, isActive: nextActive, active: nextActive } : c))
        );
        return { ok: true };
      } catch (err) {
        return handleApiFailure(err, 'Failed to update coupon');
      } finally {
        setLoading(false);
      }
    }

    setCoupons((prev) => prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
    return { ok: true };
  };

  const deleteCoupon = async (id) => {
    const blocked = requireAdminAuth();
    if (blocked) return blocked;
    if (isApiMode) {
      setLoading(true);
      try {
        await adminCouponsApi.remove(id);
        setCoupons((prev) => prev.filter((c) => (c.id || c._id) !== id));
        showToast('Coupon deleted', 'info');
        return { ok: true };
      } catch (err) {
        return handleApiFailure(err, 'Failed to delete coupon');
      } finally {
        setLoading(false);
      }
    }

    setCoupons((prev) => prev.filter((c) => c.id !== id));
    showToast('Coupon deleted', 'info');
    return { ok: true };
  };

  // ================= FRONTEND-ONLY (no backend API in docs) =================
  const addAdminUser = (user) => {
    const newUser = {
      ...user,
      id: `adm-${Date.now()}`,
      status: user.status || 'Active',
      createdAt: new Date().toISOString().slice(0, 10),
      lastLogin: null,
    };
    setAdminUsers((prev) => [newUser, ...prev]);
    showToast(`Added admin user "${newUser.name}"`);
  };

  const updateAdminUser = (id, updates) => {
    setAdminUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...updates } : u)));
    showToast('Admin user updated');
  };

  const toggleAdminUserStatus = (id) => {
    setAdminUsers((prev) =>
      prev.map((u) =>
        u.id === id ? { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' } : u
      )
    );
    showToast('Admin user status toggled', 'info');
  };

  const addBanner = (banner) => {
    setBanners((prev) => [{ ...banner, id: `bn-${Date.now()}` }, ...prev]);
    showToast('Banner added');
  };

  const toggleBanner = (id) => {
    setBanners((prev) => prev.map((b) => (b.id === id ? { ...b, active: !b.active } : b)));
  };

  const deleteBanner = (id) => {
    setBanners((prev) => prev.filter((b) => b.id !== id));
    showToast('Banner deleted', 'info');
  };

  return (
    <AdminContext.Provider
      value={{
        isApiMode,
        catalogSource: isApiMode ? 'live' : 'mock',
        loading,
        apiError,
        clearApiError,
        dashboardStats,
        syncAdminData,
        isAuthenticated,
        currentAdmin,
        loginMock,
        logoutMock,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        uploadProductImages,
        deleteProductImage,
        adjustStock,
        stockHistory,
        categories,
        getCategoryFields,
        addCategory,
        updateCategory,
        deleteCategory,
        orders,
        updateOrderStatus,
        customers,
        adminUsers,
        addAdminUser,
        updateAdminUser,
        toggleAdminUserStatus,
        loginActivity,
        coupons,
        addCoupon,
        toggleCoupon,
        deleteCoupon,
        banners,
        addBanner,
        toggleBanner,
        deleteBanner,
        toast,
        showToast,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
