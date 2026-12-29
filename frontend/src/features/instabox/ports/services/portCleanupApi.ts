import { baseApi } from '@/store/api/baseApi';
import type { PortCleanupRequest, PortCleanupRemoveRequest, PortCleanupResult } from '../types/portCleanup.types';

export const portCleanupApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    scanUnusedPort: builder.mutation<PortCleanupResult, PortCleanupRequest>({
      query: body => ({url: '/machines/ports/cleanup/scan', method: 'POST', body, timeout: 25000}),
    }),
    removeUnusedPort: builder.mutation<PortCleanupResult, PortCleanupRemoveRequest>({
      // Provider checks and the locked DELETE can take longer than a probe.
      // Never automatically retry a timed-out mutation.
      query: body => ({url: '/machines/ports/cleanup/remove', method: 'POST', body, timeout: 240000}),
    }),
  }),
  overrideExisting: false,
});
export const { useScanUnusedPortMutation, useRemoveUnusedPortMutation } = portCleanupApi;
