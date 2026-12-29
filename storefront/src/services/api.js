import { apiClient, customerTokens } from './apiClient';

/**
 * BHOOMIMART Storefront API Service
 * Exact routes & methods from FRONTEND_API_DOCUMENTATION.md and postman_collection.json.
 * Base URL: http://localhost:5000/api/v1
 * Zero invented endpoints.
 */

export const normalizeCategory = (cat) => {
  if (!cat) return null;
  const slug = cat.slug || String(cat.name || '').toLowerCase().trim();
  const fallbackMap = {
    electronics: '/assets/fallbacks/electronics-fallback.svg',
    electrical: '/assets/fallbacks/electrical-fallback.svg',
    furniture: '/assets/fallbacks/furniture-fallback.svg',
  };
  const bannerMap = {
    electronics: '/assets/banners/electronics-banner.jpg',
    electrical: '/assets/banners/electrical-banner.jpg',
    furniture: '/assets/banners/furniture-banner.jpg',
  };
  return {
    id: cat._id || cat.id,
    slug,
    name: cat.name || '',
    description: cat.description || '',
    isActive: cat.isActive !== false,
    image: cat.image || bannerMap[slug] || fallbackMap[slug] || '/assets/fallbacks/electronics-fallback.svg',
    fallbackImage: fallbackMap[slug] || '/assets/fallbacks/electronics-fallback.svg',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    sectionBg: 'from-slate-50 via-white to-slate-50',
    subcategories: Array.isArray(cat.subcategories) ? cat.subcategories : [],
  };
};

export const normalizeProduct = (p) => {
  if (!p) return null;
  const basePrice = Number(p.price ?? 0);
  const salePrice = p.salePrice !== undefined && p.salePrice !== null ? Number(p.salePrice) : null;
  const sellingPrice = salePrice !== null && salePrice > 0 && salePrice < basePrice ? salePrice : basePrice;
  const mrp = basePrice;
  const discount = mrp > 0 && sellingPrice < mrp ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

  const images = Array.isArray(p.images)
    ? p.images
        .map((img) => (typeof img === 'string' ? img : img?.url || img?.secure_url || ''))
        .filter(Boolean)
    : [];

  const categorySlug =
    typeof p.category === 'object' && p.category !== null
      ? p.category.slug || String(p.category.name || '').toLowerCase()
      : String(p.category || '').toLowerCase();

  const attrs = p.attributes && typeof p.attributes === 'object' ? p.attributes : {};
  const stock = Number(p.stock ?? 0);

  return {
    id: p._id || p.id,
    sku: p.SKU || p.sku || '',
    name: p.name || '',
    brand: attrs.Brand || attrs.brand || p.brand || '',
    category: categorySlug,
    categoryId: typeof p.category === 'object' && p.category !== null ? p.category._id || p.category.id : p.category,
    categoryLabel:
      typeof p.category === 'object' && p.category !== null
        ? p.category.name || categorySlug
        : categorySlug,
    subcategory: attrs.Subcategory || p.subcategory || '',
    mrp,
    price: sellingPrice,
    salePrice,
    discount,
    stock,
    availability: stock <= 0 ? 'Out of Stock' : stock <= 5 ? 'Low Stock' : 'In Stock',
    status: p.status || 'active',
    isFeatured: Boolean(p.isFeatured),
    isBestSeller: Boolean(p.isBestSeller),
    isTrending: Boolean(p.isTrending),
    isSpecialDeal: Boolean(p.isSpecialDeal),
    isRecommended: Boolean(p.isRecommended),
    rating: Number(p.rating ?? p.averageRating ?? 0),
    reviewCount: Number(p.reviewCount ?? p.numReviews ?? 0),
    salesCount: Number(p.salesCount ?? p.sold ?? 0),
    slug: p.slug || '',
    image: images[0] || '',
    images,
    description: p.description || '',
    specs: attrs,
  };
};

// 1. Health Check (1)
export const healthApi = {
  check: () => apiClient.request('/health'),
};

