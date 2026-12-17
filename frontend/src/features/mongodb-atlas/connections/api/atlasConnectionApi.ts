import {
    atlasBaseApi,
    ATLAS_CACHE,
} from "../../common/api/atlasBaseApi";

import {
    ATLAS_ENDPOINTS,
} from "../../common/constants/atlas.endpoints";

import {
    ATLAS_TAGS,
} from "../../common/constants/atlas.tags";

import type {
    AtlasUUID,
    AtlasDeleteResponse,
} from "../../common/types/atlas.common.types";

import type {
    AtlasConnectionResponse,
    AtlasCreateConnectionArgs,
    AtlasUpdateConnectionArgs,
    AtlasConnectionTestResponse,
} from "../types/atlasConnection.types";


const ENDPOINTS = ATLAS_ENDPOINTS.CONNECTIONS;


export const atlasConnectionApi =
    atlasBaseApi.injectEndpoints({

        endpoints: (builder) => ({


            // ==========================================
            // GET CLUSTER CONNECTIONS
            // ==========================================

            getAtlasConnections: builder.query<
                AtlasConnectionResponse[],
                AtlasUUID
            >({

                query: (clusterId) =>
                    ENDPOINTS.LIST(clusterId),

                providesTags: (
                    result,
                    _error,
                    clusterId
                ) => [

                        {
                            type: ATLAS_TAGS.CONNECTION,
                            id: `CLUSTER-${clusterId}`,
                        },

                        ...(result ?? []).map(
                            (connection) => ({

                                type: ATLAS_TAGS.CONNECTION,

                                id: connection.id,

                            })
                        ),

                    ],

            }),


            // ==========================================
            // GET CONNECTION
            // ==========================================

            getAtlasConnection: builder.query<
                AtlasConnectionResponse,
                AtlasUUID
            >({

                query: (connectionId) =>
                    ENDPOINTS.DETAILS(connectionId),

                providesTags: (
                    _result,
                    _error,
                    connectionId
                ) => [

                        {
                            type: ATLAS_TAGS.CONNECTION,
                            id: connectionId,
                        },

                    ],

            }),


            // ==========================================
            // CREATE CONNECTION
            // ==========================================

            createAtlasConnection: builder.mutation<
                AtlasConnectionResponse,
                AtlasCreateConnectionArgs
            >({

                query: ({ clusterId, request }) => ({

                    url: ENDPOINTS.CREATE(clusterId),

                    method: "POST",

                    body: request,

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.CONNECTION_WITH_SUMMARIES,
                ],

            }),


            // ==========================================
            // UPDATE CONNECTION
            // ==========================================

            updateAtlasConnection: builder.mutation<
                AtlasConnectionResponse,
                AtlasUpdateConnectionArgs
            >({

                query: ({ connectionId, request }) => ({

                    url: ENDPOINTS.DETAILS(connectionId),

                    method: "PATCH",

                    body: request,

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.CONNECTION,
                ],

            }),


            // ==========================================
            // SET DEFAULT CONNECTION
            // ==========================================

            setDefaultAtlasConnection: builder.mutation<
                AtlasConnectionResponse,
                AtlasUUID
            >({

                query: (connectionId) => ({

                    url: ENDPOINTS.SET_DEFAULT(connectionId),

                    method: "PUT",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.CONNECTION,
                ],

            }),


            // ==========================================
            // DELETE CONNECTION
            // ==========================================

            deleteAtlasConnection: builder.mutation<
                AtlasDeleteResponse,
                AtlasUUID
            >({

                query: (connectionId) => ({

                    url: ENDPOINTS.DETAILS(connectionId),

                    method: "DELETE",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.CONNECTION_WITH_SUMMARIES,
                ],

            }),


            // ==========================================
            // TEST CONNECTION
            // ==========================================

            testAtlasConnection: builder.mutation<
                AtlasConnectionTestResponse,
                AtlasUUID
            >({

                query: (connectionId) => ({

                    url: ENDPOINTS.TEST(connectionId),

                    method: "POST",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.CONNECTION,
                ],

            }),


            // ==========================================
            // TEST DEFAULT CONNECTION
            // ==========================================

            testDefaultAtlasConnection: builder.mutation<
                AtlasConnectionTestResponse,
                AtlasUUID
            >({

                query: (clusterId) => ({

                    url: ENDPOINTS.TEST_DEFAULT(clusterId),

                    method: "POST",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.CONNECTION,
                ],

            }),

        }),

        overrideExisting: false,

    });


// ==================================================
// GENERATED HOOKS
// ==================================================

export const {

    useGetAtlasConnectionsQuery,

    useLazyGetAtlasConnectionsQuery,

    useGetAtlasConnectionQuery,

    useCreateAtlasConnectionMutation,

    useUpdateAtlasConnectionMutation,

    useSetDefaultAtlasConnectionMutation,

    useDeleteAtlasConnectionMutation,

    useTestAtlasConnectionMutation,

    useTestDefaultAtlasConnectionMutation,

} = atlasConnectionApi;