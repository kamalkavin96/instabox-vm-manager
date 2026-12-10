import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    aivenTags,
} from "../../api/aivenApiTags";

import {
    aivenServicePaths as paths,
} from "./aivenServicePaths";

import type {
    AivenService,
    AivenServiceAccess,
    AivenServiceListArgs,
    AivenServiceProjectScope,
    AivenServiceProjectCredentialScope,
    AivenServiceIdentity,
    AivenLiveServiceArgs,
    AivenServiceCreateArgs,
    AivenServiceUpdateArgs,
    AivenServiceConfirmationArgs,
    AivenServiceLocalSettingsArgs,
    AivenServiceMessageResponse,
} from "../types/aivenService.types";


const TAG = AIVEN_API_TAGS.SERVICE;


// Cache tags

function projectListTag(
    args: AivenServiceProjectScope,
) {

    return aivenTags.scopedList(
        TAG,
        [
            "project",
            args.organizationId,
            args.projectId,
        ],
    );
}


function organizationListTag(
    organizationId: string,
) {

    return aivenTags.scopedList(
        TAG,
        ["organization", organizationId],
    );
}


function identityTag(
    args: AivenServiceIdentity,
) {

    return aivenTags.scopedResource(
        TAG,
        [
            "identity",
            args.organizationId,
            args.projectId,
        ],
        args.serviceName,
    );
}


function serviceTags(service: AivenService) {

    return [
        aivenTags.resource(TAG, service.id),
        identityTag(service),
    ];
}


function listTags(
    services?: AivenService[],
) {

    return [
        aivenTags.list(TAG),

        ...(services ?? []).flatMap(
            serviceTags,
        ),
    ];
}


function mutationTags(
    args: AivenServiceProjectScope,
    serviceName?: string,
    result?: AivenService,
) {

    return [

        aivenTags.list(TAG),

        projectListTag(args),

        organizationListTag(
            args.organizationId,
        ),

        ...(serviceName
            ? [
                identityTag({
                    organizationId:
                        args.organizationId,

                    projectId:
                        args.projectId,

                    serviceName,
                }),
            ]
            : []),

        ...(result
            ? serviceTags(result)
            : []),

    ];
}


