import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    AIVEN_HIERARCHY_TAGS,
} from "../../api/aivenApiTags";

import type {
    AivenProject,
    AivenProjectSyncRequest,
    AivenProjectSyncResponse,
    AivenProjectDeleteResponse,
} from "../types/aivenProject.types";


const PROJECT_PATH = "aiven/projects";


function projectPath(projectId: string): string {
    return `${PROJECT_PATH}/${encodeURIComponent(projectId)}`;
}


export const aivenProjectApi = aivenApi.injectEndpoints({

    endpoints: (builder) => ({

        // GET ALL PROJECTS

        getAivenProjects: builder.query<AivenProject[], void>({

            query: () => PROJECT_PATH,

            providesTags: [AIVEN_API_TAGS.PROJECT],
        }),


        // GET PROJECT DETAILS

        getAivenProject: builder.query<AivenProject, string>({

            query: (projectId) => projectPath(projectId),

            providesTags: [AIVEN_API_TAGS.PROJECT],
        }),


        // GET PROJECTS BY ORGANIZATION

        getAivenProjectsByOrganization:
            builder.query<AivenProject[], string>({

                query: (organizationId) =>
                    `${PROJECT_PATH}/organization/`
                    + encodeURIComponent(organizationId),

                providesTags: [AIVEN_API_TAGS.PROJECT],
            }),


        // COUNT PROJECTS

        getAivenProjectCount: builder.query<number, void>({

            query: () => `${PROJECT_PATH}/count`,

            providesTags: [AIVEN_API_TAGS.PROJECT],
        }),


        // SYNC PROJECT

        syncAivenProject: builder.mutation<
            AivenProjectSyncResponse,
            AivenProjectSyncRequest
        >({

            query: ({ projectId, userId }) => ({

                url: `${projectPath(projectId)}/sync`,

                method: "POST",

                params: userId ? { userId } : undefined,
            }),

            invalidatesTags: (result) =>
                result?.status === "SUCCESS"
                    ? [
                        AIVEN_API_TAGS.PROJECT,
                        AIVEN_API_TAGS.SERVICE,
                    ]
                    : [],
        }),


        // DELETE PROJECT

        deleteAivenProject: builder.mutation<
            AivenProjectDeleteResponse,
            string
        >({

            query: (projectId) => ({

                url: projectPath(projectId),

                method: "DELETE",
            }),

            invalidatesTags: (_result, error) =>
                error ? [] : AIVEN_HIERARCHY_TAGS,
        }),

    }),

    overrideExisting: false,
});


export const {

    useGetAivenProjectsQuery,

    useGetAivenProjectQuery,

    useGetAivenProjectsByOrganizationQuery,

    useGetAivenProjectCountQuery,

    useSyncAivenProjectMutation,

    useDeleteAivenProjectMutation,

} = aivenProjectApi;