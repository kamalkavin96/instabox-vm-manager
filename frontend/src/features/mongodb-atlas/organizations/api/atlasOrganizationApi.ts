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
    AtlasOrganizationSyncResult,
} from "../../common/types/atlas.sync.types";

import type {
    AtlasOrganizationResponse,
    AtlasOrganizationListParams,
    AtlasOrganizationPageResponse,
    AtlasOrganizationSummaryResponse,
    AtlasOrganizationScope,
} from "../types/atlasOrganization.types";


const ENDPOINTS = ATLAS_ENDPOINTS.ORGANIZATIONS;


export const atlasOrganizationApi =
    atlasBaseApi.injectEndpoints({

        endpoints: (builder) => ({


            // ==========================================
            // GET ORGANIZATIONS
            // ==========================================

            getAtlasOrganizations: builder.query<
                AtlasOrganizationPageResponse,
                AtlasOrganizationListParams | void
            >({

                query: (params) => ({

                    url: ENDPOINTS.LIST,

                    params: atlasQueryParams(params),

                }),

                providesTags: (result) => [

                    {
                        type: ATLAS_TAGS.ORGANIZATION,
                        id: "LIST",
                    },

                    ...(result?.content ?? []).map(
                        (organization) => ({

                            type: ATLAS_TAGS.ORGANIZATION,

                            id: organization.id,

                        })
                    ),

                ],

            }),


            // ==========================================
            // GET ORGANIZATION
            // ==========================================

            getAtlasOrganization: builder.query<
                AtlasOrganizationResponse,
                AtlasUUID
            >({

                query: (organizationId) =>
                    ENDPOINTS.DETAILS(organizationId),

                providesTags: (
                    _result,
                    _error,
                    organizationId
                ) => [

                    {
                        type: ATLAS_TAGS.ORGANIZATION,
                        id: organizationId,
                    },

                ],

            }),


            // ==========================================
            // GET ORGANIZATIONS SUMMARY
            // ==========================================

            getAtlasOrganizationsSummary: builder.query<
                AtlasOrganizationSummaryResponse,
                AtlasOrganizationScope | void
            >({

                query: (scope) => ({

                    url: ENDPOINTS.SUMMARY,

                    params: atlasQueryParams(scope),

                }),

                providesTags: [
                    ATLAS_TAGS.ORGANIZATION_SUMMARY,
                ],

            }),


            // ==========================================
            // GET ORGANIZATION SUMMARY
            // ==========================================

            getAtlasOrganizationSummary: builder.query<
                AtlasOrganizationSummaryResponse,
                AtlasUUID
            >({

                query: (organizationId) =>
                    ENDPOINTS.ORGANIZATION_SUMMARY(
                        organizationId
                    ),

                providesTags: (
                    _result,
                    _error,
                    organizationId
                ) => [

                    {
                        type: ATLAS_TAGS.ORGANIZATION_SUMMARY,
                        id: organizationId,
                    },

                ],

            }),


            // ==========================================
            // SYNC ORGANIZATION
            // ==========================================

            syncAtlasOrganization: builder.mutation<
                AtlasOrganizationSyncResult,
                AtlasUUID
            >({
            // ATLAS_SYNC_TRACKER:syncAtlasOrganization
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasSynchronization(
                    "ORGANIZATION",
                    "Synchronize Organization",
                    requestId,
                    queryFulfilled,
                );

            },


                query: (organizationId) => ({

                    url: ENDPOINTS.SYNC(organizationId),

                    method: "POST",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.ORGANIZATION,
                ],

            }),


            // ==========================================
            // SYNC ALL ORGANIZATIONS
            // ==========================================

            syncAllAtlasOrganizations: builder.mutation<
                AtlasOrganizationSyncResult,
                AtlasOrganizationScope | void
            >({
            // ATLAS_SYNC_TRACKER:syncAllAtlasOrganizations
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasSynchronization(
                    "ORGANIZATION",
                    "Synchronize Organizations",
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
                    ...ATLAS_CACHE.ORGANIZATION,
                ],

            }),


            // ==========================================
            // DELETE LOCAL ORGANIZATION
            // ==========================================

            deleteAtlasOrganization: builder.mutation<
                AtlasDeleteResponse,
                AtlasUUID
            >({
            // ATLAS_DELETE_TRACKER:deleteAtlasOrganization
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasDeletion(
                    "ORGANIZATION",
                    requestId,
                    queryFulfilled,
                );

            },


                query: (organizationId) => ({

                    url: ENDPOINTS.DETAILS(organizationId),

                    method: "DELETE",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.ORGANIZATION,
                ],

            }),

        }),

        overrideExisting: false,

    });


// ==================================================
// GENERATED HOOKS
// ==================================================

export const {

    useGetAtlasOrganizationsQuery,

    useLazyGetAtlasOrganizationsQuery,

    useGetAtlasOrganizationQuery,

    useGetAtlasOrganizationsSummaryQuery,

    useGetAtlasOrganizationSummaryQuery,

    useSyncAtlasOrganizationMutation,

    useSyncAllAtlasOrganizationsMutation,

    useDeleteAtlasOrganizationMutation,

} = atlasOrganizationApi;
