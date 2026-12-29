import { adminTokens, apiClient } from './apiClient';

/**
 * BHOOMIMART Admin Panel API Service
 * Exact routes & methods from FRONTEND_API_DOCUMENTATION.md and postman_collection.json.
 * Base URL: http://localhost:5000/api/v1
 * Zero invented endpoints.
 */

export const normalizeAdminCategory = (cat) => {
  if (!cat) return null;
  const rawImage = cat.image;
  const imageUrl =
    typeof rawImage === 'string'
      ? rawImage
      : rawImage?.url || rawImage?.secure_url || '';
  return {
    id: cat._id || cat.id,
    slug: cat.slug || String(cat.name || '').toLowerCase().replace(/\s+/g, '-'),
    name: cat.name || '',
    image: imageUrl,
    customFields: Array.isArray(cat.customFields) ? cat.customFields : [],
    status: cat.isActive === false ? 'Inactive' : 'Active',
    isActive: cat.isActive !== false,
    subcategories: Array.isArray(cat.subcategories) ? cat.subcategories : [],
  };
};

export const buildCategoryPayload = ({ name, customFields = [], isActive = true, imageFile = null }) => {
  const safeFields = Array.isArray(customFields) ? customFields : [];
  if (imageFile) {
    const fd = new FormData();
    if (name !== undefined) fd.append('name', String(name).trim());
    fd.append('isActive', String(Boolean(isActive)));
    fd.append('customFields', JSON.stringify(safeFields));
    fd.append('image', imageFile);
    return fd;
  }
  return {
    name: String(name || '').trim(),
    isActive: Boolean(isActive),
    customFields: safeFields,
  };
};

export const buildProductMultipart = (product, imageFiles = []) => {
  const base = toBackendProductPayload(product);
  const fd = new FormData();
  fd.append('name', base.name);
  fd.append('description', base.description);
  fd.append('category', String(base.category || ''));
  fd.append('price', String(base.price));
  if (base.salePrice !== undefined) fd.append('salePrice', String(base.salePrice));
  fd.append('SKU', base.SKU);
  fd.append('stock', String(base.stock));
  fd.append('status', base.status);
  fd.append('isFeatured', String(Boolean(base.isFeatured)));
  fd.append('isTrending', String(Boolean(base.isTrending)));
  fd.append('isBestSeller', String(Boolean(base.isBestSeller)));
  fd.append('isSpecialDeal', String(Boolean(base.isSpecialDeal)));
  fd.append('isRecommended', String(Boolean(base.isRecommended)));
  fd.append('attributes', JSON.stringify(base.attributes || {}));
  Array.from(imageFiles || []).forEach((file) => {
    fd.append('images', file);
  });
  return fd;
};

export const normalizeAdminCoupon = (cp) => {
  if (!cp) return null;
  const active = cp.isActive ?? cp.active ?? true;
  const discountType = cp.discountType || 'percentage';
  const discountValue = Number(cp.discountValue ?? cp.value ?? 0);
  return {
    id: cp._id || cp.id,
    code: cp.code || '',
    discount:
      cp.discount ||
      (discountType === 'percentage' ? `${discountValue}% off` : `₹${discountValue} off`),
    discountType,
    discountValue,
    minOrder: Number(cp.minOrderAmount ?? cp.minOrder ?? 0),
    maxDiscount: cp.maxDiscount ?? null,
    usageLimit: cp.usageLimit ?? null,
    usage: Number(cp.usedCount ?? cp.usage ?? 0),
    expiry: cp.expiresAt ? String(cp.expiresAt).slice(0, 10) : cp.expiry || '',
    expiresAt: cp.expiresAt || cp.expiry || '',
    active: Boolean(active),
    isActive: Boolean(active),
  };
};

export const normalizeAdminOrder = (o) => {
  if (!o) return null;
  const rawStatus = String(o.orderStatus || o.status || 'pending').toLowerCase();
  const displayStatus = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
  const rawPay = String(o.paymentStatus || 'pending').toLowerCase();
  const displayPay = rawPay.charAt(0).toUpperCase() + rawPay.slice(1);
  return {
    ...o,
    id: o.id || o._id,
    date: o.date || (o.createdAt ? String(o.createdAt).slice(0, 10) : ''),
    customerName: o.customerName || o.user?.name || o.shippingAddress?.fullName || 'Customer',
    customerEmail: o.customerEmail || o.user?.email || '',
    orderStatus: displayStatus,
    status: rawStatus,
    paymentStatus: displayPay,
    total: Number(o.total ?? o.totalAmount ?? 0),
    items: Array.isArray(o.items) ? o.items : [],
  };
};

