import { baseApi } from '@/store/api/baseApi';

import type {
  CloudflareR2Bucket,
  R2BucketIdentifier,
  CreateR2BucketParams,
  SyncR2BucketsParams,
} from '../types/r2.types';

const BASE_URL = '/cloudflare/r2';

const accountPath = (accountId: string) =>
  `${BASE_URL}/account/${encodeURIComponent(accountId)}`;

const bucketPath = ({ accountId, bucketName }: R2BucketIdentifier) =>
  `${accountPath(accountId)}/${encodeURIComponent(bucketName)}`;

const tag = (id: string) => ({
  type: 'CloudflareR2' as const,
  id,
});

const bucketTag = ({ accountId, bucketName }: R2BucketIdentifier) =>
  tag(`BUCKET:${accountId}:${bucketName}`);

const accountTag = (accountId: string) => tag(`ACCOUNT:${accountId}`);

const listTags = (accountId: string) => [
  tag('LIST'),
  accountTag(accountId),
];

const mutationTags = (params: R2BucketIdentifier) => [
  ...listTags(params.accountId),
  bucketTag(params),
];

export const cloudflareR2Api = baseApi
  .enhanceEndpoints({
    addTagTypes: ['CloudflareR2'],
  })
  .injectEndpoints({
    endpoints: (builder) => ({
      getCloudflareR2Buckets: builder.query<CloudflareR2Bucket[], void>({
        query: () => BASE_URL,
        providesTags: (result) => [
          tag('LIST'),
          ...(result ?? []).map((bucket) => bucketTag({ accountId: bucket.accountId, bucketName: bucket.bucketName })),
        ],
      }),

      getCloudflareR2BucketsByAccount: builder.query<
        CloudflareR2Bucket[],
        string
      >({
        query: accountPath,
        providesTags: (result, _error, accountId) => [
          accountTag(accountId),
          ...(result ?? []).map((bucket) => bucketTag({ accountId: bucket.accountId, bucketName: bucket.bucketName })),
        ],
      }),

      getCloudflareR2Bucket: builder.query<
        CloudflareR2Bucket,
        R2BucketIdentifier
      >({
        query: bucketPath,
        providesTags: (_result, _error, params) => [bucketTag(params)],
      }),

      createCloudflareR2Bucket: builder.mutation<
        CloudflareR2Bucket,
        CreateR2BucketParams
      >({
        query: ({ accountId, body }) => ({
          url: accountPath(accountId),
          method: 'POST',
          body,
        }),
        invalidatesTags: (_result, error, params) =>
          error ? [] : listTags(params.accountId),
      }),

      deleteCloudflareR2Bucket: builder.mutation<void, R2BucketIdentifier>({
        query: (params) => ({
          url: bucketPath(params),
          method: 'DELETE',
        }),
        invalidatesTags: (_result, error, params) =>
          error ? [] : mutationTags(params),
      }),

      syncCloudflareR2Buckets: builder.mutation<
        CloudflareR2Bucket[],
        SyncR2BucketsParams
      >({
        query: ({ accountId, removeMissing = false }) => ({
          url: `${accountPath(accountId)}/sync`,
          method: 'POST',
          params: { removeMissing },
        }),
        invalidatesTags: (_result, error) => (error ? [] : ['CloudflareR2']),
      }),

      syncCloudflareR2Bucket: builder.mutation<
        CloudflareR2Bucket,
        R2BucketIdentifier
      >({
        query: (params) => ({
          url: `${bucketPath(params)}/sync`,
          method: 'POST',
        }),
        invalidatesTags: (_result, error, params) =>
          error ? [] : mutationTags(params),
      }),
    }),
    overrideExisting: false,
  });

export const {
  useGetCloudflareR2BucketsQuery,
  useGetCloudflareR2BucketsByAccountQuery,
  useGetCloudflareR2BucketQuery,
  useCreateCloudflareR2BucketMutation,
  useDeleteCloudflareR2BucketMutation,
  useSyncCloudflareR2BucketsMutation,
  useSyncCloudflareR2BucketMutation,
} = cloudflareR2Api;
