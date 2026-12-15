import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const TOKEN_KEY = 'sgps_token';

/** Shared Axios instance. All backend communication goes through here. */
const api = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Expired/invalid session: tell the app to log out (AuthContext listens).
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);

/** Turn any Axios error into a readable message. */
export function getErrorMessage(error, fallback = 'Something went wrong') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ERR_NETWORK') return `Cannot reach the server at ${API_URL}. Is the backend running?`;
  return error?.message || fallback;
}

/** Field-level validation errors from the API, if any. */
export const getFieldErrors = (error) => error?.response?.data?.errors || {};

export default api;
