import axios from 'axios';

// In development, CRA will proxy "/api" calls to backend per client/package.json proxy
// In production, set REACT_APP_API_BASE to your server origin (e.g., https://api.example.com)
const baseURL = process.env.REACT_APP_API_BASE || '/api';

const api = axios.create({
  baseURL,
  withCredentials: false,
});

// Attach Authorization header from localStorage token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Basic error normalization
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err?.response?.data?.message || err.message || 'Request failed';
    return Promise.reject(new Error(message));
  }
);

export default api;