export const normalizeAdminProduct = (p) => {
  if (!p) return null;
  const basePrice = Number(p.price ?? 0);
  const salePrice = p.salePrice !== undefined && p.salePrice !== null ? Number(p.salePrice) : null;
  const sellingPrice = salePrice !== null && salePrice > 0 && salePrice < basePrice ? salePrice : basePrice;
  const attrs = p.attributes && typeof p.attributes === 'object' ? p.attributes : {};
  const stock = Number(p.stock ?? 0);

  return {
    id: p._id || p.id,
    sku: p.SKU || p.sku || '',
    name: p.name || '',
    brand: attrs.Brand || attrs.brand || p.brand || '',
    category:
      typeof p.category === 'object' && p.category !== null
        ? p.category.slug || String(p.category.name || '').toLowerCase()
        : String(p.category || '').toLowerCase(),
    categoryId: typeof p.category === 'object' && p.category !== null ? p.category._id || p.category.id : p.category,
    subcategory: attrs.Subcategory || p.subcategory || '',
    description: p.description || '',
    mrp: basePrice,
    price: sellingPrice,
    salePrice,
    stock,
    status: stock <= 0 ? 'Out of Stock' : p.status === 'inactive' ? 'Inactive' : 'Active',
    isFeatured: Boolean(p.isFeatured),
    isTrending: Boolean(p.isTrending),
    isBestSeller: Boolean(p.isBestSeller),
    isSpecialDeal: Boolean(p.isSpecialDeal),
    isRecommended: Boolean(p.isRecommended),
    sold: Number(p.salesCount ?? p.sold ?? 0),
    slug: p.slug || '',
    images: Array.isArray(p.images)
      ? p.images
          .map((img) => (typeof img === 'string' ? img : img?.url || img?.secure_url || ''))
          .filter(Boolean)
      : [],
    rawImages: Array.isArray(p.images) ? p.images : [],
    specs: attrs,
  };
};

export const toBackendProductPayload = (product) => {
  // Never send inline base64 data: URLs in JSON product create/update payloads.
  // File uploads must go through POST /api/v1/products/:id/images (multipart/form-data).
  const safeImages = Array.isArray(product.images)
    ? product.images.filter((img) => {
        if (typeof img === 'string') return !img.startsWith('data:');
        return Boolean(img?.url || img?.secure_url || img?.publicId);
      })
    : [];

  const rawAttrs = {
    ...(product.specs || {}),
    ...(product.brand ? { Brand: product.brand } : {}),
    ...(product.subcategory ? { Subcategory: product.subcategory } : {}),
  };
  const cleanAttrs = {};
  for (const [k, v] of Object.entries(rawAttrs)) {
    const val = typeof v === 'string' ? v.trim() : v;
    if (val !== undefined && val !== null && val !== '') {
      cleanAttrs[k] = val;
    }
  }

  return {
    name: product.name,
    description: product.description || '',
    category: product.categoryId || product.category,
    price: Number(product.mrp ?? product.price ?? 0),
    salePrice:
      product.price !== undefined && Number(product.price) < Number(product.mrp ?? product.price)
        ? Number(product.price)
        : undefined,
    images: safeImages,
    SKU: product.sku || product.SKU || '',
    stock: Number(product.stock ?? 0),
    status: String(product.status || 'active').toLowerCase() === 'inactive' ? 'inactive' : 'active',
    isFeatured: Boolean(product.isFeatured),
    isTrending: Boolean(product.isTrending),
    isBestSeller: Boolean(product.isBestSeller),
    isSpecialDeal: Boolean(product.isSpecialDeal),
    isRecommended: Boolean(product.isRecommended),
    attributes: cleanAttrs,
  };
};

// 1. Health Check (1)
export const healthApi = {
  check: () => apiClient.request('/health'),
};

