// Centralized API configuration for Fitwise Frontend
// In development, BACKEND_URL defaults to '' so all requests use relative /api paths
// and are seamlessly proxied by Vite to http://localhost:5000.
export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || '';
