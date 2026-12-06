import { baseApi } from "@/store/api/baseApi";

import type {
    CloudflareAccount,
    CloudflareDiscoveredAccount,
    CloudflareAccountMember,
    CloudflareAccountRole,
    CloudflareAccountSubscription,
    CloudflareTokenVerification,
    DiscoverAccountRequest,
    CreateAccountRequest,
    UpdateAccountRequest,
    JsonObject,
} from "../types/account.types";

const BASE_URL = "/cloudflare/accounts";

const accountPath = (accountId: string) =>
    `${BASE_URL}/${encodeURIComponent(accountId)}`;

export const cloudflareAccountApi = baseApi
    .enhanceEndpoints({
        addTagTypes: [
            "CloudflareAccount",
            "CloudflareWorker",
            "CloudflareTunnel",
            "CloudflareZone",
            "CloudflareDnsRecord",
        ],
    })
    .injectEndpoints({
        endpoints: (builder) => ({

            // GET ALL ACCOUNTS

            getCloudflareAccounts: builder.query<
                CloudflareAccount[],
                void
            >({
                query: () => BASE_URL,

                providesTags: (result) => [
                    { type: "CloudflareAccount", id: "LIST" },

                    ...(result ?? []).map((account) => ({
                        type: "CloudflareAccount" as const,
                        id: account.accountId,
                    })),
                ],
            }),

            // GET ACCOUNT BY CLOUDFLARE ACCOUNT ID

            getCloudflareAccount: builder.query<
                CloudflareAccount,
                string
            >({
                query: accountPath,

                providesTags: (_, __, accountId) => [
                    {
                        type: "CloudflareAccount",
                        id: accountId,
                    },
                ],
            }),

            // GET ACCOUNT BY DATABASE ID

            getCloudflareAccountById: builder.query<
                CloudflareAccount,
                number
            >({
                query: (id) => `${BASE_URL}/id/${id}`,

                providesTags: (result) =>
                    result
                        ? [{
                            type: "CloudflareAccount",
                            id: result.accountId,
                        }]
                        : [],
            }),

            // DISCOVER ACCOUNTS

            discoverCloudflareAccounts: builder.mutation<
                CloudflareDiscoveredAccount[],
                DiscoverAccountRequest
            >({
                query: (body) => ({
                    url: `${BASE_URL}/discover`,
                    method: "POST",
                    body,
                }),
            }),

            // CREATE ACCOUNT

            createCloudflareAccount: builder.mutation<
                CloudflareAccount,
                CreateAccountRequest
            >({
                query: (body) => ({
                    url: BASE_URL,
                    method: "POST",
                    body,
                }),

                invalidatesTags: (_, error) =>
                    error
                        ? []
                        : [{
                            type: "CloudflareAccount",
                            id: "LIST",
                        }],
            }),

            // UPDATE ACCOUNT TOKEN

            updateCloudflareAccount: builder.mutation<
                CloudflareAccount,
                UpdateAccountRequest
            >({
                query: ({ accountId, apiToken }) => ({
                    url: accountPath(accountId),
                    method: "PUT",
                    body: { apiToken },
                }),

                invalidatesTags: (_, error, { accountId }) =>
                    error
                        ? []
                        : [
                            {
                                type: "CloudflareAccount",
                                id: accountId,
                            },
                            {
                                type: "CloudflareAccount",
                                id: "LIST",
                            },
                        ],
            }),

            // DELETE ACCOUNT

            deleteCloudflareAccount: builder.mutation<
                void,
                string
            >({
                query: (accountId) => ({
                    url: accountPath(accountId),
                    method: "DELETE",
                }),

                invalidatesTags: (_, error, accountId) =>
                    error
                        ? []
                        : [
                            {
                                type: "CloudflareAccount",
                                id: accountId,
                            },
                            {
                                type: "CloudflareAccount",
                                id: "LIST",
                            },
                            "CloudflareWorker",
                            "CloudflareTunnel",
                            "CloudflareZone",
                            "CloudflareDnsRecord",
                        ],
            }),

            // SYNC ACCOUNT

            syncCloudflareAccount: builder.mutation<
                CloudflareAccount,
                string
            >({
                query: (accountId) => ({
                    url: `${accountPath(accountId)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (_, error, accountId) =>
                    error
                        ? []
                        : [
                            {
                                type: "CloudflareAccount",
                                id: accountId,
                            },
                            {
                                type: "CloudflareAccount",
                                id: "LIST",
                            },
                        ],
            }),

            // GET RAW ACCOUNT DETAILS

            getCloudflareAccountDetails: builder.query<
                JsonObject,
                string
            >({
                query: (accountId) =>
                    `${accountPath(accountId)}/details`,

                providesTags: (_, __, accountId) => [
                    {
                        type: "CloudflareAccount",
                        id: accountId,
                    },
                ],
            }),

            // GET ACCOUNT MEMBERS

            getCloudflareAccountMembers: builder.query<
                CloudflareAccountMember[],
                string
            >({
                query: (accountId) =>
                    `${accountPath(accountId)}/members`,

                providesTags: (_, __, accountId) => [
                    {
                        type: "CloudflareAccount",
                        id: accountId,
                    },
                ],
            }),

            // GET ACCOUNT ROLES

            getCloudflareAccountRoles: builder.query<
                CloudflareAccountRole[],
                string
            >({
                query: (accountId) =>
                    `${accountPath(accountId)}/roles`,

                providesTags: (_, __, accountId) => [
                    {
                        type: "CloudflareAccount",
                        id: accountId,
                    },
                ],
            }),

            // GET SUBSCRIPTIONS

            getCloudflareAccountSubscriptions: builder.query<
                CloudflareAccountSubscription[],
                string
            >({
                query: (accountId) =>
                    `${accountPath(accountId)}/subscriptions`,

                providesTags: (_, __, accountId) => [
                    {
                        type: "CloudflareAccount",
                        id: accountId,
                    },
                ],
            }),

            // VERIFY USER TOKEN

            verifyCloudflareUserToken: builder.query<
                CloudflareTokenVerification,
                string
            >({
                query: (accountId) =>
                    `${accountPath(accountId)}/tokens/user/verify`,

                keepUnusedDataFor: 0,

                providesTags: (_, __, accountId) => [
                    {
                        type: "CloudflareAccount",
                        id: accountId,
                    },
                ],
            }),

            // VERIFY ACCOUNT TOKEN

            verifyCloudflareAccountToken: builder.query<
                CloudflareTokenVerification,
                string
            >({
                query: (accountId) =>
                    `${accountPath(accountId)}/tokens/account/verify`,

                keepUnusedDataFor: 0,

                providesTags: (_, __, accountId) => [
                    {
                        type: "CloudflareAccount",
                        id: accountId,
                    },
                ],
            }),
        }),

        overrideExisting: false,
    });

export const {
    useGetCloudflareAccountsQuery,
    useGetCloudflareAccountQuery,
    useGetCloudflareAccountByIdQuery,

    useDiscoverCloudflareAccountsMutation,
    useCreateCloudflareAccountMutation,
    useUpdateCloudflareAccountMutation,
    useDeleteCloudflareAccountMutation,
    useSyncCloudflareAccountMutation,

    useGetCloudflareAccountDetailsQuery,
    useGetCloudflareAccountMembersQuery,
    useGetCloudflareAccountRolesQuery,
    useGetCloudflareAccountSubscriptionsQuery,

    useLazyVerifyCloudflareUserTokenQuery,
    useLazyVerifyCloudflareAccountTokenQuery,
} = cloudflareAccountApi;