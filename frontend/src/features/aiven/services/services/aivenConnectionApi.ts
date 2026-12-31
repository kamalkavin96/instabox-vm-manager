import { API_BASE_URL } from '@/config/apiConfig';
import { authFetch } from '@/features/auth/api/authTransport';
import type { ConnectionDetails } from '../types/aivenConnection.types';
import { connectionPath } from '../utils/connectionDisplay.utils';

async function request<T>(path: string, signal: AbortSignal, body?: { key: string }): Promise<T> {
  const response = await authFetch(API_BASE_URL + '/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal,
  });
  if (!response.ok) {
    // Avoid reading or logging provider response bodies that could contain credentials.
    const messages: Record<number, string> = {
      400: 'This connection field is unavailable. Synchronize the service and try again.',
      401: 'Sign in again to access connection details.',
      403: 'Only the signed-in owner can access connection details.',
      404: 'This service is no longer available.',
      409: 'Another Aiven operation is running. Try again after it completes.',
      429: 'Too many requests. Try again shortly.',
    };
    throw new Error(messages[response.status] ?? 'Unable to access connection details (' + response.status + ').');
  }
  try {
    return await response.json() as T;
  } catch {
    throw new Error('Invalid connection response.');
  }
}

export function readAivenConnection(id: string, signal: AbortSignal): Promise<ConnectionDetails> {
  return request<ConnectionDetails>(connectionPath(id), signal);
}

// Separate, CSRF-protected request for exactly one secret. Never use Redux or localStorage.
export async function revealAivenConnectionField(id: string, key: string, signal: AbortSignal): Promise<string> {
  const result = await request<{ key: string; value: string }>(connectionPath(id) + '/reveal', signal, { key });
  if (result.key !== key || typeof result.value !== 'string' || !result.value) {
    throw new Error('The requested credential is unavailable.');
  }
  return result.value;
}
