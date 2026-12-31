import axios from 'axios';

/** The server refused the credentials, as opposed to being unreachable or failing. */
export function isUnauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

/** The backend's explanation of a rejected input (400), or `fallback` for any other failure. */
export function validationMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError<{ error?: string }>(error) || error.response?.status !== 400) {
    return fallback;
  }
  return error.response.data?.error ?? fallback;
}
