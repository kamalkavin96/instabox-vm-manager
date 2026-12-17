import { trackAtlasDeletion } from "../../common/utils/atlasDelete.utils";

import { trackAtlasSynchronization } from "../../common/utils/atlasSyncResult.utils";

import {
    atlasBaseApi,
    atlasQueryParams,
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
    AtlasClusterSyncResult,
} from "../../common/types/atlas.sync.types";

import type {
    AtlasClusterResponse,
    AtlasClusterListParams,
    AtlasClusterPageResponse,
    AtlasClusterSummaryResponse,
    AtlasClusterScope,
} from "../types/atlasCluster.types";


const ENDPOINTS = ATLAS_ENDPOINTS.CLUSTERS;


export const atlasClusterApi =
    atlasBaseApi.injectEndpoints({

        endpoints: (builder) => ({


            // ==========================================
            // GET CLUSTERS
            // ==========================================

            getAtlasClusters: builder.query<
                AtlasClusterPageResponse,
                AtlasClusterListParams | void
            >({

                query: (params) => ({

                    url: ENDPOINTS.LIST,

                    params: atlasQueryParams(params),

                }),

                providesTags: (result) => [

                    {
                        type: ATLAS_TAGS.CLUSTER,
                        id: "LIST",
                    },

                    ...(result?.content ?? []).map(
                        (cluster) => ({

                            type: ATLAS_TAGS.CLUSTER,

                            id: cluster.id,

                        })
                    ),

                ],

            }),


            // ==========================================
            // GET CLUSTER
            // ==========================================

            getAtlasCluster: builder.query<
                AtlasClusterResponse,
                AtlasUUID
            >({

                query: (clusterId) =>
                    ENDPOINTS.DETAILS(clusterId),

                providesTags: (_result, _error, clusterId) => [

                    {
                        type: ATLAS_TAGS.CLUSTER,
                        id: clusterId,
                    },

                ],

            }),


            // ==========================================
            // GET CLUSTERS SUMMARY
            // ==========================================

            getAtlasClustersSummary: builder.query<
                AtlasClusterSummaryResponse,
                AtlasClusterScope | void
            >({

                query: (scope) => ({

                    url: ENDPOINTS.SUMMARY,

                    params: atlasQueryParams(scope),

                }),

                providesTags: [
                    ATLAS_TAGS.CLUSTER_SUMMARY,
                ],

            }),


            // ==========================================
            // GET CLUSTER SUMMARY
            // ==========================================

            getAtlasClusterSummary: builder.query<
                AtlasClusterSummaryResponse,
                AtlasUUID
            >({

                query: (clusterId) =>
                    ENDPOINTS.CLUSTER_SUMMARY(clusterId),

                providesTags: (_result, _error, clusterId) => [

                    {
                        type: ATLAS_TAGS.CLUSTER_SUMMARY,
                        id: clusterId,
                    },

                ],

            }),


            // ==========================================
            // SYNC CLUSTER
            // ==========================================

            syncAtlasCluster: builder.mutation<
                AtlasClusterSyncResult,
                AtlasUUID
            >({
            // ATLAS_SYNC_TRACKER:syncAtlasCluster
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasSynchronization(
                    "CLUSTER",
                    "Synchronize Cluster",
                    requestId,
                    queryFulfilled,
                );

            },


                query: (clusterId) => ({

                    url: ENDPOINTS.SYNC(clusterId),

                    method: "POST",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.CLUSTER,
                ],

            }),


            // ==========================================
            // SYNC ALL CLUSTERS
            // ==========================================

            syncAllAtlasClusters: builder.mutation<
                AtlasClusterSyncResult,
                AtlasClusterScope | void
            >({
            // ATLAS_SYNC_TRACKER:syncAllAtlasClusters
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasSynchronization(
                    "CLUSTER",
                    "Synchronize Clusters",
                    requestId,
                    queryFulfilled,
                );

            },


                query: (scope) => ({

                    url: ENDPOINTS.SYNC_ALL,

                    method: "POST",

                    params: atlasQueryParams(scope),

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.CLUSTER,
                ],

            }),


            // ==========================================
            // DELETE LOCAL CLUSTER
            // ==========================================

            deleteAtlasCluster: builder.mutation<
                AtlasDeleteResponse,
                AtlasUUID
            >({
            // ATLAS_DELETE_TRACKER:deleteAtlasCluster
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasDeletion(
                    "CLUSTER",
                    requestId,
                    queryFulfilled,
                );

            },


                query: (clusterId) => ({

                    url: ENDPOINTS.DETAILS(clusterId),

                    method: "DELETE",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.CLUSTER,
                ],

            }),

        }),

        overrideExisting: false,

    });


// ==================================================
// GENERATED HOOKS
// ==================================================

export const {

    useGetAtlasClustersQuery,

    useLazyGetAtlasClustersQuery,

    useGetAtlasClusterQuery,

    useGetAtlasClustersSummaryQuery,

    useGetAtlasClusterSummaryQuery,

    useSyncAtlasClusterMutation,

    useSyncAllAtlasClustersMutation,

    useDeleteAtlasClusterMutation,

} = atlasClusterApi;
