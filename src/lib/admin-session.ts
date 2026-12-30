/**
 * Admin session lifecycle: refresh and sign out.
 *
 * Uses bare axios instead of adminApiClient, whose 401 interceptor depends on
 * this module.
 */

import { env } from '@/config/env';
import { useAuthStore } from '@/stores/auth.store';
import type { RefreshResponse } from '@/types/admin';
import axios from 'axios';

let pendingRefresh: Promise<void> | null = null;

/** Renew the access token. Concurrent callers share one request. */
export function refreshSession(): Promise<void> {
  pendingRefresh ??= requestRefresh().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
}

async function requestRefresh(): Promise<void> {
  const { data } = await axios.post<RefreshResponse>(
    `${env.API_BASE_URL}/account/refresh`,
    {},
    { withCredentials: true },
  );
  useAuthStore.getState().updateAccessToken(data.csrf_token, data.expires_in);
}

/**
 * Sign out on the user's request. Only the server can expire the HttpOnly
 * cookies, so this rejects and keeps the session when the server cannot be
 * reached, rather than claiming a sign-out that did not happen.
 */
export async function signOut(): Promise<void> {
  await axios.post(`${env.API_BASE_URL}/account/logout`, {}, { withCredentials: true });
  useAuthStore.getState().logout();
}

/** Drop a session the server already rejected. Clearing its cookies is best effort. */
export function endRejectedSession(): void {
  useAuthStore.getState().logout();
  axios
    .post(`${env.API_BASE_URL}/account/logout`, {}, { withCredentials: true })
    .catch(() => undefined);
}
