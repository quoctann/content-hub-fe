/**
 * Admin API Client
 *
 * Separate Axios instance for admin API calls.
 * - Sends cookies automatically via `withCredentials: true`
 * - Attaches `X-CSRF-Token` header from auth store on every mutating request
 * - On 401, refreshes the session once, then retries
 */

import { env } from '@/config/env';
import { endRejectedSession, refreshSession } from '@/lib/admin-session';
import { isUnauthorized } from '@/lib/api-error';
import { useAuthStore } from '@/stores/auth.store';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import axios from 'axios';

const adminApiClient: AxiosInstance = axios.create({
  baseURL: env.API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

adminApiClient.interceptors.request.use(
  (config) => {
    const csrfToken = useAuthStore.getState().csrfToken;
    if (csrfToken && config.method && config.method !== 'get' && config.method !== 'head') {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

adminApiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    const originalRequest = error.config;

    if (isUnauthorized(error) && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        await refreshSession();
      } catch (refreshError) {
        // PrivateRoute redirects to the login page once the store is cleared.
        if (isUnauthorized(refreshError)) endRejectedSession();
        return Promise.reject(refreshError);
      }
      // The request interceptor attaches the renewed CSRF token.
      return adminApiClient(originalRequest);
    }

    if (error.response) {
      if (env.IS_DEV) {
        console.error(
          `[Admin API Error] ${error.response.status}: ${error.response.statusText}`,
          error.response.data,
        );
      } else {
        console.error(`[Admin API Error] ${error.response.status}: ${error.response.statusText}`);
      }
    } else {
      console.error('[Admin API Error]', error.message);
    }
    return Promise.reject(error);
  },
);

export async function adminGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await adminApiClient.get<T>(url, config);
  return res.data;
}

export async function adminPost<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await adminApiClient.post<T>(url, data, config);
  return res.data;
}

export async function adminUpload<T>(url: string, data: FormData): Promise<T> {
  const res = await adminApiClient.post<T>(url, data, {
    timeout: 180000,
    headers: { 'Content-Type': undefined },
  });
  return res.data;
}

export async function adminPut<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await adminApiClient.put<T>(url, data, config);
  return res.data;
}

export async function adminPatch<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await adminApiClient.patch<T>(url, data, config);
  return res.data;
}

export async function adminDelete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await adminApiClient.delete<T>(url, config);
  return res.data;
}

export default adminApiClient;
