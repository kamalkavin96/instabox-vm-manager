import { authFetch } from '@/features/auth/api/authTransport';
import { API_BASE_URL } from '@/config/apiConfig';
import type {
  AwsAccount,
  AwsAccountRequest,
  AwsIdentity,
} from '../types/awsAccount.types';

const BASE = `${API_BASE_URL}/aws/accounts`;

async function credentialRequest<T>(
  path: string,

  method: 'POST' | 'PUT',

  request: AwsAccountRequest
): Promise<T> {
  const response = await authFetch(`${BASE}${path}`, {
    method,

    credentials: 'include',

    cache: 'no-store',

    headers: {
      'Content-Type': 'application/json',
    },

    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(
      error?.message ||
        error?.detail ||
        `AWS request failed (${response.status})`
    );
  }

  return response.json();
}

export const awsCredentialApi = {
  register: (request: AwsAccountRequest) =>
    credentialRequest<AwsAccount>('', 'POST', request),

  verify: (request: AwsAccountRequest) =>
    credentialRequest<AwsIdentity>('/verify', 'POST', request),

  update: (id: number, request: AwsAccountRequest) =>
    credentialRequest<AwsAccount>(`/${id}`, 'PUT', request),
};
