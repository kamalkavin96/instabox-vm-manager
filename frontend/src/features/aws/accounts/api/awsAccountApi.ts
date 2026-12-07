import { baseApi } from "@/store/api/baseApi";

import type {
    AwsAccount,
    AwsAccountDetails,
    AwsAccountSyncResponse,
    AwsAuthenticationType,
    AwsIdentity,
    AwsRegion,
} from "../types/awsAccount.types";

const BASE = "/aws/accounts";

export const awsAccountApi = baseApi

    .enhanceEndpoints({
        addTagTypes: ["AwsAccount"],
    })

    .injectEndpoints({

        endpoints: (builder) => ({

            getAwsAccounts: builder.query<AwsAccount[], void>({

                query: () => BASE,

                providesTags: ["AwsAccount"],
            }),

            getAwsAccount: builder.query<AwsAccount, number>({

                query: (id) => `${BASE}/${id}`,

                providesTags: ["AwsAccount"],
            }),

            getAwsAccountByNumber: builder.query<
                AwsAccount,
                string
            >({

                query: (number) =>
                    `${BASE}/account-number/${number}`,

                providesTags: ["AwsAccount"],
            }),

            getAwsAccountDetails: builder.query<
                AwsAccountDetails,
                number
            >({

                query: (id) => `${BASE}/${id}/details`,

                providesTags: ["AwsAccount"],
            }),

            getAwsAccountIdentity: builder.query<
                AwsIdentity,
                number
            >({

                query: (id) => `${BASE}/${id}/identity`,

                providesTags: ["AwsAccount"],
            }),

            getAwsAccountRegions: builder.query<
                AwsRegion[],
                number
            >({

                query: (id) => `${BASE}/${id}/regions`,

                providesTags: ["AwsAccount"],
            }),

            getAwsAccountsByStatus: builder.query<
                AwsAccount[],
                boolean
            >({

                query: (verified) =>
                    `${BASE}/status/${verified}`,

                providesTags: ["AwsAccount"],
            }),

            getAwsAccountsByAuthentication: builder.query<
                AwsAccount[],
                AwsAuthenticationType
            >({

                query: (type) =>
                    `${BASE}/authentication/${type}`,

                providesTags: ["AwsAccount"],
            }),

            verifyAwsAccount: builder.mutation<
                AwsAccount,
                number
            >({

                query: (id) => ({
                    url: `${BASE}/${id}/verify`,
                    method: "POST",
                }),

                invalidatesTags: ["AwsAccount"],
            }),

            syncAwsAccount: builder.mutation<
                AwsAccount,
                number
            >({

                query: (id) => ({
                    url: `${BASE}/${id}/sync`,
                    method: "POST",
                    timeout: 120000,
                }),

                invalidatesTags: ["AwsAccount"],
            }),

            syncAllAwsAccounts: builder.mutation<
                AwsAccountSyncResponse,
                void
            >({

                query: () => ({
                    url: `${BASE}/sync-all`,
                    method: "POST",
                    timeout: 300000,
                }),

                invalidatesTags: ["AwsAccount"],
            }),

            deleteAwsAccount: builder.mutation<void, number>({

                query: (id) => ({
                    url: `${BASE}/${id}`,
                    method: "DELETE",
                }),

                invalidatesTags: ["AwsAccount"],
            }),

        }),

        overrideExisting: false,
    });

export const {

    useGetAwsAccountsQuery,

    useGetAwsAccountQuery,

    useGetAwsAccountByNumberQuery,

    useGetAwsAccountDetailsQuery,

    useGetAwsAccountIdentityQuery,

    useGetAwsAccountRegionsQuery,

    useGetAwsAccountsByStatusQuery,

    useGetAwsAccountsByAuthenticationQuery,

    useVerifyAwsAccountMutation,

    useSyncAwsAccountMutation,

    useSyncAllAwsAccountsMutation,

    useDeleteAwsAccountMutation,

} = awsAccountApi;