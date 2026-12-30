import adminApiClient, { adminDelete, adminGet } from '@/lib/admin-api-client';
import { refreshSession, signOut } from '@/lib/admin-session';
import { useAuthStore } from '@/stores/auth.store';
import { httpError } from '@/test/http';
import axios, { type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const renewed = { data: { csrf_token: 'new', expires_in: 60 } };

beforeEach(() => {
  useAuthStore.getState().setAuth('old', 60);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('refreshSession', () => {
  it('shares one request between concurrent callers', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue(renewed);
    await Promise.all([refreshSession(), refreshSession()]);
    expect(post).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().csrfToken).toBe('new');

    await refreshSession();
    expect(post).toHaveBeenCalledTimes(2);
  });
});

describe('signOut', () => {
  it('clears the store once the server confirms', async () => {
    vi.spyOn(axios, 'post').mockResolvedValue({});
    await signOut();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('keeps the session when the server fails', async () => {
    vi.spyOn(axios, 'post').mockRejectedValue(httpError(500));
    await expect(signOut()).rejects.toThrow();
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });
});

describe('adminApiClient on 401', () => {
  /** Rejects the old CSRF token like an expired session and accepts the new one. */
  function expireOldSession() {
    const seen: string[] = [];
    let attempts = 0;
    adminApiClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      seen.push(String(config.headers['X-CSRF-Token']));
      attempts += 1;
      if (useAuthStore.getState().csrfToken === 'old') throw httpErrorFor(config);
      return { data: 'ok', status: 200, statusText: '', headers: {}, config };
    };
    return { seen, attempts: () => attempts };
  }

  function httpErrorFor(config: InternalAxiosRequestConfig) {
    const error = httpError(401);
    error.config = config;
    return error;
  }

  it('refreshes once for parallel requests, then retries them', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue(renewed);
    const server = expireOldSession();
    await expect(Promise.all([adminGet('/a'), adminGet('/b')])).resolves.toEqual(['ok', 'ok']);
    expect(post).toHaveBeenCalledTimes(1);
    expect(server.attempts()).toBe(4);
  });

  it('retries a write with the renewed CSRF token', async () => {
    vi.spyOn(axios, 'post').mockResolvedValue(renewed);
    const server = expireOldSession();
    await adminDelete('/a');
    expect(server.seen).toEqual(['old', 'new']);
  });

  it('ends the session only when the refresh itself is rejected', async () => {
    expireOldSession();
    const post = vi.spyOn(axios, 'post').mockRejectedValue(httpError(500));
    await expect(adminGet('/a')).rejects.toThrow();
    expect(useAuthStore.getState().isAuthenticated).toBe(true);

    post.mockRejectedValue(httpError(401));
    await expect(adminGet('/a')).rejects.toThrow();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
