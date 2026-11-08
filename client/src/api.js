import axios from 'axios';
export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const FILE_BASE = API_BASE.replace(/\/api\/?$/, '');
export const api = axios.create({ baseURL: API_BASE });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('bm_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export const imageUrl = value => value ? (value.startsWith('http') ? value : `${FILE_BASE}${value}`) : '';
export const money = value => new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', maximumFractionDigits: 0 }).format(Number(value || 0));
