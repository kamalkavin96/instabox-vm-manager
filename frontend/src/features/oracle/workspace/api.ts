import { authFetch } from '@/features/auth/api/authTransport';
import { API_BASE_URL } from '@/config/apiConfig';

const segment = encodeURIComponent;
export const vmPath = (tenancy: string, vm: string) => `/oracle/workspace/${segment(tenancy)}/${segment(vm)}`;
export const networkPath = (tenancy: string) => `/oracle/network/${segment(tenancy)}`;
export const volumePath = (tenancy: string, volume: string) => `/oracle/volume-files/${segment(tenancy)}/${segment(volume)}`;
export const url = (path: string) => API_BASE_URL + path;
export function withQuery(path: string, params: Record<string,string>) {
  return path + '?' + new URLSearchParams(params).toString();
}
export class WorkspaceHttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'WorkspaceHttpError';
  }
}
export async function requestResponse(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('X-Oracle-Workspace', 'oracle-workspace');
  if (typeof init.body === 'string') headers.set('Content-Type','application/json');
  // Support standard Spring Security XSRF cookie integration when configured.
  const token = document.cookie.split('; ').find(x => x.startsWith('XSRF-TOKEN='));
  if (token) headers.set('X-XSRF-TOKEN', decodeURIComponent(token.slice(11)));
  const response = await authFetch(url(path), { ...init, headers, credentials:'same-origin', cache:'no-store' });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as {message?:string;detail?:string} | null;
    throw new WorkspaceHttpError(response.status, body?.message || body?.detail || `Request failed (${response.status})`);
  }
  return response;
}
export async function request<T>(path:string,init:RequestInit={}):Promise<T>{
  const response=await requestResponse(path,init);
  if (response.status === 204 || !response.headers.get('content-type')?.includes('json')) return undefined as T;
  return response.json() as Promise<T>;
}
export const errorText = (e:unknown) => e instanceof Error ? e.message : 'Request failed';
