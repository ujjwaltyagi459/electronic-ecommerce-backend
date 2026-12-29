/**
 * Backend API Configuration
 * Source of truth: FRONTEND_API_DOCUMENTATION.md & postman_collection.json
 * Keep VITE_USE_MOCK_DATA=true while backend (localhost:5000) is offline.
 */
const PROD_API_URL = 'https://electronic-ecommerce-backend-45xt.onrender.com/api/v1';

export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'BHOOMIMART Admin',
  apiBaseUrl: (
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.PROD ? PROD_API_URL : 'http://localhost:5000/api/v1')
  ).replace(/\/+$/, ''),
  useMockData: import.meta.env.PROD
    ? (import.meta.env.VITE_USE_MOCK_DATA ?? 'false') !== 'false'
    : (import.meta.env.VITE_USE_MOCK_DATA ?? 'true') !== 'false',
  storefrontUrl: import.meta.env.VITE_STOREFRONT_URL || 'http://localhost:5174',
};
