import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
} from "../../api/aivenApiTags";

import {
    aivenPostgresPaths,
} from "./aivenPostgresPaths";

import type {
    AivenPostgresListArgs,
    AivenPostgresLiveScope,
    AivenPostgresMessageResponse,

    AivenPostgresDatabase,
    AivenPostgresDatabaseCreateArgs,
    AivenPostgresDatabaseDeleteArgs,

    AivenPostgresUser,
    AivenPostgresUserDeleteArgs,

    AivenPostgresPool,
    AivenPostgresPoolArgs,
    AivenPostgresPoolCreateArgs,
    AivenPostgresPoolUpdateArgs,
    AivenPostgresPoolDeleteArgs,

    AivenPostgresMetrics,
    AivenPostgresMetricsArgs,
} from "../types/aivenPostgres.types";


// ==================================================
// Cache tags
// ==================================================

export const postgresCacheTags = {

    databases: (serviceId: number) => ({

        type: AIVEN_API_TAGS.POSTGRES_DATABASE,

        id: `SERVICE:${serviceId}`,

    }),

    users: (serviceId: number) => ({

        type: AIVEN_API_TAGS.POSTGRES_USER,

        id: `SERVICE:${serviceId}`,

    }),

    pools: (serviceId: number) => ({

        type: AIVEN_API_TAGS.POSTGRES_POOL,

        id: `SERVICE:${serviceId}`,

    }),

};


// ==================================================
// PostgreSQL API
// ==================================================

