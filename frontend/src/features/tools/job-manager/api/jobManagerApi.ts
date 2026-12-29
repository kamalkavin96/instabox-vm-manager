import { baseApi } from '@/store/api/baseApi';

export interface JobSummary {
  id: string;
  provider: string;
  jobKey: string;
  name: string;
  description: string;
  registered: boolean;
  targetPanel: string | null;
  enabled: boolean;
  status: string;
  nextRunAt: string | null;
  lastStartedAt: string | null;
  lastFinishedAt: string | null;
  heartbeatAt: string | null;
  runCount: number;
  lastProcessedCount: number;
  updatedAt: string | null;
}

export const jobManagerApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getApplicationJobCatalog: builder.query<JobSummary[], void>({
      query: () => 'application/job-manager/jobs',
    }),
  }),
});

export const { useGetApplicationJobCatalogQuery } = jobManagerApi;

export function useJobCatalog() {
  return useGetApplicationJobCatalogQuery(undefined, {
    pollingInterval: 15000,
    skipPollingIfUnfocused: true,
    refetchOnMountOrArgChange: true,
  });
}
