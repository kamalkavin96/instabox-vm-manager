import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    AIVEN_HIERARCHY_TAGS,
} from "../../api/aivenApiTags";

import type {
    AivenOrganization,
    AivenOrganizationSyncRequest,
    AivenOrganizationSyncResponse,
    AivenOrganizationDeleteResponse,
} from "../types/aivenOrganization.types";


const ORGANIZATION_PATH = "aiven/organizations";


function organizationPath(organizationId: string): string {

    return `${ORGANIZATION_PATH}/${encodeURIComponent(organizationId)}`;

}


export const aivenOrganizationApi = aivenApi.injectEndpoints({

    endpoints: (builder) => ({

        // GET ALL ORGANIZATIONS

        getAivenOrganizations:
            builder.query<AivenOrganization[], void>({

                query: () => ORGANIZATION_PATH,

                providesTags: [
                    AIVEN_API_TAGS.ORGANIZATION,
                ],

            }),


        // GET ORGANIZATION DETAILS

        getAivenOrganization:
            builder.query<AivenOrganization, string>({

                query: (organizationId) =>
                    organizationPath(organizationId),

                providesTags: [
                    AIVEN_API_TAGS.ORGANIZATION,
                ],

            }),


        // COUNT ORGANIZATIONS

        getAivenOrganizationCount:
            builder.query<number, void>({

                query: () => `${ORGANIZATION_PATH}/count`,

                providesTags: [
                    AIVEN_API_TAGS.ORGANIZATION,
                ],

            }),


        // SYNC ORGANIZATION

        syncAivenOrganization:
            builder.mutation<
                AivenOrganizationSyncResponse,
                AivenOrganizationSyncRequest
            >({

                query: ({ organizationId, userId }) => ({

                    url: `${organizationPath(organizationId)}/sync`,

                    method: "POST",

                    params: userId
                        ? { userId }
                        : undefined,

                }),

                invalidatesTags: (result) =>

                    result?.status === "SUCCESS"

                        ? [

                            AIVEN_API_TAGS.ORGANIZATION,

                            AIVEN_API_TAGS.PROJECT,

                            AIVEN_API_TAGS.SERVICE,

                        ]

                        : [],

            }),


        // DELETE ORGANIZATION

        deleteAivenOrganization:
            builder.mutation<
                AivenOrganizationDeleteResponse,
                string
            >({

                query: (organizationId) => ({

                    url: organizationPath(organizationId),

                    method: "DELETE",

                }),

                invalidatesTags: (_result, error) =>

                    error
                        ? []
                        : AIVEN_HIERARCHY_TAGS,

            }),

    }),

    overrideExisting: false,

});


export const {

    useGetAivenOrganizationsQuery,

    useGetAivenOrganizationQuery,

    useGetAivenOrganizationCountQuery,

    useSyncAivenOrganizationMutation,

    useDeleteAivenOrganizationMutation,

} = aivenOrganizationApi;