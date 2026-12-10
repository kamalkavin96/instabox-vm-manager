import { aivenApi } from "../../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    aivenTags,
} from "../../../api/aivenApiTags";

import {
    aivenApiPaths,
} from "../../../api/aivenApiPaths";

import type {
    AivenAccountArgs,
} from "../../../types/aiven.common.types";

import type {
    AivenAuthentication,
    AivenAuthenticationArgs,
    AivenAuthenticationCreateArgs,
    AivenAuthenticationUpdateArgs,
} from "../types/aivenAuthentication.types";


const TAG = AIVEN_API_TAGS.ACCOUNT_AUTHENTICATION;


function authenticationPath({
    credentialId,
    accountId,
}: AivenAccountArgs) {

    return (
        aivenApiPaths.accounts.details(
            credentialId,
            accountId,
        ) + "/authentication"
    );

}


function authenticationDetailsPath(
    args: AivenAuthenticationArgs,
) {

    return (
        authenticationPath(args) +
        "/" +
        encodeURIComponent(args.methodId)
    );

}


function scope(args: AivenAccountArgs) {

    return [
        args.credentialId,
        args.accountId,
    ] as const;

}


function listTag(args: AivenAccountArgs) {

    return aivenTags.scopedList(
        TAG,
        scope(args),
    );

}


function resourceTag(
    args: AivenAccountArgs,
    methodId: string,
) {

    return aivenTags.scopedResource(
        TAG,
        scope(args),
        methodId,
    );

}


export const aivenAuthenticationApi =
    aivenApi.injectEndpoints({

        endpoints: (builder) => ({

            // List authentication methods

            getAivenAuthenticationMethods:
                builder.query<
                    AivenAuthentication[],
                    AivenAccountArgs
                >({

                    query: authenticationPath,

                    providesTags: (
                        result,
                        _error,
                        args,
                    ) => [

                        listTag(args),

                        ...(result ?? []).map(
                            (method) =>
                                resourceTag(
                                    args,
                                    method.authentication_method_id,
                                ),
                        ),

                    ],

                }),


            // Get authentication method

            getAivenAuthenticationMethod:
                builder.query<
                    AivenAuthentication,
                    AivenAuthenticationArgs
                >({

                    query: authenticationDetailsPath,

                    providesTags: (
                        _result,
                        _error,
                        args,
                    ) => [

                        resourceTag(
                            args,
                            args.methodId,
                        ),

                    ],

                }),


            // Create authentication method

            createAivenAuthenticationMethod:
                builder.mutation<
                    AivenAuthentication,
                    AivenAuthenticationCreateArgs
                >({

                    query: (args) => ({

                        url: authenticationPath(args),

                        method: "POST",

                        body: args.request,

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [
                        listTag(args),
                    ],

                }),


            // Update authentication method

            updateAivenAuthenticationMethod:
                builder.mutation<
                    AivenAuthentication,
                    AivenAuthenticationUpdateArgs
                >({

                    query: (args) => ({

                        url: authenticationDetailsPath(args),

                        method: "PUT",

                        body: args.request,

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        listTag(args),

                        resourceTag(
                            args,
                            args.methodId,
                        ),

                    ],

                }),


            // Delete authentication method

            deleteAivenAuthenticationMethod:
                builder.mutation<
                    unknown,
                    AivenAuthenticationArgs
                >({

                    query: (args) => ({

                        url: authenticationDetailsPath(args),

                        method: "DELETE",

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        args,
                    ) => error ? [] : [

                        listTag(args),

                        resourceTag(
                            args,
                            args.methodId,
                        ),

                    ],

                }),

        }),

        overrideExisting: false,

    });


export const {

    useGetAivenAuthenticationMethodsQuery,

    useGetAivenAuthenticationMethodQuery,

    useCreateAivenAuthenticationMethodMutation,

    useUpdateAivenAuthenticationMethodMutation,

    useDeleteAivenAuthenticationMethodMutation,

} = aivenAuthenticationApi;