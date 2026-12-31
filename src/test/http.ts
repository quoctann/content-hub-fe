import { AxiosError, type InternalAxiosRequestConfig } from 'axios';

/** An axios error carrying a server response with the given status. */
export function httpError(status: number, data: unknown = {}): AxiosError {
  const config = { headers: {} } as InternalAxiosRequestConfig;
  return new AxiosError('request failed', undefined, config, null, {
    status,
    statusText: '',
    data,
    headers: {},
    config,
  });
}
