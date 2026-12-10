import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    aivenTags,
} from "../../api/aivenApiTags";

import type {
    AivenProject,
    AivenProjectScope,
    AivenProjectLocalArgs,
    AivenProjectArgs,
    AivenProjectCreateArgs,
    AivenProjectUpdateArgs,
    AivenProjectDeleteArgs,
} from "../types/aivenProject.types";


const TAG = AIVEN_API_TAGS.PROJECT;

const ROOT = "aiven";

const encode = encodeURIComponent;


function localProjectsPath(organizationId: string) {
    return `${ROOT}/organizations/${encode(organizationId)}/projects`;
}


function liveProjectsPath({
    credentialId,
    organizationId,
}: AivenProjectScope) {
    return `${ROOT}/credentials/${credentialId}/organizations/${encode(organizationId)}/projects`;
}


function liveProjectPath(args: AivenProjectArgs) {
    return `${liveProjectsPath(args)}/${encode(args.projectId)}`;
}


function organizationTag(organizationId: string) {
    return aivenTags.scopedList(
        TAG,
        [organizationId],
    );
}


function projectTag(
    organizationId: string,
    projectId: string,
) {
    return aivenTags.scopedResource(
        TAG,
        [organizationId],
        projectId,
    );
}


function liveListTag(args: AivenProjectScope) {
    return aivenTags.scopedList(
        TAG,
        [
            args.credentialId,
            args.organizationId,
        ],
    );
}


function mutationTags(
    args: AivenProjectScope,
    projectId?: string,
) {
    return [
        aivenTags.list(TAG),

        organizationTag(args.organizationId),

        liveListTag(args),

        ...(projectId
            ? [
                projectTag(
                    args.organizationId,
                    projectId,
                ),

                aivenTags.scopedResource(
                    TAG,
                    [
                        args.credentialId,
                        args.organizationId,
                    ],
                    projectId,
                ),
            ]
            : []),
    ];
}


export const aivenProjectApi =
    aivenApi.injectEndpoints({

        endpoints: (builder) => ({

            // All locally synchronized projects

            getAivenProjects:
                builder.query<AivenProject[], void>({

                    query: () => `${ROOT}/projects`,

                    providesTags: (result) => [
                        aivenTags.list(TAG),

                        ...(result ?? []).map(
                            (project) => projectTag(
                                project.organizationId,
                                project.projectId,
                            ),
                        ),
                    ],

                }),


            // Local projects by organization

            getAivenLocalOrganizationProjects:
                builder.query<AivenProject[], string>({

                    query: localProjectsPath,

                    providesTags: (
                        result,
                        _error,
                        organizationId,
                    ) => [
                            organizationTag(organizationId),

                            ...(result ?? []).map(
                                (project) => projectTag(
                                    organizationId,
                                    project.projectId,
                                ),
                            ),
                        ],

                }),


            // Local project details

            getAivenLocalProject:
                builder.query<
                    AivenProject,
                    AivenProjectLocalArgs
                >({

                    query: ({
                        organizationId,
                        projectId,
                    }) =>
                        `${localProjectsPath(organizationId)}/${encode(projectId)}`,

                    providesTags: (
                        _result,
                        _error,
                        args,
                    ) => [
                            organizationTag(
                                args.organizationId,
                            ),

                            projectTag(
                                args.organizationId,
                                args.projectId,
                            ),
                        ],

                }),


            // Live project details

            getAivenProject:
                builder.query<
                    AivenProject,
                    AivenProjectArgs
                >({

                    query: liveProjectPath,

                    providesTags: (
                        _result,
                        _error,
                        args,
                    ) => [
                            organizationTag(
                                args.organizationId,
                            ),

                            projectTag(
                                args.organizationId,
                                args.projectId,
                            ),

                            aivenTags.scopedResource(
                                TAG,
                                [
                                    args.credentialId,
                                    args.organizationId,
                                ],
                                args.projectId,
                            ),
                        ],

                }),


            // Create project

            createAivenProject:
                builder.mutation<
                    AivenProject,
                    AivenProjectCreateArgs
                >({

                    query: (args) => ({
                        url: liveProjectsPath(args),
                        method: "POST",
                        body: args.request,
                    }),

                    invalidatesTags: (
                        result,
                        error,
                        args,
                    ) => error
                            ? []
                            : mutationTags(
                                args,
                                result?.projectId,
                            ),

                }),


            // Update project

            updateAivenProject:
                builder.mutation<
                    AivenProject,
                    AivenProjectUpdateArgs
                >({

                    query: (args) => ({
                        url: liveProjectPath(args),
                        method: "PATCH",
                        body: args.request,
                    }),

                    invalidatesTags: (
                        result,
                        error,
                        args,
                    ) => error
                            ? []
                            : [
                                ...mutationTags(
                                    args,
                                    args.projectId,
                                ),

                                ...(result &&
                                    result.projectId !== args.projectId

                                    ? mutationTags(
                                        args,
                                        result.projectId,
                                    )

                                    : []),
                            ],

                }),


            // Delete project

            deleteAivenProject:
                builder.mutation<
                    void,
                    AivenProjectDeleteArgs
                >({

                    query: (args) => ({
                        url: liveProjectPath(args),
                        method: "DELETE",

                        params: {
                            confirmation:
                                args.confirmation,
                        },
                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error
                            ? []
                            : mutationTags(
                                args,
                                args.projectId,
                            ),

                }),


            // Synchronize projects

            syncAivenProjects:
                builder.mutation<
                    AivenProject[],
                    AivenProjectScope
                >({

                    query: (args) => ({
                        url: `${liveProjectsPath(args)}/sync`,
                        method: "POST",
                    }),

                    invalidatesTags: (
                        result,
                        error,
                        args,
                    ) => error
                            ? []
                            : [
                                ...mutationTags(args),

                                ...(result ?? []).map(
                                    (project) => projectTag(
                                        args.organizationId,
                                        project.projectId,
                                    ),
                                ),
                            ],

                }),

        }),

        overrideExisting: false,

    });


export const {
    useGetAivenProjectsQuery,
    useGetAivenLocalOrganizationProjectsQuery,
    useGetAivenLocalProjectQuery,
    useGetAivenProjectQuery,
    useCreateAivenProjectMutation,
    useUpdateAivenProjectMutation,
    useDeleteAivenProjectMutation,
    useSyncAivenProjectsMutation,
} = aivenProjectApi;