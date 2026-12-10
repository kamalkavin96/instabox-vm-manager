import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    aivenTags,
} from "../../api/aivenApiTags";

import { aivenApiPaths } from "../../api/aivenApiPaths";

import type {
    AivenCredential,
} from "../types/aivenCredential.types";


const TAG = AIVEN_API_TAGS.CREDENTIAL;

const paths = aivenApiPaths.credentials;


export const aivenCredentialApi =
    aivenApi.injectEndpoints({

        endpoints: (builder) => ({

            getAivenCredentials:
                builder.query<AivenCredential[], void>({

                    query: () => paths.list,

                    providesTags: (result) => [

                        aivenTags.list(TAG),

                        ...(result ?? []).map((credential) =>
                            aivenTags.resource(TAG, credential.id)
                        ),

                    ],

                }),

            getAivenCredential:
                builder.query<AivenCredential, number>({

                    query: (id) => paths.details(id),

                    providesTags: (_result, _error, id) => [
                        aivenTags.resource(TAG, id),
                    ],

                }),

            deleteAivenCredential:
                builder.mutation<void, number>({

                    query: (id) => ({
                        url: paths.details(id),
                        method: "DELETE",
                    }),

                    invalidatesTags: (_result, error, id) =>
                        error
                            ? []
                            : [
                                aivenTags.list(TAG),
                                aivenTags.resource(TAG, id),
                            ],

                }),

            validateAivenCredential:
                builder.mutation<AivenCredential, number>({

                    query: (id) => ({
                        url: paths.validate(id),
                        method: "POST",
                    }),

                    invalidatesTags: (_result, _error, id) => [
                        aivenTags.list(TAG),
                        aivenTags.resource(TAG, id),
                    ],

                }),

        }),

        overrideExisting: false,

    });


export const {

    useGetAivenCredentialsQuery,

    useGetAivenCredentialQuery,

    useDeleteAivenCredentialMutation,

    useValidateAivenCredentialMutation,

} = aivenCredentialApi;