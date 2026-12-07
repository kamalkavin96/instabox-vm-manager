import { baseApi } from "@/store/api/baseApi";

import type {
    TailscaleDnsConfig,
    NameserversRequest,
    DnsPreferencesRequest,
    SearchPathsRequest,
    SplitDnsRequest,
    DnsUpdateArgs,
    SplitDnsDomainArgs,
    SplitDnsDomainUpdateArgs,
    DnsSyncResponse,
} from "../types/dns.types";

const BASE_URL = "/tailscale/dns";

const accountUrl = (accountId: number) =>
    `${BASE_URL}/account/${accountId}`;

export const tailscaleDnsApi = baseApi

    .enhanceEndpoints({
        addTagTypes: ["TailscaleDns"],
    })

    .injectEndpoints({

        endpoints: builder => ({

            getTailscaleDnsConfigurations: builder.query<
                TailscaleDnsConfig[],
                void
            >({
                query: () => BASE_URL,
                providesTags: ["TailscaleDns"],
            }),

            getTailscaleDnsById: builder.query<
                TailscaleDnsConfig,
                number
            >({
                query: id => `${BASE_URL}/id/${id}`,
                providesTags: ["TailscaleDns"],
            }),

            getTailscaleDnsByAccount: builder.query<
                TailscaleDnsConfig,
                number
            >({
                query: accountUrl,
                providesTags: ["TailscaleDns"],
            }),

            getTailscaleDnsByMagicDns: builder.query<
                TailscaleDnsConfig[],
                boolean
            >({
                query: enabled =>
                    `${BASE_URL}/magic-dns/${enabled}`,

                providesTags: ["TailscaleDns"],
            }),

            getTailscaleDnsDetails: builder.query<
                TailscaleDnsConfig,
                number
            >({
                query: accountId =>
                    `${accountUrl(accountId)}/details`,

                providesTags: ["TailscaleDns"],
            }),

            getTailscaleNameservers: builder.query<
                NameserversRequest,
                number
            >({
                query: accountId =>
                    `${accountUrl(accountId)}/nameservers`,

                providesTags: ["TailscaleDns"],
            }),

            getTailscaleDnsPreferences: builder.query<
                DnsPreferencesRequest,
                number
            >({
                query: accountId =>
                    `${accountUrl(accountId)}/preferences`,

                providesTags: ["TailscaleDns"],
            }),

            getTailscaleSearchPaths: builder.query<
                SearchPathsRequest,
                number
            >({
                query: accountId =>
                    `${accountUrl(accountId)}/searchpaths`,

                providesTags: ["TailscaleDns"],
            }),

            getTailscaleSplitDns: builder.query<
                Record<string, string[]>,
                number
            >({
                query: accountId =>
                    `${accountUrl(accountId)}/split-dns`,

                providesTags: ["TailscaleDns"],
            }),

            updateTailscaleNameservers: builder.mutation<
                TailscaleDnsConfig,
                DnsUpdateArgs<NameserversRequest>
            >({
                query: ({ accountId, body }) => ({
                    url: `${accountUrl(accountId)}/nameservers`,
                    method: "PUT",
                    body,
                }),

                invalidatesTags: ["TailscaleDns"],
            }),

            updateTailscaleDnsPreferences: builder.mutation<
                TailscaleDnsConfig,
                DnsUpdateArgs<DnsPreferencesRequest>
            >({
                query: ({ accountId, body }) => ({
                    url: `${accountUrl(accountId)}/preferences`,
                    method: "PUT",
                    body,
                }),

                invalidatesTags: ["TailscaleDns"],
            }),

            updateTailscaleSearchPaths: builder.mutation<
                TailscaleDnsConfig,
                DnsUpdateArgs<SearchPathsRequest>
            >({
                query: ({ accountId, body }) => ({
                    url: `${accountUrl(accountId)}/searchpaths`,
                    method: "PUT",
                    body,
                }),

                invalidatesTags: ["TailscaleDns"],
            }),

            replaceTailscaleSplitDns: builder.mutation<
                TailscaleDnsConfig,
                DnsUpdateArgs<SplitDnsRequest>
            >({
                query: ({ accountId, body }) => ({
                    url: `${accountUrl(accountId)}/split-dns`,
                    method: "PUT",
                    body,
                }),

                invalidatesTags: ["TailscaleDns"],
            }),

            upsertTailscaleSplitDnsDomain: builder.mutation<
                TailscaleDnsConfig,
                SplitDnsDomainUpdateArgs
            >({
                query: ({ accountId, domain, body }) => ({
                    url: `${accountUrl(accountId)}/split-dns/domain`,
                    method: "PUT",
                    params: { domain },
                    body,
                }),

                invalidatesTags: ["TailscaleDns"],
            }),

            deleteTailscaleSplitDnsDomain: builder.mutation<
                TailscaleDnsConfig,
                SplitDnsDomainArgs
            >({
                query: ({ accountId, domain }) => ({
                    url: `${accountUrl(accountId)}/split-dns/domain`,
                    method: "DELETE",
                    params: { domain },
                }),

                invalidatesTags: ["TailscaleDns"],
            }),

            syncTailscaleDns: builder.mutation<
                TailscaleDnsConfig,
                number
            >({
                query: accountId => ({
                    url: `${accountUrl(accountId)}/sync`,
                    method: "POST",
                    timeout: 300000,
                }),

                invalidatesTags: ["TailscaleDns"],
            }),

            syncAllTailscaleDns: builder.mutation<
                DnsSyncResponse,
                void
            >({
                query: () => ({
                    url: `${BASE_URL}/sync-all`,
                    method: "POST",
                    timeout: 600000,
                }),

                invalidatesTags: ["TailscaleDns"],
            }),
        }),
    });

export const {

    useGetTailscaleDnsConfigurationsQuery,
    useGetTailscaleDnsByIdQuery,
    useGetTailscaleDnsByAccountQuery,
    useGetTailscaleDnsByMagicDnsQuery,
    useGetTailscaleDnsDetailsQuery,

    useGetTailscaleNameserversQuery,
    useGetTailscaleDnsPreferencesQuery,
    useGetTailscaleSearchPathsQuery,
    useGetTailscaleSplitDnsQuery,

    useUpdateTailscaleNameserversMutation,
    useUpdateTailscaleDnsPreferencesMutation,
    useUpdateTailscaleSearchPathsMutation,

    useReplaceTailscaleSplitDnsMutation,
    useUpsertTailscaleSplitDnsDomainMutation,
    useDeleteTailscaleSplitDnsDomainMutation,

    useSyncTailscaleDnsMutation,
    useSyncAllTailscaleDnsMutation,

} = tailscaleDnsApi;