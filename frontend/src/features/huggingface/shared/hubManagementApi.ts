import { baseApi } from '@/store/api/baseApi';

export type RepoKind = 'spaces' | 'models' | 'datasets';
export type Kind = RepoKind | 'buckets';
export type Scope = { kind: Kind; accountId: string };
export type Resource = Scope & { owner: string; name: string };
export type Receipt = { accepted: boolean; synced: boolean };
export type HubRepo = {
  id?: string; modelId?: string; private?: boolean; author?: string;
  likes?: number; downloads?: number; lastModified?: string; createdAt?: string;
  pipeline_tag?: string; tags?: string[]; sha?: string; gated?: boolean | string;
  usedStorage?: number | null;
};
export type AccountRepositories = {
  accounts: { accountId: string; repositories: HubRepo[] }[];
  failedAccountIds: string[];
};
export type HubFile = { type: string; path: string; size?: number };
export type HubRef = { name: string; ref?: string; targetCommit?: string };
export type HubRefs = { branches?: HubRef[]; tags?: HubRef[] };
export type Action = 'start' | 'stop' | 'pause' | 'resume' | 'wake' | 'restart' | 'rebuild';
export const scopePath = ({ kind, accountId }: Scope) =>
  `/huggingface/manage/${kind}/account/${encodeURIComponent(accountId)}`;
export const resourcePath = (r: Resource) =>
  `${scopePath(r)}/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.name)}`;
export const detailsPath = (r: Resource) =>
  `/huggingface/${r.kind}/${encodeURIComponent(r.accountId)}/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.name)}`;
export const hubLink = (r: Resource) =>
  `https://huggingface.co/${r.kind === 'models' ? '' : r.kind + '/'}${encodeURIComponent(r.owner)}/${encodeURIComponent(r.name)}`;
