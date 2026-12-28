import { baseApi } from '@/store/api/baseApi';

export interface JobSchedulerHeartbeat {
  healthy: boolean;
  lastHeartbeatAt: string | null;
  checkedAt: string;
}

export const applicationApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getApplicationJobSchedulerHeartbeat: builder.query<JobSchedulerHeartbeat, void>({
      query: () => 'application/heartbeat/job-scheduler',
    }),
  }),
});

export const { useGetApplicationJobSchedulerHeartbeatQuery } = applicationApi;
