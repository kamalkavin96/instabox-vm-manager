import { baseApi } from '@/store/api/baseApi';
import type { Machine } from '../types/machine.types';
import type { BulkAction, BulkResponse } from '../utils/bulkLifecycle';

export const machineBulkApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    bulkMachineAction: builder.mutation<BulkResponse, { machineId: string; action: BulkAction }>({
      query: ({ machineId, action }) => ({
        url: `instabox/machines/${encodeURIComponent(machineId)}/bulk-action`,
        method: 'POST',
        body: { action },
        timeout: 150000,
      }),
    }),
    refreshBulkMachineState: builder.mutation<Machine, string>({
      query: machineId => ({
        url: `instabox/machines/${encodeURIComponent(machineId)}/refresh-state`,
        method: 'POST',
        timeout: 55000,
      }),
    }),
  }),
});
