import type { AxiosInstance } from 'axios';
import { API_BASE_URL } from '@/config/apiConfig';

const apiUrl = new URL(API_BASE_URL, window.location.origin);
const backendOrigin = apiUrl.origin;
const sessionEvent = 'im:session-check';

export function backendUrl(path: string): string {
  return new URL(path, backendOrigin).toString();
}

export function isBackendApi(input: RequestInfo | URL): boolean {
  const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
  return url.origin === backendOrigin && (url.pathname === '/api' || url.pathname.startsWith('/api/'));
}

export function csrfHeaders(method = 'GET'): Record<string, string> {
  if (['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method.toUpperCase())) return {};
  const cookie = document.cookie.split(';').map((value) => value.trim()).find((value) => value.startsWith('XSRF-TOKEN='));
  return cookie ? { 'X-XSRF-TOKEN': decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) } : {};
}

export function notifyUnauthorized(status: number): void {
  // Provider APIs also occasionally return 401. Re-check the app session
  // rather than logging out a valid user because a provider token expired.
  if (status === 401) window.dispatchEvent(new Event(sessionEvent));
}

export function onUnauthorized(callback: () => void): () => void {
  window.addEventListener(sessionEvent, callback);
  return () => window.removeEventListener(sessionEvent, callback);
}

/** Browser session transport. Never attach credentials or CSRF tokens to external URLs. */
export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (!isBackendApi(input)) return fetch(input, init);
  const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  Object.entries(csrfHeaders(method)).forEach(([key, value]) => headers.set(key, value));
  const response = await fetch(input, { ...init, headers, credentials: 'include', redirect: 'error' });
  // The session probe handles its own 401; avoid recursive checks.
  const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
  if (url.pathname !== '/api/v1/auth/session') notifyUnauthorized(response.status);
  return response;
}

export function configureAuthenticatedAxios<T extends AxiosInstance>(client: T): T {
  client.interceptors.request.use((config) => {
    // Axios joins leading-slash relative paths to baseURL, unlike new URL().
    const raw = config.url ?? '';
    const target = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(raw)
      ? raw
      : `${(config.baseURL ?? '').replace(/\/+$/, '')}/${raw.replace(/^\/+/, '')}`;
    if (isBackendApi(target)) {
      config.withCredentials = true;
      Object.entries(csrfHeaders(config.method)).forEach(([key, value]) => config.headers.set(key, value));
    }
    return config;
  });
  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status !== undefined) notifyUnauthorized(status);
      return Promise.reject(error);
    },
  );
  return client;
}
