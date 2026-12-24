import { baseApi } from '@/store/api/baseApi';

export type ManagerResource = {
  kind: 'spaces' | 'buckets';
  accountId: string;
  owner: string;
  name: string;
};
export type ManagerInfo = {
  managerAlias: string | null;
  managerDescription: string | null;
};

export const managerInfoApi = baseApi
  .enhanceEndpoints({ addTagTypes: ['HuggingFaceSpace', 'HuggingFaceBucket'] })
  .injectEndpoints({
    endpoints: builder => ({
      updateHuggingFaceManagerInfo: builder.mutation<ManagerInfo, ManagerResource & ManagerInfo>({
        query: ({ kind, accountId, owner, name, managerAlias, managerDescription }) => ({
          url: '/huggingface/manager-info/' + [kind, accountId, owner, name].map(encodeURIComponent).join('/'),
          method: 'PUT',
          body: { managerAlias, managerDescription },
        }),
        invalidatesTags: (_result, error, resource) => {
          if (error) return [];
          const type = resource.kind === 'spaces' ? 'HuggingFaceSpace' as const : 'HuggingFaceBucket' as const;
          const prefix = resource.kind === 'spaces' ? 'SPACE' : 'BUCKET';
          return [
            { type, id: 'LIST' },
            { type, id: 'ACCOUNT:' + resource.accountId },
            { type, id: prefix + ':' + resource.accountId + ':' + resource.owner + '/' + resource.name },
          ];
        },
      }),
    }),
  });

export const { useUpdateHuggingFaceManagerInfoMutation } = managerInfoApi;
