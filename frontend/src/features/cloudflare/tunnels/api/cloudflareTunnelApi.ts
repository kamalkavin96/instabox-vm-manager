import { baseApi } from "@/store/api/baseApi";

import type {
    CloudflareTunnel,
    TunnelIdentifier,
    CreateTunnelParams,
    UpdateTunnelParams,
    SyncTunnelsParams,
    TunnelRawDetails,
    TunnelConfigurationResponse,
    UpdateTunnelConfigurationParams,
    TunnelConnection,
    TunnelConnector,
    TunnelConnectorParams,
    CleanupConnectionsParams,
} from "../types/tunnel.types";

const BASE_URL = "/cloudflare/tunnels";

const accountPath = (accountId: string) =>
    `${BASE_URL}/account/${encodeURIComponent(accountId)}`;

const tunnelPath = ({
    accountId,
    tunnelId,
}: TunnelIdentifier) =>
    `${accountPath(accountId)}/${encodeURIComponent(tunnelId)}`;

const accountTag = (accountId: string) =>
    `ACCOUNT:${accountId}`;

const tunnelTag = ({
    accountId,
    tunnelId,
}: TunnelIdentifier) =>
    `TUNNEL:${accountId}:${tunnelId}`;

const configTag = (params: TunnelIdentifier) =>
    `CONFIG:${tunnelTag(params)}`;

const connectionsTag = (params: TunnelIdentifier) =>
    `CONNECTIONS:${tunnelTag(params)}`;

