import { authFetch } from '@/features/auth/api/authTransport';
import { API_BASE_URL } from '@/config/apiConfig';
import type {
  AuthKeyCreateRequest,
  AuthKeyCreatedResponse,
} from '../types/authKey.types';

const BASE_URL = `${API_BASE_URL}/tailscale/auth-keys`;

export async function createTailscaleAuthKey(
  accountId: number,
  body: AuthKeyCreateRequest
): Promise<AuthKeyCreatedResponse> {
  const response = await authFetch(`${BASE_URL}/account/${accountId}`, {
    method: 'POST',

    headers: {
      'Content-Type': 'application/json',
    },

    credentials: 'include',

    cache: 'no-store',

    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Unable to generate auth key (HTTP ${response.status})`);
  }

  return response.json();
}
