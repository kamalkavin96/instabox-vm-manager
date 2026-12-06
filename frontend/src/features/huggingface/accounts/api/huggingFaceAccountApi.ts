import { baseApi } from "@/store/api/baseApi";

import type {
    HuggingFaceAccount,
    AddHuggingFaceAccountRequest,
} from "../types/account.types";

const BASE_URL = "/huggingface/accounts";

export const huggingFaceAccountApi = baseApi
    .enhanceEndpoints({
        addTagTypes: [
            "HuggingFaceAccount",
            "HuggingFaceSpace",
            "HuggingFaceBucket",
        ],
    })
    .injectEndpoints({
        endpoints: (builder) => ({

            getHuggingFaceAccounts: builder.query<
                HuggingFaceAccount[],
                void
            >({
                query: () => BASE_URL,

                providesTags: (result) =>
                    result
                        ? [
                            ...result.map(({ accountId }) => ({
                                type: "HuggingFaceAccount" as const,
                                id: accountId,
                            })),
                            {
                                type: "HuggingFaceAccount",
                                id: "LIST",
                            },
                        ]
                        : [
                            {
                                type: "HuggingFaceAccount",
                                id: "LIST",
                            },
                        ],
            }),

            getHuggingFaceAccount: builder.query<
                HuggingFaceAccount,
                string
            >({
                query: (accountId) =>
                    `${BASE_URL}/${encodeURIComponent(accountId)}`,

                providesTags: (_result, _error, accountId) => [
                    {
                        type: "HuggingFaceAccount",
                        id: accountId,
                    },
                ],
            }),

            addHuggingFaceAccount: builder.mutation<
                HuggingFaceAccount,
                AddHuggingFaceAccountRequest
            >({
                query: (body) => ({
                    url: BASE_URL,
                    method: "POST",
                    body,
                }),

                invalidatesTags: (result) =>
                    result
                        ? [
                            {
                                type: "HuggingFaceAccount",
                                id: "LIST",
                            },
                            {
                                type: "HuggingFaceAccount",
                                id: result.accountId,
                            },
                        ]
                        : [],
            }),

            deleteHuggingFaceAccount: builder.mutation<void, string>({

                query: (accountId) => ({

                    url: `${BASE_URL}/${encodeURIComponent(accountId)}`,

                    method: "DELETE",

                }),

                invalidatesTags: (_result, error, accountId) =>

                    error
                        ? []
                        : [
                            {
                                type: "HuggingFaceAccount",
                                id: "LIST",
                            },
                            {
                                type: "HuggingFaceAccount",
                                id: accountId,
                            },
                            {
                                type: "HuggingFaceSpace",
                                id: "LIST",
                            },
                            {
                                type: "HuggingFaceSpace",
                                id: `ACCOUNT:${accountId}`,
                            },
                            {
                                type: "HuggingFaceBucket",
                                id: "LIST",
                            },
                            {
                                type: "HuggingFaceBucket",
                                id: `ACCOUNT:${accountId}`,
                            },
                        ],

            }),
        }),

        overrideExisting: false,
    });

export const {
    useGetHuggingFaceAccountsQuery,
    useGetHuggingFaceAccountQuery,
    useAddHuggingFaceAccountMutation,
    useDeleteHuggingFaceAccountMutation,
} = huggingFaceAccountApi;