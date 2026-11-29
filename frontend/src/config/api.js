// Centralized API configuration for Fitwise Frontend
// Keep requests relative so Vite proxies them locally and Vercel routes them
// to the backend service through the top-level /api rewrite.
export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || '';
