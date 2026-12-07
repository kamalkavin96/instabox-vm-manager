import { baseApi } from "@/store/api/baseApi";

import type {

    OracleBucket,

    OracleObjectList,

    ObjectListArgs,

    BucketCreateRequest,

    BucketUpdateRequest,

    BucketSyncResponse,

} from "../types/objectStorage.types";

const BASE_URL = "/oracle/object-storage";

const tenancyPath = (tenancyId: string) =>

    `${BASE_URL}/tenancy/${encodeURIComponent(tenancyId)}`;

export const oracleObjectStorageApi = baseApi

    .enhanceEndpoints({

        addTagTypes: [

            "OracleBucket",

            "OracleObject",

        ],

    })

    .injectEndpoints({

        endpoints: builder => ({

            getOracleBuckets: builder.query<
                OracleBucket[],
                void
            >({

                query: () => BASE_URL,

                providesTags: ["OracleBucket"],

            }),

            getOracleBucketsByTenancy: builder.query<
                OracleBucket[],
                string
            >({

                query: tenancyPath,

                providesTags: ["OracleBucket"],

            }),

            getOracleBucket: builder.query<
                OracleBucket,
                number
            >({

                query: id => `${BASE_URL}/${id}`,

                providesTags: (_result, _error, id) => [

                    { type: "OracleBucket", id },

                ],

            }),

            getOracleNamespace: builder.query<
                { namespace: string },
                { tenancyId: string; region: string }
            >({

                query: ({ tenancyId, region }) => ({

                    url: `${tenancyPath(tenancyId)}/namespace`,

                    params: { region },

                }),

            }),

            syncAllOracleBuckets: builder.mutation<
                BucketSyncResponse,
                void
            >({

                query: () => ({

                    url: `${BASE_URL}/sync-all`,

                    method: "POST",

                    timeout: 600_000,

                }),

                invalidatesTags: ["OracleBucket"],

            }),

            syncOracleTenancyBuckets: builder.mutation<
                BucketSyncResponse,
                string
            >({

                query: tenancyId => ({

                    url: `${tenancyPath(tenancyId)}/sync-all`,

                    method: "POST",

                    timeout: 300_000,

                }),

                invalidatesTags: ["OracleBucket"],

            }),

            syncOracleBucket: builder.mutation<
                OracleBucket,
                number
            >({

                query: id => ({

                    url: `${BASE_URL}/${id}/sync`,

                    method: "POST",

                }),

                invalidatesTags: ["OracleBucket"],

            }),

            createOracleBucket: builder.mutation<
                OracleBucket,
                {

                    tenancyId: string;

                    body: BucketCreateRequest;

                }
            >({

                query: ({ tenancyId, body }) => ({

                    url: tenancyPath(tenancyId),

                    method: "POST",

                    body,

                }),

                invalidatesTags: ["OracleBucket"],

            }),

            updateOracleBucket: builder.mutation<
                OracleBucket,
                {

                    id: number;

                    body: BucketUpdateRequest;

                }
            >({

                query: ({ id, body }) => ({

                    url: `${BASE_URL}/${id}`,

                    method: "PUT",

                    body,

                }),

                invalidatesTags: ["OracleBucket"],

            }),

            deleteOracleBucket: builder.mutation<
                void,
                number
            >({

                query: id => ({

                    url: `${BASE_URL}/${id}`,

                    method: "DELETE",

                }),

                invalidatesTags: [

                    "OracleBucket",

                    "OracleObject",

                ],

            }),

            getOracleObjects: builder.query<
                OracleObjectList,
                ObjectListArgs
            >({

                query: ({ id, ...params }) => ({

                    url: `${BASE_URL}/${id}/objects`,

                    params,

                }),

                providesTags: (_result, _error, { id }) => [

                    { type: "OracleObject", id },

                ],

            }),

            uploadOracleObject: builder.mutation<
                void,
                {

                    id: number;

                    objectName: string;

                    file: File;

                    overwrite?: boolean;

                }
            >({

                query: ({

                    id,

                    objectName,

                    file,

                    overwrite = false,

                }) => {

                    const body = new FormData();

                    body.append("file", file);

                    return {

                        url: `${BASE_URL}/${id}/objects/upload`,

                        method: "POST",

                        params: {

                            objectName,

                            overwrite,

                        },

                        body,

                        timeout: 600_000,

                    };
                },

                invalidatesTags: (_result, _error, { id }) => [

                    { type: "OracleObject", id },

                ],

            }),

            createOracleFolder: builder.mutation<
                void,
                { id: number; folderName: string }
            >({

                query: ({ id, folderName }) => ({

                    url: `${BASE_URL}/${id}/folders`,

                    method: "POST",

                    params: { folderName },

                }),

                invalidatesTags: (_result, _error, { id }) => [

                    { type: "OracleObject", id },

                ],

            }),

            renameOracleObject: builder.mutation<
                void,
                {

                    id: number;

                    oldName: string;

                    newName: string;

                }
            >({

                query: ({ id, ...params }) => ({

                    url: `${BASE_URL}/${id}/objects/rename`,

                    method: "POST",

                    params,

                }),

                invalidatesTags: (_result, _error, { id }) => [

                    { type: "OracleObject", id },

                ],

            }),

            deleteOracleObject: builder.mutation<
                void,
                {

                    id: number;

                    objectName: string;

                    versionId?: string;

                }
            >({

                query: ({ id, ...params }) => ({

                    url: `${BASE_URL}/${id}/objects`,

                    method: "DELETE",

                    params,

                }),

                invalidatesTags: (_result, _error, { id }) => [

                    { type: "OracleObject", id },

                ],

            }),

            getOracleObjectMetadata: builder.query<
                Record<string, unknown>,
                { id: number; objectName: string }
            >({

                query: ({ id, objectName }) => ({

                    url: `${BASE_URL}/${id}/objects/metadata`,

                    params: { objectName },

                }),

            }),

            restoreOracleObject: builder.mutation<
                void,
                {

                    id: number;

                    objectName: string;

                    hours?: number;

                }
            >({

                query: ({ id, ...params }) => ({

                    url: `${BASE_URL}/${id}/objects/restore`,

                    method: "POST",

                    params,

                }),

                invalidatesTags: (_result, _error, { id }) => [

                    { type: "OracleObject", id },

                ],

            }),

        }),

        overrideExisting: false,

    });

export const {

    useGetOracleBucketsQuery,

    useGetOracleBucketsByTenancyQuery,

    useGetOracleBucketQuery,

    useGetOracleNamespaceQuery,

    useSyncAllOracleBucketsMutation,

    useSyncOracleTenancyBucketsMutation,

    useSyncOracleBucketMutation,

    useCreateOracleBucketMutation,

    useUpdateOracleBucketMutation,

    useDeleteOracleBucketMutation,

    useGetOracleObjectsQuery,

    useUploadOracleObjectMutation,

    useCreateOracleFolderMutation,

    useRenameOracleObjectMutation,

    useDeleteOracleObjectMutation,

    useGetOracleObjectMetadataQuery,

    useRestoreOracleObjectMutation,

} = oracleObjectStorageApi;