export const aivenServiceApi =
    aivenApi.injectEndpoints({

        endpoints: (builder) => ({

            // 1. All local services

            getAivenServices:
                builder.query<
                    AivenService[],
                    AivenServiceListArgs | void
                >({

                    query: (args) => ({

                        url: paths.list,

                        params: args?.serviceType
                            ? {
                                serviceType:
                                    args.serviceType,
                            }
                            : undefined,

                    }),

                    providesTags: (result) =>
                        listTags(result),

                }),


            // 2. Local service details

            getAivenLocalService:
                builder.query<
                    AivenService,
                    number
                >({

                    query: paths.details,

                    providesTags: (
                        result,
                        _error,
                        serviceId,
                    ) => [

                            aivenTags.resource(
                                TAG,
                                serviceId,
                            ),

                            ...(result
                                ? [
                                    identityTag(result),
                                ]
                                : []),

                        ],

                }),


            // 3. Project services

            getAivenProjectServices:
                builder.query<
                    AivenService[],
                    AivenServiceProjectScope
                >({

                    query: paths.byProject,

                    providesTags: (
                        result,
                        _error,
                        args,
                    ) => [

                            projectListTag(args),

                            ...listTags(result),

                        ],

                }),


            // 4. Organization services

            getAivenOrganizationServices:
                builder.query<
                    AivenService[],
                    string
                >({

                    query: paths.byOrganization,

                    providesTags: (
                        result,
                        _error,
                        organizationId,
                    ) => [

                            organizationListTag(
                                organizationId,
                            ),

                            ...listTags(result),

                        ],

                }),


            // 5. Credential services

            getAivenCredentialServices:
                builder.query<
                    AivenService[],
                    number
                >({

                    query: paths.byCredential,

                    providesTags: (
                        result,
                        _error,
                        credentialId,
                    ) => [

                            aivenTags.credentialList(
                                TAG,
                                credentialId,
                            ),

                            ...listTags(result),

                        ],

                }),


            // 6. Credential access details

            getAivenServiceAccess:
                builder.query<
                    AivenServiceAccess[],
                    number
                >({

                    query: paths.access,

                    providesTags: (
                        _result,
                        _error,
                        serviceId,
                    ) => [

                            aivenTags.list(TAG),

                            aivenTags.resource(
                                TAG,
                                serviceId,
                            ),

                        ],

                }),


            // 7. Live service details

            getAivenService:
                builder.query<
                    AivenService,
                    AivenLiveServiceArgs
                >({

                    query: paths.liveDetails,

                    providesTags: (
                        result,
                        _error,
                        args,
                    ) => [

                            aivenTags.list(TAG),

                            identityTag(args),

                            ...(result
                                ? serviceTags(result)
                                : []),

                        ],

                }),


            // 8. Synchronize project services

            syncAivenServices:
                builder.mutation<
                    AivenService[],
                    AivenServiceProjectCredentialScope
                >({

                    query: (args) => ({

                        url: paths.sync(args),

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

                                ...(result ?? []).flatMap(
                                    serviceTags,
                                ),

                            ],

                }),


            // 9. Create service

            createAivenService:
                builder.mutation<
                    AivenService,
                    AivenServiceCreateArgs
                >({

                    query: (args) => ({

                        url: paths.create(args),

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
                                args.request.service_name,
                                result,
                            ),

                }),


            // 10. Update service

            updateAivenService:
                builder.mutation<
                    AivenService,
                    AivenServiceUpdateArgs
                >({

                    query: (args) => ({

                        url: paths.update(args),

                        method: "PATCH",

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
                                args.serviceName,
                                result,
                            ),

                }),


            // 11. Power on

            powerOnAivenService:
                builder.mutation<
                    AivenService,
                    AivenLiveServiceArgs
                >({

                    query: (args) => ({

                        url: paths.powerOn(args),

                        method: "POST",

                    }),

                    invalidatesTags: (
                        result,
                        error,
                        args,
                    ) => error
                            ? []
                            : mutationTags(
                                args,
                                args.serviceName,
                                result,
                            ),

                }),


            // 12. Power off

            powerOffAivenService:
                builder.mutation<
                    AivenService,
                    AivenServiceConfirmationArgs
                >({

                    query: (args) => ({

                        url: paths.powerOff(args),

                        method: "POST",

                        params: {
                            confirmation:
                                args.confirmation,
                        },

                    }),

                    invalidatesTags: (
                        result,
                        error,
                        args,
                    ) => error
                            ? []
                            : mutationTags(
                                args,
                                args.serviceName,
                                result,
                            ),

                }),


            // 13. Delete service

            deleteAivenService:
                builder.mutation<
                    AivenServiceMessageResponse,
                    AivenServiceConfirmationArgs
                >({

                    query: (args) => ({

                        url: paths.delete(args),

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
                                args.serviceName,
                            ),

                }),


            // 14. Update local settings

            updateAivenServiceLocalSettings:
                builder.mutation<
                    AivenService,
                    AivenServiceLocalSettingsArgs
                >({

                    query: (args) => ({

                        url: paths.settings(args),

                        method: "PATCH",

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
                                args.serviceName,
                                result,
                            ),

                }),

        }),

        overrideExisting: false,

    });


export const {

    useGetAivenServicesQuery,

    useGetAivenLocalServiceQuery,

    useGetAivenProjectServicesQuery,

    useGetAivenOrganizationServicesQuery,

    useGetAivenCredentialServicesQuery,

    useGetAivenServiceAccessQuery,

    useGetAivenServiceQuery,

    useLazyGetAivenServiceQuery,

    useSyncAivenServicesMutation,

    useCreateAivenServiceMutation,

    useUpdateAivenServiceMutation,

    usePowerOnAivenServiceMutation,

    usePowerOffAivenServiceMutation,

    useDeleteAivenServiceMutation,

    useUpdateAivenServiceLocalSettingsMutation,

} = aivenServiceApi;