export const cloudflareTunnelApi = baseApi

    .enhanceEndpoints({
        addTagTypes: ["CloudflareTunnel"],
    })

    .injectEndpoints({

        endpoints: (builder) => ({

            // GET ALL

            getCloudflareTunnels: builder.query<
                CloudflareTunnel[],
                void
            >({

                query: () => BASE_URL,

                providesTags: (result) => [

                    {
                        type: "CloudflareTunnel",
                        id: "LIST",
                    },

                    ...(result ?? []).map((tunnel) => ({
                        type: "CloudflareTunnel" as const,
                        id: tunnelTag(tunnel),
                    })),

                ],

            }),


            // GET BY DATABASE ID

            getCloudflareTunnelById: builder.query<
                CloudflareTunnel,
                number
            >({

                query: (id) => `${BASE_URL}/id/${id}`,

                providesTags: (result) =>
                    result
                        ? [{
                            type: "CloudflareTunnel",
                            id: tunnelTag(result),
                        }]
                        : [],

            }),


            // GET BY ACCOUNT

            getCloudflareTunnelsByAccount: builder.query<
                CloudflareTunnel[],
                string
            >({

                query: accountPath,

                providesTags: (result, _error, accountId) => [

                    {
                        type: "CloudflareTunnel",
                        id: accountTag(accountId),
                    },

                    ...(result ?? []).map((tunnel) => ({
                        type: "CloudflareTunnel" as const,
                        id: tunnelTag(tunnel),
                    })),

                ],

            }),


            // GET SINGLE TUNNEL

            getCloudflareTunnel: builder.query<
                CloudflareTunnel,
                TunnelIdentifier
            >({

                query: tunnelPath,

                providesTags: (_result, _error, params) => [

                    {
                        type: "CloudflareTunnel",
                        id: tunnelTag(params),
                    },

                ],

            }),


            // CREATE

            createCloudflareTunnel: builder.mutation<
                CloudflareTunnel,
                CreateTunnelParams
            >({

                query: ({ accountId, body }) => ({

                    url: accountPath(accountId),
                    method: "POST",
                    body,

                }),

                invalidatesTags: (_result, error, { accountId }) =>
                    error ? [] : [

                        {
                            type: "CloudflareTunnel",
                            id: "LIST",
                        },

                        {
                            type: "CloudflareTunnel",
                            id: accountTag(accountId),
                        },

                    ],

            }),


            // RENAME

            updateCloudflareTunnel: builder.mutation<
                CloudflareTunnel,
                UpdateTunnelParams
            >({

                query: ({ body, ...params }) => ({

                    url: tunnelPath(params),
                    method: "PATCH",
                    body,

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : [

                        {
                            type: "CloudflareTunnel",
                            id: "LIST",
                        },

                        {
                            type: "CloudflareTunnel",
                            id: accountTag(params.accountId),
                        },

                        {
                            type: "CloudflareTunnel",
                            id: tunnelTag(params),
                        },

                    ],

            }),


            // DELETE

            deleteCloudflareTunnel: builder.mutation<
                void,
                TunnelIdentifier
            >({

                query: (params) => ({

                    url: tunnelPath(params),
                    method: "DELETE",

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : [

                        {
                            type: "CloudflareTunnel",
                            id: "LIST",
                        },

                        {
                            type: "CloudflareTunnel",
                            id: accountTag(params.accountId),
                        },

                        {
                            type: "CloudflareTunnel",
                            id: tunnelTag(params),
                        },

                        {
                            type: "CloudflareTunnel",
                            id: configTag(params),
                        },

                        {
                            type: "CloudflareTunnel",
                            id: connectionsTag(params),
                        },

                    ],

            }),


            // SYNC ACCOUNT TUNNELS

            syncCloudflareTunnels: builder.mutation<
                CloudflareTunnel[],
                SyncTunnelsParams
            >({

                query: ({
                    accountId,
                    removeMissing = false,
                }) => ({

                    url: `${accountPath(accountId)}/sync`,
                    method: "POST",

                    params: {
                        removeMissing,
                    },

                }),

                invalidatesTags: (result, error, { accountId }) =>
                    error ? [] : [

                        {
                            type: "CloudflareTunnel",
                            id: "LIST",
                        },

                        {
                            type: "CloudflareTunnel",
                            id: accountTag(accountId),
                        },

                        ...(result ?? []).map((tunnel) => ({
                            type: "CloudflareTunnel" as const,
                            id: tunnelTag(tunnel),
                        })),

                    ],

            }),


            // SYNC SINGLE TUNNEL

            syncCloudflareTunnel: builder.mutation<
                CloudflareTunnel,
                TunnelIdentifier
            >({

                query: (params) => ({

                    url: `${tunnelPath(params)}/sync`,
                    method: "POST",

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : [

                        {
                            type: "CloudflareTunnel",
                            id: "LIST",
                        },

                        {
                            type: "CloudflareTunnel",
                            id: accountTag(params.accountId),
                        },

                        {
                            type: "CloudflareTunnel",
                            id: tunnelTag(params),
                        },

                    ],

            }),


            // RAW METADATA

            getCloudflareTunnelDetails: builder.query<
                TunnelRawDetails,
                TunnelIdentifier
            >({

                query: (params) =>
                    `${tunnelPath(params)}/details`,

                providesTags: (_result, _error, params) => [

                    {
                        type: "CloudflareTunnel",
                        id: tunnelTag(params),
                    },

                ],

            }),


            // CONFIGURATION

            getCloudflareTunnelConfiguration: builder.query<
                TunnelConfigurationResponse,
                TunnelIdentifier
            >({

                query: (params) =>
                    `${tunnelPath(params)}/configurations`,

                providesTags: (_result, _error, params) => [

                    {
                        type: "CloudflareTunnel",
                        id: configTag(params),
                    },

                ],

            }),


            // UPDATE CONFIGURATION

            updateCloudflareTunnelConfiguration: builder.mutation<
                TunnelConfigurationResponse,
                UpdateTunnelConfigurationParams
            >({

                query: ({ body, ...params }) => ({

                    url: `${tunnelPath(params)}/configurations`,
                    method: "PUT",
                    body,

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : [

                        {
                            type: "CloudflareTunnel",
                            id: configTag(params),
                        },

                    ],

            }),


            // RESET CONFIGURATION

            resetCloudflareTunnelConfiguration: builder.mutation<
                void,
                TunnelIdentifier
            >({

                query: (params) => ({

                    url: `${tunnelPath(params)}/configurations`,
                    method: "DELETE",

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : [

                        {
                            type: "CloudflareTunnel",
                            id: configTag(params),
                        },

                    ],

            }),


            // CONNECTIONS

            getCloudflareTunnelConnections: builder.query<
                TunnelConnection[],
                TunnelIdentifier
            >({

                query: (params) =>
                    `${tunnelPath(params)}/connections`,

                providesTags: (_result, _error, params) => [

                    {
                        type: "CloudflareTunnel",
                        id: connectionsTag(params),
                    },

                ],

            }),


            // CLEANUP CONNECTIONS

            cleanupCloudflareTunnelConnections: builder.mutation<
                void,
                CleanupConnectionsParams
            >({

                query: ({
                    clientId,
                    all = false,
                    ...params
                }) => ({

                    url: `${tunnelPath(params)}/connections`,
                    method: "DELETE",

                    params: clientId
                        ? { clientId }
                        : { all },

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : [

                        {
                            type: "CloudflareTunnel",
                            id: connectionsTag(params),
                        },

                    ],

            }),


            // CONNECTOR DETAILS

            getCloudflareTunnelConnector: builder.query<
                TunnelConnector,
                TunnelConnectorParams
            >({

                query: ({
                    connectorId,
                    ...params
                }) =>
                    `${tunnelPath(params)}/connectors/`
                    + encodeURIComponent(connectorId),

                keepUnusedDataFor: 0,

            }),

        }),

        overrideExisting: false,

    });

export const {

    useGetCloudflareTunnelsQuery,
    useGetCloudflareTunnelByIdQuery,
    useGetCloudflareTunnelsByAccountQuery,
    useGetCloudflareTunnelQuery,

    useCreateCloudflareTunnelMutation,
    useUpdateCloudflareTunnelMutation,
    useDeleteCloudflareTunnelMutation,

    useSyncCloudflareTunnelsMutation,
    useSyncCloudflareTunnelMutation,

    useGetCloudflareTunnelDetailsQuery,

    useGetCloudflareTunnelConfigurationQuery,
    useUpdateCloudflareTunnelConfigurationMutation,
    useResetCloudflareTunnelConfigurationMutation,

    useGetCloudflareTunnelConnectionsQuery,
    useCleanupCloudflareTunnelConnectionsMutation,

    useLazyGetCloudflareTunnelConnectorQuery,

} = cloudflareTunnelApi;