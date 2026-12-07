import { baseApi } from "@/store/api/baseApi";

import type {

    CloudflareMeshNode,

    MeshNodeIdentifier,

    CreateMeshParams,

    UpdateMeshParams,

    SyncMeshParams,

    MeshConnection,

    MeshConfigurationParams,

} from "../types/mesh.types";

const BASE_URL = "/cloudflare/mesh";

const accountPath = (accountId: string) =>

    `${BASE_URL}/account/${encodeURIComponent(accountId)}`;

const nodePath = ({
    accountId,
    nodeId,
}: MeshNodeIdentifier) =>

    `${accountPath(accountId)}/${encodeURIComponent(nodeId)}`;

const tag = (id: string) => ({

    type: "CloudflareMesh" as const,

    id,

});

const nodeTag = ({
    accountId,
    nodeId,
}: MeshNodeIdentifier) =>

    `NODE:${accountId}:${nodeId}`;

const accountTag = (accountId: string) =>

    `ACCOUNT:${accountId}`;

const listTags = (accountId: string) => [

    tag("LIST"),

    tag(accountTag(accountId)),

];

const mutationTags = (
    params: MeshNodeIdentifier
) => [

    ...listTags(params.accountId),

    tag(nodeTag(params)),

];

export const cloudflareMeshApi = baseApi

    .enhanceEndpoints({

        addTagTypes: ["CloudflareMesh"],

    })

    .injectEndpoints({

        endpoints: (builder) => ({

            getCloudflareMeshNodes: builder.query<
                CloudflareMeshNode[],
                void
            >({

                query: () => BASE_URL,

                providesTags: (result) => [

                    tag("LIST"),

                    ...(result ?? []).map(
                        node => tag(nodeTag(node))
                    ),

                ],

            }),

            getCloudflareMeshNodesByAccount: builder.query<
                CloudflareMeshNode[],
                string
            >({

                query: accountPath,

                providesTags: (result, _error, accountId) => [

                    tag(accountTag(accountId)),

                    ...(result ?? []).map(
                        node => tag(nodeTag(node))
                    ),

                ],

            }),

            getCloudflareMeshNode: builder.query<
                CloudflareMeshNode,
                MeshNodeIdentifier
            >({

                query: nodePath,

                providesTags: (_result, _error, params) => [

                    tag(nodeTag(params)),

                ],

            }),

            createCloudflareMeshNode: builder.mutation<
                CloudflareMeshNode,
                CreateMeshParams
            >({

                query: ({ accountId, body }) => ({

                    url: accountPath(accountId),

                    method: "POST",

                    body,

                }),

                invalidatesTags: (_result, error, params) =>

                    error
                        ? []
                        : listTags(params.accountId),

            }),

            updateCloudflareMeshNode: builder.mutation<
                CloudflareMeshNode,
                UpdateMeshParams
            >({

                query: ({ body, ...params }) => ({

                    url: nodePath(params),

                    method: "PATCH",

                    body,

                }),

                invalidatesTags: (_result, error, params) =>

                    error ? [] : mutationTags(params),

            }),

            deleteCloudflareMeshNode: builder.mutation<
                void,
                MeshNodeIdentifier
            >({

                query: params => ({

                    url: nodePath(params),

                    method: "DELETE",

                }),

                invalidatesTags: (_result, error, params) =>

                    error ? [] : mutationTags(params),

            }),

            syncCloudflareMeshNodes: builder.mutation<
                CloudflareMeshNode[],
                SyncMeshParams
            >({

                query: ({
                    accountId,
                    removeMissing = false,
                }) => ({

                    url: `${accountPath(accountId)}/sync`,

                    method: "POST",

                    params: { removeMissing },

                }),

                invalidatesTags: (_result, error) =>

                    error ? [] : ["CloudflareMesh"],

            }),

            syncCloudflareMeshNode: builder.mutation<
                CloudflareMeshNode,
                MeshNodeIdentifier
            >({

                query: params => ({

                    url: `${nodePath(params)}/sync`,

                    method: "POST",

                }),

                invalidatesTags: (_result, error, params) =>

                    error ? [] : mutationTags(params),

            }),

            getCloudflareMeshNodeDetails: builder.query<
                Record<string, unknown>,
                MeshNodeIdentifier
            >({

                query: params =>
                    `${nodePath(params)}/details`,

                providesTags: (_result, _error, params) => [

                    tag(nodeTag(params)),

                ],

            }),

            getCloudflareMeshConnections: builder.query<
                MeshConnection[],
                MeshNodeIdentifier
            >({

                query: params =>
                    `${nodePath(params)}/connections`,

                providesTags: (_result, _error, params) => [

                    tag(nodeTag(params)),

                ],

            }),

            getCloudflareMeshConnector: builder.query<
                Record<string, unknown>,
                MeshNodeIdentifier & {
                    connectorId: string;
                }
            >({

                query: ({ connectorId, ...params }) =>

                    `${nodePath(params)}/connectors/${encodeURIComponent(connectorId)}`,

            }),

            getCloudflareMeshConfiguration: builder.query<
                Record<string, unknown>,
                MeshNodeIdentifier
            >({

                query: params =>
                    `${nodePath(params)}/configurations`,

                providesTags: (_result, _error, params) => [

                    tag(nodeTag(params)),

                ],

            }),

            updateCloudflareMeshConfiguration: builder.mutation<
                Record<string, unknown>,
                MeshConfigurationParams
            >({

                query: ({ body, ...params }) => ({

                    url: `${nodePath(params)}/configurations`,

                    method: "PUT",

                    body,

                }),

                invalidatesTags: (_result, error, params) =>

                    error ? [] : mutationTags(params),

            }),

            failoverCloudflareMeshNode: builder.mutation<
                void,
                MeshConfigurationParams
            >({

                query: ({ body, ...params }) => ({

                    url: `${nodePath(params)}/failover`,

                    method: "PUT",

                    body,

                }),

                invalidatesTags: (_result, error, params) =>

                    error ? [] : mutationTags(params),

            }),

        }),

        overrideExisting: false,

    });

export const {

    useGetCloudflareMeshNodesQuery,

    useGetCloudflareMeshNodesByAccountQuery,

    useGetCloudflareMeshNodeQuery,

    useCreateCloudflareMeshNodeMutation,

    useUpdateCloudflareMeshNodeMutation,

    useDeleteCloudflareMeshNodeMutation,

    useSyncCloudflareMeshNodesMutation,

    useSyncCloudflareMeshNodeMutation,

    useGetCloudflareMeshNodeDetailsQuery,

    useGetCloudflareMeshConnectionsQuery,

    useGetCloudflareMeshConnectorQuery,

    useGetCloudflareMeshConfigurationQuery,

    useUpdateCloudflareMeshConfigurationMutation,

    useFailoverCloudflareMeshNodeMutation,

} = cloudflareMeshApi;