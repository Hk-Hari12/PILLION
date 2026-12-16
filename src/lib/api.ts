import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, UserDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { validateApiEnvelope } from './apiEnvelope';

export { extractApiData, shouldRetryQuery, validateApiEnvelope } from './apiEnvelope';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'Cache-Control': 'no-cache',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshInFlight: Promise<string | null> | null = null;

export async function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = axios
      .post<ApiResponse<{ token: string; user: UserDTO; unreadNotifications?: number }>>(
        '/api/auth/refresh',
        {},
        { withCredentials: true, timeout: 15000 },
      )
      .then((res) => {
        const envelope = validateApiEnvelope<{
          token: string;
          user: UserDTO;
          unreadNotifications?: number;
        }>(res.data);
        useAuthStore.getState().setSession({
          token: envelope.data.token,
          user: envelope.data.user,
          provider: 'local',
          unreadNotifications: envelope.data.unreadNotifications ?? 0,
        });
        return envelope.data.token;
      })
      .catch(() => {
        useAuthStore.getState().clearSession();
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

api.interceptors.response.use(
  (response) => {
    validateApiEnvelope(response.data);
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const status = error.response?.status;
    const url = config?.url ?? '';
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/logout');

    if (status === 401 && config && !config._retried && !isAuthEndpoint && useAuthStore.getState().token) {
      config._retried = true;
      const nextToken = await refreshAccessToken();
      if (nextToken) {
        config.headers.Authorization = `Bearer ${nextToken}`;
        return api(config);
      }
    }
    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { error?: string; message?: string } | undefined;
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
