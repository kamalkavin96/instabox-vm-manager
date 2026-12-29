import { authApi } from '@/features/auth/api/authApi';
import { authFetch, backendUrl } from '@/features/auth/api/authTransport';

export const securityAuditApi = {
  list: authApi.listAudit,
  async clear(): Promise<{ deleted: number }> {
    const response = await authFetch(backendUrl('/api/v1/auth/audit/clear'), {
      method: 'POST',
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error(
        response.status === 401 ? 'Your session has expired.' :
        response.status === 403 ? 'Access denied. Refresh the page and try again.' :
        response.status === 429 ? 'Rate limit reached. Try again later.' :
        'Unable to clear security audit history.',
      );
    }
    return response.json() as Promise<{ deleted: number }>;
  },
};