export const aivenPostgresApi =
    aivenApi.injectEndpoints({

        endpoints: (builder) => ({


            // ======================================
            // Databases
            // ======================================

            getAivenPostgresDatabases:
                builder.query<
                    AivenPostgresDatabase[],
                    AivenPostgresListArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .databases.list(args),

                        params: {

                            includeMissing:
                                args.includeMissing ?? false,

                        },

                    }),

                    providesTags: (
                        _result,
                        _error,
                        args,
                    ) => [

                        postgresCacheTags.databases(
                            args.serviceId,
                        ),

                    ],

                }),


            syncAivenPostgresDatabases:
                builder.mutation<
                    AivenPostgresDatabase[],
                    AivenPostgresLiveScope
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .databases.sync(args),

                        method: "POST",

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        postgresCacheTags.databases(
                            args.serviceId,
                        ),

                    ],

                }),


            createAivenPostgresDatabase:
                builder.mutation<
                    AivenPostgresMessageResponse,
                    AivenPostgresDatabaseCreateArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .databases.create(args),

                        method: "POST",

                        body: args.request,

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        postgresCacheTags.databases(
                            args.serviceId,
                        ),

                    ],

                }),


            deleteAivenPostgresDatabase:
                builder.mutation<
                    AivenPostgresMessageResponse,
                    AivenPostgresDatabaseDeleteArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .databases.delete(
                                args,
                                args.databaseName,
                            ),

                        method: "DELETE",

                        params: {

                            confirmation:
                                args.confirmation,

                        },

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        postgresCacheTags.databases(
                            args.serviceId,
                        ),

                        postgresCacheTags.pools(
                            args.serviceId,
                        ),

                    ],

                }),


            // ======================================
            // Users
            // ======================================

            getAivenPostgresUsers:
                builder.query<
                    AivenPostgresUser[],
                    AivenPostgresListArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .users.list(args),

                        params: {

                            includeMissing:
                                args.includeMissing ?? false,

                        },

                    }),

                    providesTags: (
                        _result,
                        _error,
                        args,
                    ) => [

                        postgresCacheTags.users(
                            args.serviceId,
                        ),

                    ],

                }),


            syncAivenPostgresUsers:
                builder.mutation<
                    AivenPostgresUser[],
                    AivenPostgresLiveScope
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .users.sync(args),

                        method: "POST",

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        postgresCacheTags.users(
                            args.serviceId,
                        ),

                    ],

                }),


            deleteAivenPostgresUser:
                builder.mutation<
                    AivenPostgresMessageResponse,
                    AivenPostgresUserDeleteArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .users.delete(
                                args,
                                args.username,
                            ),

                        method: "DELETE",

                        params: {

                            confirmation:
                                args.confirmation,

                        },

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        postgresCacheTags.users(
                            args.serviceId,
                        ),

                        postgresCacheTags.pools(
                            args.serviceId,
                        ),

                    ],

                }),


            // ======================================
            // Connection pools
            // ======================================

            getAivenPostgresPools:
                builder.query<
                    AivenPostgresPool[],
                    AivenPostgresListArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .pools.list(args),

                        params: {

                            includeMissing:
                                args.includeMissing ?? false,

                        },

                    }),

                    providesTags: (
                        _result,
                        _error,
                        args,
                    ) => [

                        postgresCacheTags.pools(
                            args.serviceId,
                        ),

                    ],

                }),


            getAivenPostgresPool:
                builder.query<
                    AivenPostgresPool,
                    AivenPostgresPoolArgs
                >({

                    query: (args) =>
                        aivenPostgresPaths
                            .pools.details(
                                args,
                                args.poolName,
                            ),

                    providesTags: (
                        _result,
                        _error,
                        args,
                    ) => [

                        postgresCacheTags.pools(
                            args.serviceId,
                        ),

                    ],

                }),


            syncAivenPostgresPools:
                builder.mutation<
                    AivenPostgresPool[],
                    AivenPostgresLiveScope
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .pools.sync(args),

                        method: "POST",

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        postgresCacheTags.pools(
                            args.serviceId,
                        ),

                    ],

                }),


            createAivenPostgresPool:
                builder.mutation<
                    AivenPostgresMessageResponse,
                    AivenPostgresPoolCreateArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .pools.create(args),

                        method: "POST",

                        body: args.request,

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        postgresCacheTags.pools(
                            args.serviceId,
                        ),

                    ],

                }),


            updateAivenPostgresPool:
                builder.mutation<
                    AivenPostgresMessageResponse,
                    AivenPostgresPoolUpdateArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .pools.update(
                                args,
                                args.poolName,
                            ),

                        method: "PUT",

                        body: args.request,

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        postgresCacheTags.pools(
                            args.serviceId,
                        ),

                    ],

                }),


            deleteAivenPostgresPool:
                builder.mutation<
                    AivenPostgresMessageResponse,
                    AivenPostgresPoolDeleteArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .pools.delete(
                                args,
                                args.poolName,
                            ),

                        method: "DELETE",

                        params: {

                            confirmation:
                                args.confirmation,

                        },

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        postgresCacheTags.pools(
                            args.serviceId,
                        ),

                    ],

                }),


            // ======================================
            // Monitoring
            // ======================================

            getAivenPostgresMetrics:
                builder.query<
                    AivenPostgresMetrics,
                    AivenPostgresMetricsArgs
                >({

                    query: (args) => ({

                        url: aivenPostgresPaths
                            .metrics.details(args),

                        params: {

                            period:
                                args.period ?? "hour",

                        },

                    }),

                    keepUnusedDataFor: 30,

                }),

        }),

        overrideExisting: false,

    });


// ==================================================
// Generated hooks
// ==================================================

export const {

    // Databases

    useGetAivenPostgresDatabasesQuery,

    useSyncAivenPostgresDatabasesMutation,

    useCreateAivenPostgresDatabaseMutation,

    useDeleteAivenPostgresDatabaseMutation,


    // Users

    useGetAivenPostgresUsersQuery,

    useSyncAivenPostgresUsersMutation,

    useDeleteAivenPostgresUserMutation,


    // Connection pools

    useGetAivenPostgresPoolsQuery,

    useGetAivenPostgresPoolQuery,

    useLazyGetAivenPostgresPoolQuery,

    useSyncAivenPostgresPoolsMutation,

    useCreateAivenPostgresPoolMutation,

    useUpdateAivenPostgresPoolMutation,

    useDeleteAivenPostgresPoolMutation,


    // Monitoring

    useGetAivenPostgresMetricsQuery,

    useLazyGetAivenPostgresMetricsQuery,

} = aivenPostgresApi;