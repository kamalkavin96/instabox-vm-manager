import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    AIVEN_HIERARCHY_TAGS,
} from "../../api/aivenApiTags";

import type {
    AivenService,
    AivenServiceIdentity,
    AivenServiceDeleteResponse,
} from "../types/aivenService.types";


const SERVICE_PATH = "aiven/services";


function projectServicesPath(projectId: string): string {

    return `aiven/projects/${encodeURIComponent(projectId)}/services`;
}


function servicePath({
    projectId,
    serviceName,
}: AivenServiceIdentity): string {

    return `${projectServicesPath(projectId)}/${encodeURIComponent(serviceName)}`;
}

export interface AccountOrganizationMapping {
    userId: string;
    organizationId: string;
}


export const aivenServiceApi = aivenApi.injectEndpoints({

    endpoints: (builder) => ({

        // GET ALL SERVICES

        getAivenServices: builder.query<AivenService[], void>({

            query: () => SERVICE_PATH,

            providesTags: [AIVEN_API_TAGS.SERVICE],
        }),


        // GET SERVICE DETAILS

        getAivenService: builder.query<
            AivenService,
            AivenServiceIdentity
        >({

            query: servicePath,

            providesTags: [AIVEN_API_TAGS.SERVICE],
        }),


        // GET SERVICES BY PROJECT

        getAivenServicesByProject:
            builder.query<AivenService[], string>({

                query: projectServicesPath,

                providesTags: [AIVEN_API_TAGS.SERVICE],
            }),


        // GET SERVICES BY ORGANIZATION

        getAivenServicesByOrganization:
            builder.query<AivenService[], string>({

                query: (organizationId) =>
                    `aiven/organizations/${encodeURIComponent(organizationId)}/services`,

                providesTags: [AIVEN_API_TAGS.SERVICE],
            }),


        // COUNT SERVICES

        getAivenServiceCount: builder.query<number, void>({

            query: () => `${SERVICE_PATH}/count`,

            providesTags: [AIVEN_API_TAGS.SERVICE],
        }),


        // DELETE SERVICE

        deleteAivenService: builder.mutation<
            AivenServiceDeleteResponse,
            AivenServiceIdentity
        >({

            query: (identity) => ({

                url: servicePath(identity),

                method: "DELETE",
            }),

            invalidatesTags: (_result, error) =>
                error ? [] : AIVEN_HIERARCHY_TAGS,
        }),

        getAivenAccountOrganizationMappings: builder.query<
            AccountOrganizationMapping[],
            void
        >({
            query: () => "aiven/accounts/organization-mappings",
            providesTags: [
                AIVEN_API_TAGS.ACCOUNT,
                AIVEN_API_TAGS.ORGANIZATION,
            ],
        }),

    }),

    overrideExisting: false,
});


export const {

    useGetAivenServicesQuery,
    useGetAivenServiceQuery,
    useGetAivenServicesByProjectQuery,
    useGetAivenServicesByOrganizationQuery,
    useGetAivenServiceCountQuery,
    useDeleteAivenServiceMutation,
    useGetAivenAccountOrganizationMappingsQuery,

} = aivenServiceApi;