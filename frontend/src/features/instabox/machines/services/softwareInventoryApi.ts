import { baseApi } from '@/store/api/baseApi';
import type { SoftwareInventoryCategory, SoftwareInventoryResponse } from '../types/softwareInventory.types';

export const softwareInventoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMachineSoftwareInventory: builder.query<SoftwareInventoryResponse, {
      machineId: string; category: SoftwareInventoryCategory;
    }>({
      query: ({ machineId, category }) =>
        'instabox/machines/' + encodeURIComponent(machineId) + '/software/' + category,
      // Cache separately for each VM and category; no background polling.
      keepUnusedDataFor: 60,
    }),
  }),
  overrideExisting: false,
});

export const { useGetMachineSoftwareInventoryQuery } = softwareInventoryApi;
