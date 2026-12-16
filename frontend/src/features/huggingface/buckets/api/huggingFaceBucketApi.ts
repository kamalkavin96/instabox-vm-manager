import { baseApi } from "@/store/api/baseApi";

import type {
    HuggingFaceBucket,
    HuggingFaceBucketIdentifier,
    HuggingFaceBucketFile,
    HuggingFaceBucketFilesRequest,
    BucketMetadata,
    HuggingFaceCreateBucketRequest,
    HuggingFaceRenameBucketRequest,
} from "../types/bucket.types";

const BASE_URL = "/huggingface/buckets";

const accountPath = (accountId: string) =>
    `${BASE_URL}/account/${encodeURIComponent(accountId)}`;

const bucketPath = ({
    accountId,
    owner,
    bucketName,
}: HuggingFaceBucketIdentifier) =>
    `${accountPath(accountId)}/${encodeURIComponent(owner)}/${encodeURIComponent(bucketName)}`;

const accountTag = (accountId: string) =>
    `ACCOUNT:${accountId}`;

const bucketTag = ({
    accountId,
    owner,
    bucketName,
}: HuggingFaceBucketIdentifier) =>
    `BUCKET:${accountId}:${owner}/${bucketName}`;

export const huggingFaceBucketApi = baseApi
    .enhanceEndpoints({
        addTagTypes: ["HuggingFaceBucket"],
    })
    .injectEndpoints({

        endpoints: (builder) => ({

            // Get all buckets

            getHuggingFaceBuckets: builder.query<
                HuggingFaceBucket[],
                void
            >({

                query: () => BASE_URL,

                providesTags: [
                    {
                        type: "HuggingFaceBucket",
                        id: "LIST",
                    },
                ],

            }),

            // Get buckets by account

            getHuggingFaceBucketsByAccount: builder.query<
                HuggingFaceBucket[],
                string
            >({

                query: accountPath,

                providesTags: (_result, _error, accountId) => [
                    {
                        type: "HuggingFaceBucket",
                        id: accountTag(accountId),
                    },
                ],

            }),

            // Get individual bucket

            getHuggingFaceBucket: builder.query<
                HuggingFaceBucket,
                HuggingFaceBucketIdentifier
            >({

                query: bucketPath,

                providesTags: (_result, _error, identifier) => [
                    {
                        type: "HuggingFaceBucket",
                        id: bucketTag(identifier),
                    },
                    {
                        type: "HuggingFaceBucket",
                        id: accountTag(identifier.accountId),
                    },
                ],

            }),

            // Synchronize all account buckets

            syncHuggingFaceBuckets: builder.mutation<
                HuggingFaceBucket[],
                string
            >({

                query: (accountId) => ({
                    url: `${accountPath(accountId)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (_result, error, accountId) =>
                    error
                        ? []
                        : [
                            {
                                type: "HuggingFaceBucket",
                                id: "LIST",
                            },
                            {
                                type: "HuggingFaceBucket",
                                id: accountTag(accountId),
                            },
                        ],

            }),

            // Synchronize individual bucket

            syncHuggingFaceBucket: builder.mutation<
                HuggingFaceBucket,
                HuggingFaceBucketIdentifier
            >({

                query: (identifier) => ({
                    url: `${bucketPath(identifier)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (_result, error, identifier) =>
                    error
                        ? []
                        : [
                            {
                                type: "HuggingFaceBucket",
                                id: "LIST",
                            },
                            {
                                type: "HuggingFaceBucket",
                                id: accountTag(identifier.accountId),
                            },
                            {
                                type: "HuggingFaceBucket",
                                id: bucketTag(identifier),
                            },
                        ],

            }),

            // Get complete stored metadata

            getHuggingFaceBucketMetadata: builder.query<
                BucketMetadata | null,
                HuggingFaceBucketIdentifier
            >({

                query: (identifier) =>
                    `${bucketPath(identifier)}/details`,

                providesTags: (_result, _error, identifier) => [
                    {
                        type: "HuggingFaceBucket",
                        id: bucketTag(identifier),
                    },
                    {
                        type: "HuggingFaceBucket",
                        id: accountTag(identifier.accountId),
                    },
                ],

            }),

            // Get live bucket files

            getHuggingFaceBucketFiles: builder.query<
                HuggingFaceBucketFile[],
                HuggingFaceBucketFilesRequest
            >({

                query: ({
                    prefix,
                    recursive = false,
                    ...identifier
                }) => ({

                    url: `${bucketPath(identifier)}/files`,

                    params: {
                        ...(prefix ? { prefix } : {}),
                        recursive,
                    },

                }),

                providesTags: (_result, _error, identifier) => [
                    {
                        type: "HuggingFaceBucket",
                        id: bucketTag(identifier),
                    },
                    {
                        type: "HuggingFaceBucket",
                        id: accountTag(identifier.accountId),
                    },
                ],

                keepUnusedDataFor: 15,

            }),

            // Delete individual bucket

            deleteHuggingFaceBucket: builder.mutation<
                void,
                HuggingFaceBucketIdentifier
            >({

                query: (identifier) => ({
                    url: bucketPath(identifier),
                    method: "DELETE",
                }),

                invalidatesTags: (_result, error, identifier) =>
                    error
                        ? []
                        : [
                            {
                                type: "HuggingFaceBucket",
                                id: "LIST",
                            },
                            {
                                type: "HuggingFaceBucket",
                                id: accountTag(identifier.accountId),
                            },
                            {
                                type: "HuggingFaceBucket",
                                id: bucketTag(identifier),
                            },
                        ],

            }),

            // Create a new bucket

            createHuggingFaceBucket: builder.mutation<
                HuggingFaceBucket,
                HuggingFaceCreateBucketRequest
            >({

                query: ({ accountId, ...body }) => ({

                    url: accountPath(accountId),

                    method: "POST",

                    body,

                }),

                invalidatesTags: (_result, error, { accountId }) =>
                    error
                        ? []
                        : [
                            {
                                type: "HuggingFaceBucket",
                                id: "LIST",
                            },
                            {
                                type: "HuggingFaceBucket",
                                id: accountTag(accountId),
                            },
                        ],

            }),

            // --------------------------------------------------
            // Rename bucket
            // --------------------------------------------------

            renameHuggingFaceBucket: builder.mutation<
                HuggingFaceBucket,
                HuggingFaceRenameBucketRequest
            >({

                query: ({
                    newBucketName,
                    ...identifier
                }) => ({

                    url: `${bucketPath(identifier)}/rename`,

                    method: "PATCH",

                    body: {
                        newBucketName,
                    },

                }),

                invalidatesTags: (_result, _error, request) => [

                    {
                        type: "HuggingFaceBucket",
                        id: "LIST",
                    },

                    {
                        type: "HuggingFaceBucket",
                        id: accountTag(request.accountId),
                    },

                    {
                        type: "HuggingFaceBucket",
                        id: bucketTag({
                            accountId: request.accountId,
                            owner: request.owner,
                            bucketName: request.bucketName,
                        }),
                    },

                    {
                        type: "HuggingFaceBucket",
                        id: bucketTag({
                            accountId: request.accountId,
                            owner: request.owner,
                            bucketName: request.newBucketName,
                        }),
                    },

                ],

            }),

        }),

        overrideExisting: false,

    });

export const {

    useGetHuggingFaceBucketsQuery,

    useGetHuggingFaceBucketsByAccountQuery,

    useGetHuggingFaceBucketQuery,

    useSyncHuggingFaceBucketsMutation,

    useSyncHuggingFaceBucketMutation,

    useGetHuggingFaceBucketMetadataQuery,

    useGetHuggingFaceBucketFilesQuery,
    useDeleteHuggingFaceBucketMutation,
    useCreateHuggingFaceBucketMutation,
    useRenameHuggingFaceBucketMutation,

} = huggingFaceBucketApi;