// 3. Admin Authentication (4)
export const adminAuthApi = {
  login: async ({ email, password }) => {
    const res = await apiClient.request('/admin/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    if (res?.accessToken) adminTokens.set(res);
    return res;
  },
  logout: async () => {
    try {
      return await apiClient.request('/admin/auth/logout', { method: 'POST' });
    } finally {
      adminTokens.clear();
    }
  },
  refreshToken: async (refreshToken) => {
    const res = await apiClient.request('/admin/auth/refresh-token', {
      method: 'POST',
      body: refreshToken ? { refreshToken } : {},
    });
    if (res?.accessToken) adminTokens.set(res);
    return res;
  },
  getProfile: () => apiClient.request('/admin/auth/profile', { auth: true }),
};

// 4. Categories (6) — supports GET /:id/fields and JSON or multipart/form-data create/update
export const adminCategoriesApi = {
  list: (query) => apiClient.request('/categories', { query }),
  getById: (idOrSlug) => apiClient.request(`/categories/${encodeURIComponent(idOrSlug)}`),
  getFields: (idOrSlug) => apiClient.request(`/categories/${encodeURIComponent(idOrSlug)}/fields`),
  create: (payload) =>
    apiClient.request('/categories', {
      method: 'POST',
      auth: true,
      body: payload instanceof FormData ? payload : {
        name: payload.name,
        description: payload.description || '',
        ...(Array.isArray(payload.customFields) ? { customFields: payload.customFields } : {}),
      },
    }),
  update: (id, payload) =>
    apiClient.request(`/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      auth: true,
      body: payload,
    }),
  remove: (id) =>
    apiClient.request(`/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),
};

// 5. Products & Images (7)
export const adminProductsApi = {
  list: (query) => apiClient.request('/products', { query }),
  getById: (id) => apiClient.request(`/products/${encodeURIComponent(id)}`),
  create: (payload) =>
    apiClient.request('/products', {
      method: 'POST',
      auth: true,
      body: payload,
    }),
  update: (id, payload) =>
    apiClient.request(`/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      auth: true,
      body: payload,
    }),
  remove: (id) =>
    apiClient.request(`/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),
  // NOTE: Still documented in FRONTEND_API_DOCUMENTATION 1 (1).md (section 5),
  // but removed from postman_collection 2.json. Confirm with backend owner before relying on standalone upload.
  uploadImages: (id, files) => {
    const formData = new FormData();
    Array.from(files || []).forEach((file) => formData.append('images', file));
    return apiClient.request(`/products/${encodeURIComponent(id)}/images`, {
      method: 'POST',
      auth: true,
      body: formData,
    });
  },
  deleteImage: (id, publicId) =>
    apiClient.request(
      `/products/${encodeURIComponent(id)}/images/${encodeURIComponent(publicId)}`,
      { method: 'DELETE', auth: true }
    ),
};

// 9. Coupons — Admin (4)
export const adminCouponsApi = {
  list: () => apiClient.request('/coupons', { auth: true }),
  create: ({ code, discountType, discountValue, minOrderAmount, maxDiscount, usageLimit, expiresAt }) =>
    apiClient.request('/coupons', {
      method: 'POST',
      auth: true,
      body: { code, discountType, discountValue, minOrderAmount, maxDiscount, usageLimit, expiresAt },
    }),
  update: (id, payload) =>
    apiClient.request(`/coupons/${encodeURIComponent(id)}`, {
      method: 'PUT',
      auth: true,
      body: payload,
    }),
  remove: (id) =>
    apiClient.request(`/coupons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),
};

// 10. Orders — Admin (3)
export const adminOrdersApi = {
  listAll: (query) => apiClient.request('/orders/admin/all', { auth: true, query }),
  getById: (id) => apiClient.request(`/orders/${encodeURIComponent(id)}`, { auth: true }),
  updateStatus: (id, status) =>
    apiClient.request(`/orders/admin/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      auth: true,
      body: { status },
    }),
};

// 13. Admin Dashboard & Inventory (2)
export const adminDashboardApi = {
  getStats: (lowStockThreshold = 10) =>
    apiClient.request('/admin/dashboard', {
      auth: true,
      query: { lowStockThreshold },
    }),
  updateInventory: (productId, payload) =>
    apiClient.request(`/admin/inventory/${encodeURIComponent(productId)}`, {
      method: 'PUT',
      auth: true,
      body: payload,
    }),
};
