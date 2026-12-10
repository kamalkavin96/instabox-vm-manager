import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    aivenTags,
} from "../../api/aivenApiTags";

import {
    aivenApiPaths,
} from "../../api/aivenApiPaths";

import type {
    AivenAccount,
    AivenAccountAccess,
    AivenAccountScope,
    AivenAccountCreateArgs,
    AivenAccountUpdateArgs,
} from "../types/aivenAccount.types";


const TAG = AIVEN_API_TAGS.ACCOUNT;

const paths = aivenApiPaths.accounts;


function accountMutationTags(
    credentialId: number,
    accountId: string,
) {

    return [

        aivenTags.list(TAG),

        aivenTags.resource(TAG, accountId),

        aivenTags.credentialList(
            TAG,
            credentialId,
        ),

        aivenTags.credentialResource(
            TAG,
            credentialId,
            accountId,
        ),

    ];

}


export const aivenAccountApi =
    aivenApi.injectEndpoints({

        endpoints: (builder) => ({

            // Locally synchronized accounts

            getAivenAccounts:
                builder.query<AivenAccount[], void>({

                    query: () => paths.list,

                    providesTags: (result) => [

                        aivenTags.list(TAG),

                        ...(result ?? []).map(
                            (account) =>
                                aivenTags.resource(
                                    TAG,
                                    account.accountId,
                                ),
                        ),

                    ],

                }),


            // Live accounts by credential

            getAivenAccountsByCredential:
                builder.query<AivenAccount[], number>({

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
                                (account) => [

                                    aivenTags.resource(
                                        TAG,
                                        account.accountId,
                                    ),

                                    aivenTags.credentialResource(
                                        TAG,
                                        credentialId,
                                        account.accountId,
                                    ),

                                ],
                            ),

                        ],

                }),


            // Live account details

            getAivenAccount:
                builder.query<
                    AivenAccount,
                    AivenAccountScope
                >({

                    query: ({
                        credentialId,
                        accountId,
                    }) =>
                        paths.details(
                            credentialId,
                            accountId,
                        ),

                    providesTags: (
                        _result,
                        _error,
                        {
                            credentialId,
                            accountId,
                        },
                    ) => [

                            aivenTags.resource(
                                TAG,
                                accountId,
                            ),

                            aivenTags.credentialResource(
                                TAG,
                                credentialId,
                                accountId,
                            ),

                        ],

                }),


            // Account access

            getAivenAccountAccess:
                builder.query<
                    AivenAccountAccess[],
                    string
                >({

                    query: (accountId) =>
                        paths.access(accountId),

                    providesTags: (
                        _result,
                        _error,
                        accountId,
                    ) => [

                            aivenTags.resource(
                                TAG,
                                accountId,
                            ),

                            aivenTags.list(TAG),

                        ],

                }),


            // Create account

            createAivenAccount:
                builder.mutation<
                    AivenAccount,
                    AivenAccountCreateArgs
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
                            : accountMutationTags(
                                credentialId,
                                result.accountId,
                            ),

                }),


            // Update account

            updateAivenAccount:
                builder.mutation<
                    AivenAccount,
                    AivenAccountUpdateArgs
                >({

                    query: ({
                        credentialId,
                        accountId,
                        request,
                    }) => ({

                        url: paths.details(
                            credentialId,
                            accountId,
                        ),

                        method: "PUT",

                        body: request,

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        {
                            credentialId,
                            accountId,
                        },
                    ) =>

                        error
                            ? []
                            : accountMutationTags(
                                credentialId,
                                accountId,
                            ),

                }),


            // Delete account

            deleteAivenAccount:
                builder.mutation<
                    unknown,
                    AivenAccountScope
                >({

                    query: ({
                        credentialId,
                        accountId,
                    }) => ({

                        url: paths.details(
                            credentialId,
                            accountId,
                        ),

                        method: "DELETE",

                    }),

                    invalidatesTags: (
                        _result,
                        error,
                        {
                            credentialId,
                            accountId,
                        },
                    ) =>

                        error
                            ? []
                            : accountMutationTags(
                                credentialId,
                                accountId,
                            ),

                }),


            // Synchronize accounts

            syncAivenAccounts:
                builder.mutation<
                    AivenAccount[],
                    number
                >({

                    query: (credentialId) => ({

                        url: paths.sync(
                            credentialId,
                        ),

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
                                    (account) =>
                                        aivenTags.resource(
                                            TAG,
                                            account.accountId,
                                        ),
                                ),

                            ],

                }),

        }),

        overrideExisting: false,

    });


export const {

    useGetAivenAccountsQuery,

    useGetAivenAccountsByCredentialQuery,

    useGetAivenAccountQuery,

    useGetAivenAccountAccessQuery,

    useCreateAivenAccountMutation,

    useUpdateAivenAccountMutation,

    useDeleteAivenAccountMutation,

    useSyncAivenAccountsMutation,

} = aivenAccountApi;