import { aivenApi } from '../../api/aivenApi';
import { AIVEN_API_TAGS } from '../../api/aivenApiTags';
import { aivenServiceApi } from './aivenServiceApi';

import type { AivenService, AivenServiceIdentity } from '../types/aivenService.types';
import type {
  AivenServicePowerRequest,
  AivenServicePowerResponse,
  AivenServicePowerStatusArgs,
} from '../types/aivenServiceLifecycle.types';

function servicePath({ projectId, serviceName }: AivenServiceIdentity) {
  return `aiven/projects/${encodeURIComponent(projectId)}/services/${encodeURIComponent(serviceName)}`;
}

export const aivenServiceLifecycleApi = aivenApi.injectEndpoints({
  endpoints: (builder) => ({
    getAivenServicePowerStatus: builder.query<
      AivenServicePowerResponse,
      AivenServicePowerStatusArgs
    >({
      query: ({ userId, ...identity }) => ({
        url: `${servicePath(identity)}/power-status`,
        params: { userId },
        cache: 'no-store',
      }),

      // Polling is controlled by the dialog; do not add retry bursts.
      extraOptions: { maxRetries: 0 },

      // The status endpoint already updates local state. Refresh matching
      // cached rows without refetching every service on every poll.
      async onQueryStarted(identity, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;

          if (
            !data.localStateUpdated ||
            data.projectId !== identity.projectId ||
            data.serviceName !== identity.serviceName
          ) {
            return;
          }

          const updateState = (service: AivenService) => {
            if (
              service.projectId === data.projectId &&
              service.serviceName === data.serviceName &&
              service.organizationId === data.organizationId
            ) {
              service.state = data.state;
            }
          };

          const updateList = (services: AivenService[]) => {
            services.forEach(updateState);
          };

          dispatch(
            aivenServiceApi.util.updateQueryData(
              'getAivenServices',
              undefined,
              updateList
            )
          );
          dispatch(
            aivenServiceApi.util.updateQueryData(
              'getAivenService',
              { projectId: data.projectId, serviceName: data.serviceName },
              updateState
            )
          );
          dispatch(
            aivenServiceApi.util.updateQueryData(
              'getAivenServicesByProject',
              data.projectId,
              updateList
            )
          );
          dispatch(
            aivenServiceApi.util.updateQueryData(
              'getAivenServicesByOrganization',
              data.organizationId,
              updateList
            )
          );
        } catch {
          // The dialog displays the query error. Do not alter the cache.
        }
      },
    }),

    powerOnAivenService: builder.mutation<
      AivenServicePowerResponse,
      AivenServicePowerRequest
    >({
      query: ({ userId, projectId, serviceName }) => ({
        url: `${servicePath({ projectId, serviceName })}/power-on`,
        method: 'POST',
        body: { userId },
      }),
      extraOptions: { maxRetries: 0 },
      invalidatesTags: (result) =>
        result?.localStateUpdated ? [AIVEN_API_TAGS.SERVICE] : [],
    }),

    powerOffAivenService: builder.mutation<
      AivenServicePowerResponse,
      AivenServicePowerRequest
    >({
      query: ({ userId, projectId, serviceName, confirmDataLoss }) => ({
        url: `${servicePath({ projectId, serviceName })}/power-off`,
        method: 'POST',
        body: { userId, confirmDataLoss: confirmDataLoss === true },
      }),
      extraOptions: { maxRetries: 0 },
      invalidatesTags: (result) =>
        result?.localStateUpdated ? [AIVEN_API_TAGS.SERVICE] : [],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAivenServicePowerStatusQuery,
  usePowerOnAivenServiceMutation,
  usePowerOffAivenServiceMutation,
} = aivenServiceLifecycleApi;
