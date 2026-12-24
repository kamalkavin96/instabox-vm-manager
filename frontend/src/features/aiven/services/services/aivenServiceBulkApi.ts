import { aivenApi } from '../../api/aivenApi';
import type { AivenServiceIdentity, AivenServiceDeleteResponse } from '../types/aivenService.types';
import type { AivenPowerAction, AivenServicePowerResponse, AivenServicePowerStatusArgs } from '../types/aivenServiceLifecycle.types';

function servicePath({ projectId, serviceName }: AivenServiceIdentity) {
  return `aiven/projects/${encodeURIComponent(projectId)}/services/${encodeURIComponent(serviceName)}`;
}

// These untracked mutations reuse the existing verified backend routes without
// invalidating every list on every request. The batch refreshes once per phase.
export const aivenServiceBulkApi = aivenApi.injectEndpoints({
  endpoints: builder => ({
    bulkAivenPower: builder.mutation<AivenServicePowerResponse, AivenServicePowerStatusArgs & {
      action: AivenPowerAction;
      confirmDataLoss?: boolean;
    }>({
      query: ({ action, userId, confirmDataLoss, ...identity }) => ({
        url: servicePath(identity) + '/' + action,
        method: 'POST',
        body: { userId, ...(action === 'power-off' ? { confirmDataLoss: confirmDataLoss === true } : {}) },
        timeout: 60_000,
        cache: 'no-store',
      }),
      extraOptions: { maxRetries: 0 },
    }),
    bulkAivenStatus: builder.mutation<AivenServicePowerResponse, AivenServicePowerStatusArgs>({
      query: ({ userId, ...identity }) => ({
        url: servicePath(identity) + '/power-status',
        method: 'GET',
        params: { userId },
        timeout: 60_000,
        cache: 'no-store',
      }),
      extraOptions: { maxRetries: 0 },
    }),
    bulkAivenRemoveLocal: builder.mutation<AivenServiceDeleteResponse, AivenServiceIdentity>({
      query: identity => ({
        url: servicePath(identity),
        method: 'DELETE',
        timeout: 60_000,
      }),
      extraOptions: { maxRetries: 0 },
    }),
  }),
  overrideExisting: false,
});
