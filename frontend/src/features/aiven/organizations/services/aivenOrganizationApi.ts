import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    aivenTags,
} from "../../api/aivenApiTags";

import {
    aivenApiPaths,
} from "../../api/aivenApiPaths";

import type {
    AivenOrganization,
    AivenOrganizationAccess,
    AivenOrganizationScope,
    AivenOrganizationCreateArgs,
    AivenOrganizationUpdateArgs,
    AivenOrganizationProjectsArgs,
    AivenOrganizationProject,
} from "../types/aivenOrganization.types";


const TAG = AIVEN_API_TAGS.ORGANIZATION;

const PROJECT_TAG = AIVEN_API_TAGS.PROJECT;

const paths = aivenApiPaths.organizations;


function mutationTags(
    credentialId: number,
    organizationId: string,
) {

    return [

        aivenTags.list(TAG),

        aivenTags.resource(
            TAG,
            organizationId,
        ),

        aivenTags.credentialList(
            TAG,
            credentialId,
        ),

        aivenTags.credentialResource(
            TAG,
            credentialId,
            organizationId,
        ),

    ];

}


export const aivenOrganizationApi =
    aivenApi.injectEndpoints({

        endpoints: (builder) => ({

            // Local organizations

            getAivenOrganizations:
                builder.query<AivenOrganization[], void>({

                    query: () => paths.list,

                    providesTags: (result) => [

                        aivenTags.list(TAG),

                        ...(result ?? []).map(
                            (organization) =>
                                aivenTags.resource(
                                    TAG,
                                    organization.organizationId,
                                ),
                        ),

                    ],

                }),


            // Live organizations

            getAivenOrganizationsByCredential:
                builder.query<AivenOrganization[], number>({

                    query: (credentialId) =>
                        paths.byCredential(credentialId),

                    providesTags: (
                        result,
                        _error,
                        credentialId,
                    ) => [

                            aivenTags.credentialList(
                                TAG,
                                credentialId,
                            ),

                            ...(result ?? []).flatMap(
                                (organization) => [

                                    aivenTags.resource(
                                        TAG,
                                        organization.organizationId,
                                    ),

                                    aivenTags.credentialResource(
                                        TAG,
                                        credentialId,
                                        organization.organizationId,
                                    ),

                                ],
                            ),

                        ],

                }),


            // Organization details

            getAivenOrganization:
                builder.query<
                    AivenOrganization,
                    AivenOrganizationScope
                >({

                    query: ({
                        credentialId,
                        organizationId,
                    }) =>
                        paths.details(
                            credentialId,
                            organizationId,
                        ),

                    providesTags: (
                        _result,
                        _error,
                        {
                            credentialId,
                            organizationId,
                        },
                    ) => [

                            aivenTags.resource(
                                TAG,
                                organizationId,
                            ),

                            aivenTags.credentialResource(
                                TAG,
                                credentialId,
                                organizationId,
                            ),

                        ],

                }),


            // Organization access

            getAivenOrganizationAccess:
                builder.query<
                    AivenOrganizationAccess[],
                    string
                >({

                    query: (organizationId) =>
                        paths.access(organizationId),

                    providesTags: (
                        _result,
                        _error,
                        organizationId,
                    ) => [

                            aivenTags.list(TAG),

                            aivenTags.resource(
                                TAG,
                                organizationId,
                            ),

                        ],

                }),


            // Create organization

            createAivenOrganization:
                builder.mutation<
                    AivenOrganization,
                    AivenOrganizationCreateArgs
                >({

                    query: ({
                        credentialId,
                        request,
                    }) => ({

                        url: paths.byCredential(
                            credentialId,
                        ),

                        method: "POST",

                        body: request,

                    }),

                    invalidatesTags: (
                        result,
                        error,
                        { credentialId },
                    ) =>

                        error || !result

                            ? []

                            : mutationTags(
                                credentialId,
                                result.organizationId,
                            ),

                }),


            // Update organization

            updateAivenOrganization:
                builder.mutation<
                    AivenOrganization,
                    AivenOrganizationUpdateArgs
                >({

                    query: ({
                        credentialId,
                        organizationId,
                        request,
                    }) => ({

                        url: paths.details(
                            credentialId,
                            organizationId,
                        ),

                        method: "PATCH",

                        body: request,

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        {
                            credentialId,
                            organizationId,
                        },
                    ) =>

                        error

                            ? []

                            : mutationTags(
                                credentialId,
                                organizationId,
                            ),

                }),


            // Synchronize organizations

            syncAivenOrganizations:
                builder.mutation<
                    AivenOrganization[],
                    number
                >({

                    query: (credentialId) => ({

                        url: paths.sync(credentialId),

                        method: "POST",

                    }),

                    invalidatesTags: (
                        result,
                        error,
                        credentialId,
                    ) =>

                        error

                            ? []

                            : [

                                aivenTags.list(TAG),

                                aivenTags.credentialList(
                                    TAG,
                                    credentialId,
                                ),

                                ...(result ?? []).map(
                                    (organization) =>
                                        aivenTags.resource(
                                            TAG,
                                            organization.organizationId,
                                        ),
                                ),

                            ],

                }),


            // Live organization projects

            getAivenOrganizationProjects:
                builder.query<
                    AivenOrganizationProject[],
                    AivenOrganizationProjectsArgs
                >({

                    query: ({
                        credentialId,
                        organizationId,
                        billingGroupId,
                    }) => ({

                        url:
                            paths.details(
                                credentialId,
                                organizationId,
                            ) + "/projects",

                        params: billingGroupId

                            ? { billingGroupId }

                            : undefined,

                    }),

                    providesTags: (
                        result,
                        _error,
                        {
                            credentialId,
                            organizationId,
                        },
                    ) => [

                            aivenTags.scopedList(
                                PROJECT_TAG,
                                [
                                    credentialId,
                                    organizationId,
                                ],
                            ),

                            ...(result ?? []).map(
                                (project) =>
                                    aivenTags.scopedResource(
                                        PROJECT_TAG,
                                        [
                                            credentialId,
                                            organizationId,
                                        ],
                                        project.project_id,
                                    ),
                            ),

                        ],

                }),

        }),

        overrideExisting: false,

    });


export const {

    useGetAivenOrganizationsQuery,

    useGetAivenOrganizationsByCredentialQuery,

    useGetAivenOrganizationQuery,

    useGetAivenOrganizationAccessQuery,

    useCreateAivenOrganizationMutation,

    useUpdateAivenOrganizationMutation,

    useSyncAivenOrganizationsMutation,

    useGetAivenOrganizationProjectsQuery,

} = aivenOrganizationApi;