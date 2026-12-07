import { baseApi } from "@/store/api/baseApi";

import type {
    TailscaleAccount,
    TailscaleVerificationResponse,
    TailscaleSyncResponse,
} from "../types/tailscaleAccount.types";

const BASE_URL = "/tailscale/accounts";

export const tailscaleAccountApi = baseApi
    .enhanceEndpoints({
        addTagTypes: ["TailscaleAccount", "TailscaleDevice", "TailscaleAuthKey", "TailscaleDns",],
    })
    .injectEndpoints({

        endpoints: (builder) => ({

            getTailscaleAccounts: builder.query<
                TailscaleAccount[],
                void
            >({
                query: () => BASE_URL,
                providesTags: ["TailscaleAccount"],
            }),

            getTailscaleAccount: builder.query<
                TailscaleAccount,
                number
            >({
                query: (accountId) =>
                    `${BASE_URL}/${accountId}`,

                providesTags: ["TailscaleAccount"],
            }),

            getTailscaleAccountByTailnet: builder.query<
                TailscaleAccount,
                string
            >({
                query: (tailnet) =>
                    `${BASE_URL}/tailnet/${encodeURIComponent(tailnet)}`,

                providesTags: ["TailscaleAccount"],
            }),

            verifyTailscaleAccount: builder.mutation<
                TailscaleVerificationResponse,
                number
            >({
                query: (accountId) => ({
                    url: `${BASE_URL}/${accountId}/verify`,
                    method: "POST",
                }),

                invalidatesTags: ["TailscaleAccount"],
            }),

            syncTailscaleAccount: builder.mutation<
                TailscaleAccount,
                number
            >({
                query: (accountId) => ({
                    url: `${BASE_URL}/${accountId}/sync`,
                    method: "POST",
                }),

                invalidatesTags: ["TailscaleAccount"],
            }),

            syncAllTailscaleAccounts: builder.mutation<
                TailscaleSyncResponse,
                void
            >({
                query: () => ({
                    url: `${BASE_URL}/sync-all`,
                    method: "POST",
                    timeout: 300000,
                }),

                invalidatesTags: ["TailscaleAccount"],
            }),

            deleteTailscaleAccount: builder.mutation<
                void,
                number
            >({
                query: accountId => ({
                    url: `${BASE_URL}/${accountId}`,
                    method: "DELETE",
                }),

                invalidatesTags: [
                    "TailscaleAccount",
                    "TailscaleDevice",
                    "TailscaleAuthKey",
                    "TailscaleDns",
                ],
            }),
        }),
    });

export const {

    useGetTailscaleAccountsQuery,

    useGetTailscaleAccountQuery,

    useGetTailscaleAccountByTailnetQuery,

    useVerifyTailscaleAccountMutation,

    useSyncTailscaleAccountMutation,

    useSyncAllTailscaleAccountsMutation,

    useDeleteTailscaleAccountMutation,

} = tailscaleAccountApi;