// 2. Customer Authentication (7)
export const customerAuthApi = {
  register: async ({ name, email, password }) => {
    const res = await apiClient.request('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
    if (res?.accessToken) customerTokens.set(res);
    return res;
  },
  login: async ({ email, password }) => {
    const res = await apiClient.request('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    if (res?.accessToken) customerTokens.set(res);
    return res;
  },
  logout: async () => {
    try {
      return await apiClient.request('/auth/logout', { method: 'POST' });
    } finally {
      customerTokens.clear();
    }
  },
  refreshToken: async (refreshToken) => {
    const res = await apiClient.request('/auth/refresh-token', {
      method: 'POST',
      body: refreshToken ? { refreshToken } : {},
    });
    if (res?.accessToken) customerTokens.set(res);
    return res;
  },
  getProfile: () => apiClient.request('/auth/profile', { auth: true }),
  updateProfile: ({ name, email }) =>
    apiClient.request('/auth/profile', {
      method: 'PUT',
      auth: true,
      body: { name, email },
    }),
  changePassword: ({ currentPassword, newPassword }) =>
    apiClient.request('/auth/change-password', {
      method: 'PUT',
      auth: true,
      body: { currentPassword, newPassword },
    }),
};

// 4. Categories — Public (3)
export const categoriesApi = {
  list: (query) => apiClient.request('/categories', { query }),
  getById: (idOrSlug) => apiClient.request(`/categories/${encodeURIComponent(idOrSlug)}`),
  getFields: (idOrSlug) => apiClient.request(`/categories/${encodeURIComponent(idOrSlug)}/fields`),
};

// 5. Products — Public (2)
export const productsApi = {
  list: (query) => apiClient.request('/products', { query }),
  getById: (id) => apiClient.request(`/products/${encodeURIComponent(id)}`),
};

// 6. Cart (5)
export const cartApi = {
  get: () => apiClient.request('/cart', { auth: true }),
  add: ({ productId, quantity = 1 }) =>
    apiClient.request('/cart', {
      method: 'POST',
      auth: true,
      body: { productId, quantity },
    }),
  updateQuantity: (productId, quantity) =>
    apiClient.request(`/cart/${encodeURIComponent(productId)}`, {
      method: 'PUT',
      auth: true,
      body: { quantity },
    }),
  remove: (productId) =>
    apiClient.request(`/cart/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
      auth: true,
    }),
  clear: () => apiClient.request('/cart', { method: 'DELETE', auth: true }),
};

// 7. Wishlist (3)
export const wishlistApi = {
  get: () => apiClient.request('/wishlist', { auth: true }),
  add: (productId) =>
    apiClient.request('/wishlist', {
      method: 'POST',
      auth: true,
      body: { productId },
    }),
  remove: (productId) =>
    apiClient.request(`/wishlist/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
      auth: true,
    }),
};

// 8. Addresses (4)
export const addressesApi = {
  list: () => apiClient.request('/addresses', { auth: true }),
  add: ({ fullName, phone, street, city, state, postalCode, country = 'India', isDefault = false }) =>
    apiClient.request('/addresses', {
      method: 'POST',
      auth: true,
      body: { fullName, phone, street, city, state, postalCode, country, isDefault },
    }),
  update: (id, payload) =>
    apiClient.request(`/addresses/${encodeURIComponent(id)}`, {
      method: 'PUT',
      auth: true,
      body: payload,
    }),
  remove: (id) =>
    apiClient.request(`/addresses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),
};

// 9. Coupons — Customer (1)
export const couponsApi = {
  apply: ({ code, orderAmount }) =>
    apiClient.request('/coupons/apply', {
      method: 'POST',
      auth: true,
      body: { code, orderAmount },
    }),
};

// 10. Checkout & Orders — Customer (5)
export const ordersApi = {
  checkoutPreview: ({ addressId }) =>
    apiClient.request('/orders/checkout', {
      method: 'POST',
      auth: true,
      body: { addressId },
    }),
  create: ({ addressId, paymentMethod = 'COD' }) =>
    apiClient.request('/orders', {
      method: 'POST',
      auth: true,
      body: { addressId, paymentMethod },
    }),
  listMine: () => apiClient.request('/orders', { auth: true }),
  getById: (id) => apiClient.request(`/orders/${encodeURIComponent(id)}`, { auth: true }),
  cancel: (id) =>
    apiClient.request(`/orders/${encodeURIComponent(id)}/cancel`, {
      method: 'PUT',
      auth: true,
    }),
};

// 11. Payments (4)
export const paymentsApi = {
  createRazorpayOrder: (orderId) =>
    apiClient.request('/payments/razorpay/order', {
      method: 'POST',
      auth: true,
      body: { orderId },
    }),
  verifyRazorpay: ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) =>
    apiClient.request('/payments/razorpay/verify', {
      method: 'POST',
      auth: true,
      body: { razorpay_order_id, razorpay_payment_id, razorpay_signature },
    }),
  markRazorpayFailed: (razorpay_order_id) =>
    apiClient.request('/payments/razorpay/failed', {
      method: 'POST',
      auth: true,
      body: { razorpay_order_id },
    }),
  confirmCod: (orderId) =>
    apiClient.request('/payments/cod', {
      method: 'POST',
      auth: true,
      body: { orderId },
    }),
};

// 12. Reviews (4)
export const reviewsApi = {
  listByProduct: (productId) =>
    apiClient.request(`/reviews/product/${encodeURIComponent(productId)}`),
  add: (productId, { rating, comment }) =>
    apiClient.request(`/reviews/product/${encodeURIComponent(productId)}`, {
      method: 'POST',
      auth: true,
      body: { rating, comment },
    }),
  update: (id, payload) =>
    apiClient.request(`/reviews/${encodeURIComponent(id)}`, {
      method: 'PUT',
      auth: true,
      body: payload,
    }),
  remove: (id) =>
    apiClient.request(`/reviews/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),
};
