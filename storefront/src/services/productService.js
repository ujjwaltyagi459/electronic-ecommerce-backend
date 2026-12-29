import { env } from '../config/env';
import { categoriesApi, normalizeCategory, normalizeProduct, productsApi } from './api';
import { CATEGORIES, HERO_BANNERS, PRODUCTS } from './mockData';

/**
 * Product & Catalog Service
 * Uses documented backend endpoints when VITE_USE_MOCK_DATA=false (no mock fallback on API failure).
 * Keeps local 24-product catalogue while backend (localhost:5000) is offline.
 */
export const productService = {
  getCategories() {
    if (!env.useMockData) {
      return categoriesApi
        .list({ isActive: true })
        .then((res) => (Array.isArray(res?.data) ? res.data.map(normalizeCategory) : []));
    }
    return CATEGORIES;
  },

  getBanners() {
    // Note: No /banners endpoint exists in FRONTEND_API_DOCUMENTATION.md (58 endpoints).
    return HERO_BANNERS;
  },

  getProducts(query) {
    if (!env.useMockData) {
      return productsApi
        .list(query)
        .then((res) => (Array.isArray(res?.data) ? res.data.map(normalizeProduct) : []));
    }
    return PRODUCTS.filter((p) => p.status === 'active');
  },

  getProductById(id) {
    if (!env.useMockData) {
      return productsApi
        .getById(id)
        .then((res) => (res?.data ? normalizeProduct(res.data) : null));
    }
    return PRODUCTS.find((p) => p.id === id) || null;
  },

  getRelatedProducts(product, limit = 4) {
    return PRODUCTS.filter(
      (p) => p.category === product.category && p.id !== product.id
    ).slice(0, limit);
  },
};
