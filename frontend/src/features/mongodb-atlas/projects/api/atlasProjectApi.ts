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
    AtlasProjectSyncResult,
} from "../../common/types/atlas.sync.types";

import type {
    AtlasProjectResponse,
    AtlasProjectListParams,
    AtlasProjectPageResponse,
    AtlasProjectSummaryResponse,
    AtlasProjectScope,
} from "../types/atlasProject.types";


const ENDPOINTS = ATLAS_ENDPOINTS.PROJECTS;


export const atlasProjectApi =
    atlasBaseApi.injectEndpoints({

        endpoints: (builder) => ({


            // ==========================================
            // GET PROJECTS
            // ==========================================

            getAtlasProjects: builder.query<
                AtlasProjectPageResponse,
                AtlasProjectListParams | void
            >({

                query: (params) => ({

                    url: ENDPOINTS.LIST,

                    params: atlasQueryParams(params),

                }),

                providesTags: (result) => [

                    {
                        type: ATLAS_TAGS.PROJECT,
                        id: "LIST",
                    },

                    ...(result?.content ?? []).map(
                        (project) => ({

                            type: ATLAS_TAGS.PROJECT,

                            id: project.id,

                        })
                    ),

                ],

            }),


            // ==========================================
            // GET PROJECT
            // ==========================================

            getAtlasProject: builder.query<
                AtlasProjectResponse,
                AtlasUUID
            >({

                query: (projectId) =>
                    ENDPOINTS.DETAILS(projectId),

                providesTags: (_result, _error, projectId) => [

                    {
                        type: ATLAS_TAGS.PROJECT,
                        id: projectId,
                    },

                ],

            }),


            // ==========================================
            // GET PROJECTS SUMMARY
            // ==========================================

            getAtlasProjectsSummary: builder.query<
                AtlasProjectSummaryResponse,
                AtlasProjectScope | void
            >({

                query: (scope) => ({

                    url: ENDPOINTS.SUMMARY,

                    params: atlasQueryParams(scope),

                }),

                providesTags: [
                    ATLAS_TAGS.PROJECT_SUMMARY,
                ],

            }),


            // ==========================================
            // GET PROJECT SUMMARY
            // ==========================================

            getAtlasProjectSummary: builder.query<
                AtlasProjectSummaryResponse,
                AtlasUUID
            >({

                query: (projectId) =>
                    ENDPOINTS.PROJECT_SUMMARY(projectId),

                providesTags: (_result, _error, projectId) => [

                    {
                        type: ATLAS_TAGS.PROJECT_SUMMARY,
                        id: projectId,
                    },

                ],

            }),


            // ==========================================
            // SYNC PROJECT
            // ==========================================

            syncAtlasProject: builder.mutation<
                AtlasProjectSyncResult,
                AtlasUUID
            >({
            // ATLAS_SYNC_TRACKER:syncAtlasProject
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasSynchronization(
                    "PROJECT",
                    "Synchronize Project",
                    requestId,
                    queryFulfilled,
                );

            },


                query: (projectId) => ({

                    url: ENDPOINTS.SYNC(projectId),

                    method: "POST",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.PROJECT,
                ],

            }),


            // ==========================================
            // SYNC ALL PROJECTS
            // ==========================================

            syncAllAtlasProjects: builder.mutation<
                AtlasProjectSyncResult,
                AtlasProjectScope | void
            >({
            // ATLAS_SYNC_TRACKER:syncAllAtlasProjects
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasSynchronization(
                    "PROJECT",
                    "Synchronize Projects",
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
                    ...ATLAS_CACHE.PROJECT,
                ],

            }),


            // ==========================================
            // DELETE LOCAL PROJECT
            // ==========================================

            deleteAtlasProject: builder.mutation<
                AtlasDeleteResponse,
                AtlasUUID
            >({
            // ATLAS_DELETE_TRACKER:deleteAtlasProject
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasDeletion(
                    "PROJECT",
                    requestId,
                    queryFulfilled,
                );

            },


                query: (projectId) => ({

                    url: ENDPOINTS.DETAILS(projectId),

                    method: "DELETE",

                }),

                invalidatesTags: [
                    ...ATLAS_CACHE.PROJECT,
                ],

            }),

        }),

        overrideExisting: false,

    });


// ==================================================
// GENERATED HOOKS
// ==================================================

export const {

    useGetAtlasProjectsQuery,

    useLazyGetAtlasProjectsQuery,

    useGetAtlasProjectQuery,

    useGetAtlasProjectsSummaryQuery,

    useGetAtlasProjectSummaryQuery,

    useSyncAtlasProjectMutation,

    useSyncAllAtlasProjectsMutation,

    useDeleteAtlasProjectMutation,

} = atlasProjectApi;
