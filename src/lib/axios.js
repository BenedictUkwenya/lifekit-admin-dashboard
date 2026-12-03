import axios from 'axios';

// VITE_API_URL wins; otherwise local backend in dev, live backend in builds.
// (A hard-coded localhost here once shipped to production.)
const BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000' : 'https://lifekitbackend.vercel.app');
const api = axios.create({
  baseURL: BASE_URL,
});

// 1. REQUEST: Attach Token + language
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['Accept-Language'] = localStorage.getItem('lifekit_admin_lang') ?? 'en';
  return config;
}, (error) => Promise.reject(error));

// 2. RESPONSE: Handle Auth Errors (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token expired or invalid - Force Logout
      localStorage.clear();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;