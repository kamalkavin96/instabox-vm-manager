import { baseApi } from '@/store/api/baseApi';
import type { ManagerView, PolicyRequest, JobConfigRequest } from '../types/manager.types';

const url = 'instabox/manager';

export const managerApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getInstaboxManager: builder.query<ManagerView, void>({
      query: () => url,
    }),
    updateInstaboxPolicy: builder.mutation<void, PolicyRequest>({
      query: body => ({ url: url + '/policy', method: 'PUT', body }),
    }),
    updateInstaboxJob: builder.mutation<void, JobConfigRequest>({
      query: ({ jobKey, ...body }) => ({ url: url + '/jobs/' + encodeURIComponent(jobKey) + '/configuration', method: 'PUT', body }),
    }),
    updateInstaboxTargets: builder.mutation<void, { machineIds: string[]; enabled: boolean }>({
      query: body => ({ url: url + '/machines', method: 'PUT', body }),
    }),
    resetInstaboxReview: builder.mutation<void, string>({
      query: id => ({ url: url + '/machines/' + encodeURIComponent(id) + '/reset-review', method: 'POST' }),
    }),
  }),
});

export const { useGetInstaboxManagerQuery, useUpdateInstaboxPolicyMutation, useUpdateInstaboxJobMutation,
  useUpdateInstaboxTargetsMutation, useResetInstaboxReviewMutation } = managerApi;
