import { authFetch, backendUrl } from './authTransport';

export interface AuthUser {
  email: string;
  name: string;
  role: 'ADMIN';
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  lastUsedAt: string | null;
  scopes: string[];
}
export interface ScopeOption { id: string; label: string; privileged: boolean; description: string }
export interface AuditEvent {
  id: string; occurredAt: string; actorType: string; actorSubject: string | null;
  keyId: string | null; targetId: string | null; eventType: string; httpMethod: string;
  route: string; peerAddress: string | null; status: number | null; outcome: string; durationMs: number | null;
}
export interface AuditPage { items: AuditEvent[]; page: number; hasMore: boolean }
export interface CreatedApiKey { key: ApiKey; secret: string }

const root = backendUrl('/api/v1/auth');

export async function getSession(signal?: AbortSignal): Promise<AuthUser | null> {
  const response = await authFetch(`${root}/session`, { cache: 'no-store', signal });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Unable to check your session. Please try again.');
  return response.json() as Promise<AuthUser>;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  const response = await authFetch(root + path, { ...init, cache: 'no-store', headers });
  if (!response.ok) throw new Error(
    response.status === 401 ? 'Your session has expired.' :
    response.status === 403 ? 'Access denied. Refresh the page and try again.' :
    response.status === 429 ? 'Rate limit reached. Wait before trying again.' :
    response.status === 503 ? 'Security storage temporarily unavailable. Try again later.' :
    'The request could not be completed. Please try again.',
  );
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const authApi = {
  login: () => { window.location.assign(backendUrl('/oauth2/authorization/google')); },
  logout: () => call<void>('/logout', { method: 'POST' }),
  listKeys: () => call<ApiKey[]>('/api-keys'),
  listScopes: () => call<ScopeOption[]>('/api-key-scopes'),
  listAudit: (page: number, size = 25) => call<AuditPage>(`/audit?page=${page}&size=${size}`),
  createKey: (name: string, expiresInDays: number, scopes: string[]) =>
    call<CreatedApiKey>('/api-keys', { method: 'POST', body: JSON.stringify({ name, expiresInDays, scopes }) }),
  revokeKey: (id: string) => call<void>(`/api-keys/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
