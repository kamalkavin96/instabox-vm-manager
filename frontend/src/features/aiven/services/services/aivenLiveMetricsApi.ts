import { API_BASE_URL } from '@/config/apiConfig';
import { authFetch } from '@/features/auth/api/authTransport';
import type { LiveMetricsResponse, MetricPeriod } from '../types/aivenLiveMetrics.types';

export async function fetchLiveMetrics(id: string, period: MetricPeriod, signal: AbortSignal): Promise<LiveMetricsResponse> {
  const response = await authFetch(API_BASE_URL + '/aiven/services/' + encodeURIComponent(id) + '/metrics?period=' + period, {
    method: 'GET', cache: 'no-store', headers: { Accept: 'application/json' }, signal,
  });
  if (!response.ok) {
    const message: Record<number, string> = {
      400: 'This service or metrics period is not supported.',
      401: 'Your application session has expired. Sign in again.',
      403: 'Metrics access is not permitted.',
      404: 'This service no longer exists. Synchronize your service list.',
      409: 'A registered Aiven account is required. Check the account mapping.',
      429: 'Rate limited. Wait before refreshing.',
      502: 'Aiven could not return metrics. Check the account token, permissions and service state.',
      503: 'Metrics are temporarily unavailable or rate limited.',
    };
    throw new Error(message[response.status] ?? 'Metrics request failed (HTTP ' + response.status + ').');
  }
  const data = await response.json() as LiveMetricsResponse;
  if (data.period !== period || !Array.isArray(data.metrics) || !Array.isArray(data.unreadableMetrics)) {
    throw new Error('Unexpected metrics response.');
  }
  return data;
}
