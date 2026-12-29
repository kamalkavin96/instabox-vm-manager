import { baseApi } from '@/store/api/baseApi';
import type { SoftwareInventoryCategory, SoftwareInventoryResponse, SoftwareActionRequest, SoftwareActionResult } from '../types/softwareInventory.types';

export const softwareInventoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMachineSoftwareInventory: builder.query<SoftwareInventoryResponse, {
      machineId: string; category: SoftwareInventoryCategory;
    }>({
      query: ({ machineId, category }) =>
        'instabox/machines/' + encodeURIComponent(machineId) + '/software/' + category,
      // Cache separately for each VM and category; no background polling.
      keepUnusedDataFor: 60,
      providesTags: (_r, _e, { machineId }) => [{ type: 'Machine' as const, id: 'software:' + machineId }],
    }),
    executeSoftwareAction: builder.mutation<SoftwareActionResult, {
      machineId: string; category: SoftwareInventoryCategory; request: SoftwareActionRequest;
    }>({
      query: ({ machineId, category, request }) => ({
        url: 'instabox/machines/' + encodeURIComponent(machineId) + '/software/' + category + '/actions',
        method: 'POST', body: request,
      }),
      // Even a failed or timed-out mutation may have changed the remote state.
      invalidatesTags: (_r, _e, { machineId, request }) =>
        request.confirmed && !request.preview ? [{ type: 'Machine' as const, id: 'software:' + machineId }] : [],
    }),
  }),
  overrideExisting: false,
});

export const { useGetMachineSoftwareInventoryQuery, useExecuteSoftwareActionMutation } = softwareInventoryApi;
