import { baseApi } from "@/store/api/baseApi";

import type {
    AwsDynamoDbTable,
    AwsDynamoDbCreateTableRequest,
    AwsDynamoDbUpdateTableRequest,
    AwsDynamoDbSyncResponse,
    DynamoDbTableIdentifier,
} from "../types/awsDynamoDb.types";

const BASE = "/aws/dynamodb";

const regionPath = (
    accountId: number,
    region: string
) =>
    `${BASE}/account/${accountId}/region/${encodeURIComponent(region)}`;

const tablePath = (
    identifier: DynamoDbTableIdentifier
) =>
    `${regionPath(
        identifier.accountId,
        identifier.region
    )}/table/${encodeURIComponent(identifier.tableName)}`;

export const awsDynamoDbApi = baseApi
    .enhanceEndpoints({
        addTagTypes: ["AwsDynamoDbTable"],
    })
    .injectEndpoints({

        endpoints: (builder) => ({

            getAwsDynamoDbTables:
                builder.query<AwsDynamoDbTable[], void>({

                    query: () => BASE,

                    providesTags: ["AwsDynamoDbTable"],
                }),

            getAwsDynamoDbTableById:
                builder.query<AwsDynamoDbTable, number>({

                    query: (id) => `${BASE}/id/${id}`,

                    providesTags: ["AwsDynamoDbTable"],
                }),

            getAwsDynamoDbTablesByAccount:
                builder.query<AwsDynamoDbTable[], number>({

                    query: (accountId) =>
                        `${BASE}/account/${accountId}`,

                    providesTags: ["AwsDynamoDbTable"],
                }),

            getAwsDynamoDbTablesByRegion:
                builder.query<
                    AwsDynamoDbTable[],
                    { accountId: number; region: string }
                >({

                    query: ({ accountId, region }) =>
                        regionPath(accountId, region),

                    providesTags: ["AwsDynamoDbTable"],
                }),

            getAwsDynamoDbTable:
                builder.query<
                    AwsDynamoDbTable,
                    DynamoDbTableIdentifier
                >({

                    query: tablePath,

                    providesTags: ["AwsDynamoDbTable"],
                }),

            getAwsDynamoDbTableDetails:
                builder.query<
                    AwsDynamoDbTable,
                    DynamoDbTableIdentifier
                >({

                    query: (identifier) =>
                        `${tablePath(identifier)}/details`,

                    providesTags: ["AwsDynamoDbTable"],
                }),

            createAwsDynamoDbTable:
                builder.mutation<
                    AwsDynamoDbTable,
                    {
                        accountId: number;
                        region: string;
                        body: AwsDynamoDbCreateTableRequest;
                    }
                >({

                    query: ({ accountId, region, body }) => ({

                        url: `${regionPath(accountId, region)}/tables`,

                        method: "POST",

                        body,
                    }),

                    invalidatesTags: ["AwsDynamoDbTable"],
                }),

            updateAwsDynamoDbTable:
                builder.mutation<
                    AwsDynamoDbTable,
                    DynamoDbTableIdentifier & {
                        body: AwsDynamoDbUpdateTableRequest;
                    }
                >({

                    query: ({ body, ...identifier }) => ({

                        url: tablePath(identifier),

                        method: "PATCH",

                        body,
                    }),

                    invalidatesTags: ["AwsDynamoDbTable"],
                }),

            deleteAwsDynamoDbTable:
                builder.mutation<
                    AwsDynamoDbTable,
                    DynamoDbTableIdentifier & {
                        confirmation: string;
                    }
                >({

                    query: ({
                        confirmation,
                        ...identifier
                    }) => ({

                        url: tablePath(identifier),

                        method: "DELETE",

                        params: { confirmation },
                    }),

                    invalidatesTags: ["AwsDynamoDbTable"],
                }),

            syncAwsDynamoDbTable:
                builder.mutation<
                    AwsDynamoDbTable,
                    DynamoDbTableIdentifier
                >({

                    query: (identifier) => ({

                        url: `${tablePath(identifier)}/sync`,

                        method: "POST",
                    }),

                    invalidatesTags: ["AwsDynamoDbTable"],
                }),

            syncAwsDynamoDbRegion:
                builder.mutation<
                    AwsDynamoDbSyncResponse,
                    {
                        accountId: number;
                        region: string;
                        removeMissing?: boolean;
                    }
                >({

                    query: ({
                        accountId,
                        region,
                        removeMissing = false,
                    }) => ({

                        url: `${regionPath(accountId, region)}/sync`,

                        method: "POST",

                        params: { removeMissing },
                    }),

                    invalidatesTags: ["AwsDynamoDbTable"],
                }),

            syncAwsDynamoDbAccount:
                builder.mutation<
                    AwsDynamoDbSyncResponse,
                    {
                        accountId: number;
                        removeMissing?: boolean;
                    }
                >({

                    query: ({
                        accountId,
                        removeMissing = false,
                    }) => ({

                        url: `${BASE}/account/${accountId}/sync-all`,

                        method: "POST",

                        params: { removeMissing },
                    }),

                    invalidatesTags: ["AwsDynamoDbTable"],
                }),

            syncAllAwsDynamoDb:
                builder.mutation<
                    AwsDynamoDbSyncResponse,
                    { removeMissing?: boolean }
                >({

                    query: ({ removeMissing = false }) => ({

                        url: `${BASE}/sync-all`,

                        method: "POST",

                        params: { removeMissing },
                    }),

                    invalidatesTags: ["AwsDynamoDbTable"],
                }),

        }),

        overrideExisting: false,
    });

export const {

    useGetAwsDynamoDbTablesQuery,

    useGetAwsDynamoDbTableByIdQuery,

    useGetAwsDynamoDbTablesByAccountQuery,

    useGetAwsDynamoDbTablesByRegionQuery,

    useGetAwsDynamoDbTableQuery,

    useGetAwsDynamoDbTableDetailsQuery,

    useCreateAwsDynamoDbTableMutation,

    useUpdateAwsDynamoDbTableMutation,

    useDeleteAwsDynamoDbTableMutation,

    useSyncAwsDynamoDbTableMutation,

    useSyncAwsDynamoDbRegionMutation,

    useSyncAwsDynamoDbAccountMutation,

    useSyncAllAwsDynamoDbMutation,

} = awsDynamoDbApi;