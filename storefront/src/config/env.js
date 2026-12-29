/**
 * Backend API Configuration
 * Source of truth: FRONTEND_API_DOCUMENTATION.md & postman_collection.json
 * Keep VITE_USE_MOCK_DATA=true while backend (localhost:5000) is offline.
 */
export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'BHOOMIMART',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, ''),
  useMockData: (import.meta.env.VITE_USE_MOCK_DATA ?? 'true') !== 'false',
  assetBaseUrl: import.meta.env.VITE_ASSET_BASE_URL || '/assets',
};
