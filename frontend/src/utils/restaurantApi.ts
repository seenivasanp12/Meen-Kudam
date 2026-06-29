import axios from 'axios';
import { useRestaurantStore } from '../store/restaurantStore';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5000';

export const rApi = axios.create({
  baseURL: BASE_URL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

rApi.interceptors.request.use(config => {
  const token = useRestaurantStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

rApi.interceptors.response.use(
  response => response,
  error => {
    if (
      error.response?.status === 401 &&
      !window.location.pathname.includes('/restaurant/login')
    ) {
      useRestaurantStore.getState().clearAuth();
      window.location.href = '/restaurant/login';
    }
    return Promise.reject(error);
  }
);