const tag = (s: Scope) => ({ type: 'HuggingFaceHub' as const, id: `${s.kind}:${s.accountId}` });
const refresh = (s: Scope) => [
  tag(s),
  ...(s.kind === 'spaces' ? [{ type: 'HuggingFaceSpace' as const, id: 'LIST' }, { type: 'HuggingFaceSpace' as const, id: `ACCOUNT:${s.accountId}` }] : []),
  ...(s.kind === 'buckets' ? [{ type: 'HuggingFaceBucket' as const, id: 'LIST' }, { type: 'HuggingFaceBucket' as const, id: `ACCOUNT:${s.accountId}` }] : []),
];
export const hubManagementApi = baseApi.enhanceEndpoints({
  addTagTypes: ['HuggingFaceHub', 'HuggingFaceSpace', 'HuggingFaceBucket'],
}).injectEndpoints({
  endpoints: b => ({
    listHfRepositories: b.query<HubRepo[], Scope>({ query: scopePath, providesTags: (_r, _e, s) => [tag(s)] }),
    listHfRepositoriesByAccounts: b.query<AccountRepositories, { kind: 'models' | 'datasets'; accountIds: string[] }>({
      async queryFn({ kind, accountIds }, _api, _options, baseQuery) {
        const accounts: AccountRepositories['accounts'] = [];
        const failedAccountIds: string[] = [];
        // Bound concurrent provider requests; one failed account does not hide the others.
        for (let i = 0; i < accountIds.length; i += 3) {
          await Promise.all(accountIds.slice(i, i + 3).map(async accountId => {
            try {
              const result = await baseQuery(scopePath({ kind, accountId }));
              if (result.error || !Array.isArray(result.data)) failedAccountIds.push(accountId);
              else accounts.push({ accountId, repositories: result.data as HubRepo[] });
            } catch { failedAccountIds.push(accountId); }
          }));
        }
        return { data: { accounts, failedAccountIds } };
      },
      providesTags: (_r, _e, { kind, accountIds }) => accountIds.map(accountId => tag({ kind, accountId })),
    }),
    getHfRepository: b.query<HubRepo, Resource>({ query: resourcePath, providesTags: (_r, _e, s) => [tag(s)] }),
    getHfRefs: b.query<HubRefs, Resource>({ query: s => resourcePath(s) + '/refs', providesTags: (_r, _e, s) => [tag(s)] }),
    getHfFiles: b.query<HubFile[], Resource & { revision: string }>({
      query: ({ revision, ...s }) => ({ url: resourcePath(s) + '/files', params: { revision } }),
      providesTags: (_r, _e, s) => [tag(s)],
    }),
    createHfRepository: b.mutation<Receipt, Scope & { name: string; privateRepository: boolean; sdk?: string }>({
      query: ({ kind, accountId, ...body }) => ({ url: scopePath({ kind, accountId }), method: 'POST', body }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
    deleteHfRepository: b.mutation<Receipt, Resource>({
      query: s => ({ url: resourcePath(s), method: 'DELETE' }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
    renameHfRepository: b.mutation<Receipt, Resource & { newName: string }>({
      query: ({ newName, ...s }) => ({ url: resourcePath(s) + '/rename', method: 'PATCH', body: { newName } }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
    setHfVisibility: b.mutation<Receipt, Resource & { privateRepository: boolean }>({
      query: ({ privateRepository, ...s }) => ({ url: resourcePath(s) + '/visibility', method: 'PUT', body: { privateRepository } }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
    hfLifecycle: b.mutation<Receipt, Resource & { action: Action }>({
      query: ({ action, ...s }) => ({ url: resourcePath(s) + '/lifecycle/' + action, method: 'POST' }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
    setHfSleep: b.mutation<Receipt, Resource & { seconds: number }>({
      query: ({ seconds, ...s }) => ({ url: resourcePath(s) + '/sleep', method: 'PUT', body: { seconds } }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
    createHfBranch: b.mutation<Receipt, Resource & { branch: string; startingPoint: string }>({
      query: ({ branch, startingPoint, ...s }) => ({ url: resourcePath(s) + '/branches', method: 'POST', body: { branch, startingPoint } }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
    deleteHfBranch: b.mutation<Receipt, Resource & { branch: string }>({
      query: ({ branch, ...s }) => ({ url: resourcePath(s) + '/branches/delete', method: 'POST', body: { branch } }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
    putHfTextFile: b.mutation<Receipt, Resource & { path: string; revision: string; content: string }>({
      query: ({ path, revision, content, ...s }) => ({ url: resourcePath(s) + '/files/text', method: 'PUT', body: { path, revision, content } }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
    removeHfFile: b.mutation<Receipt, Resource & { path: string; revision?: string }>({
      query: ({ path, revision, ...s }) => ({ url: resourcePath(s) + '/files/delete', method: 'POST', body: { path, revision } }),
      invalidatesTags: (_r, e, s) => e ? [] : refresh(s),
    }),
  }),
});
export const { useListHfRepositoriesQuery, useListHfRepositoriesByAccountsQuery, useGetHfRepositoryQuery, useGetHfRefsQuery, useGetHfFilesQuery,
  useCreateHfRepositoryMutation, useDeleteHfRepositoryMutation, useRenameHfRepositoryMutation,
  useSetHfVisibilityMutation, useHfLifecycleMutation, useSetHfSleepMutation, useRemoveHfFileMutation, useCreateHfBranchMutation, useDeleteHfBranchMutation, usePutHfTextFileMutation } = hubManagementApi;

export function errorMessage(error: unknown) {
  if (typeof error === 'object' && error && 'data' in error) {
    const d = error.data;
    if (typeof d === 'string') return d;
    if (typeof d === 'object' && d) {
      if ('message' in d && typeof d.message === 'string') return d.message;
      if ('detail' in d && typeof d.detail === 'string') return d.detail;
    }
  }
  return 'Request failed. Check the token permissions, provider status, and backend logs.';
}
