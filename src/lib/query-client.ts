import { QueryClient } from '@tanstack/react-query';

/** Failures are shown with a retry button instead of being retried silently. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });
}
