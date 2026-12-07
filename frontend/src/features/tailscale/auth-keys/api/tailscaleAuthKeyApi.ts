import { baseApi } from "@/store/api/baseApi";

import type {
    TailscaleAuthKey,
    AuthKeyArgs,
    AuthKeySyncResponse,
} from "../types/authKey.types";

const BASE_URL = "/tailscale/auth-keys";

const keyUrl = ({
    accountId,
    keyId,
}: AuthKeyArgs) =>
    `${BASE_URL}/account/${accountId}/${encodeURIComponent(keyId)}`;

export const tailscaleAuthKeyApi = baseApi

    .enhanceEndpoints({
        addTagTypes: ["TailscaleAuthKey"],
    })

    .injectEndpoints({

        endpoints: builder => ({

            getTailscaleAuthKeys: builder.query<
                TailscaleAuthKey[],
                void
            >({
                query: () => BASE_URL,
                providesTags: ["TailscaleAuthKey"],
            }),

            getTailscaleAuthKeysByAccount: builder.query<
                TailscaleAuthKey[],
                number
            >({
                query: accountId =>
                    `${BASE_URL}/account/${accountId}`,

                providesTags: ["TailscaleAuthKey"],
            }),

            getTailscaleAuthKeyById: builder.query<
                TailscaleAuthKey,
                number
            >({
                query: id => `${BASE_URL}/id/${id}`,

                providesTags: ["TailscaleAuthKey"],
            }),

            getTailscaleAuthKey: builder.query<
                TailscaleAuthKey,
                AuthKeyArgs
            >({
                query: keyUrl,
                providesTags: ["TailscaleAuthKey"],
            }),

            getTailscaleAuthKeyDetails: builder.query<
                TailscaleAuthKey,
                AuthKeyArgs
            >({
                query: args => `${keyUrl(args)}/details`,

                providesTags: ["TailscaleAuthKey"],
            }),

            syncAllTailscaleAuthKeys: builder.mutation<
                AuthKeySyncResponse,
                void
            >({
                query: () => ({
                    url: `${BASE_URL}/sync-all`,
                    method: "POST",
                    timeout: 300000,
                }),

                invalidatesTags: ["TailscaleAuthKey"],
            }),

            syncTailscaleAccountAuthKeys: builder.mutation<
                number,
                number
            >({
                query: accountId => ({
                    url: `${BASE_URL}/account/${accountId}/sync`,
                    method: "POST",
                    timeout: 180000,
                }),

                invalidatesTags: ["TailscaleAuthKey"],
            }),

            syncTailscaleAuthKey: builder.mutation<
                TailscaleAuthKey,
                AuthKeyArgs
            >({
                query: args => ({
                    url: `${keyUrl(args)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: ["TailscaleAuthKey"],
            }),

            revokeTailscaleAuthKey: builder.mutation<
                void,
                AuthKeyArgs
            >({
                query: args => ({
                    url: keyUrl(args),
                    method: "DELETE",
                }),

                invalidatesTags: ["TailscaleAuthKey"],
            }),
        }),
    });

export const {
    useGetTailscaleAuthKeysQuery,
    useGetTailscaleAuthKeysByAccountQuery,
    useGetTailscaleAuthKeyByIdQuery,
    useGetTailscaleAuthKeyQuery,
    useGetTailscaleAuthKeyDetailsQuery,
    useSyncAllTailscaleAuthKeysMutation,
    useSyncTailscaleAccountAuthKeysMutation,
    useSyncTailscaleAuthKeyMutation,
    useRevokeTailscaleAuthKeyMutation,
} = tailscaleAuthKeyApi;