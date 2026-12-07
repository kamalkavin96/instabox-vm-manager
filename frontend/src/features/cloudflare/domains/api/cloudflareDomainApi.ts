import { baseApi } from "@/store/api/baseApi";

import type {

    CloudflareDomain,
    DomainIdentifier,
    DomainCheckParams,
    DomainCheckResponse,
    DomainSearchParams,
    DomainRegisterParams,
    DomainUpdateParams,
    DomainWorkflow,
    DomainExtensionParams,
    DomainExtensionsParams,
    ExpiringDomainsParams,

} from "../types/domain.types";

const BASE_URL = "/cloudflare/domains";

const accountPath = (accountId: string) =>
    `${BASE_URL}/account/${encodeURIComponent(accountId)}`;

const domainPath = ({
    accountId,
    domainName,
}: DomainIdentifier) =>
    `${accountPath(accountId)}/${encodeURIComponent(domainName)}`;

const tag = (id: string) => ({
    type: "CloudflareDomain" as const,
    id,
});

const domainTag = ({
    accountId,
    domainName,
}: DomainIdentifier) =>
    `DOMAIN:${accountId}:${domainName}`;

const accountTag = (accountId: string) =>
    `ACCOUNT:${accountId}`;

const mutationTags = (params: DomainIdentifier) => [

    tag("LIST"),

    tag(accountTag(params.accountId)),

    tag(domainTag(params)),

];

export const cloudflareDomainApi = baseApi

    .enhanceEndpoints({

        addTagTypes: ["CloudflareDomain"],

    })

    .injectEndpoints({

        endpoints: (builder) => ({

            getCloudflareDomains: builder.query<
                CloudflareDomain[],
                void
            >({

                query: () => BASE_URL,

                providesTags: (result) => [

                    tag("LIST"),

                    ...(result ?? []).map(
                        domain => tag(domainTag(domain))
                    ),

                ],

            }),

            getCloudflareDomainsByAccount: builder.query<
                CloudflareDomain[],
                string
            >({

                query: accountPath,

                providesTags: (result, _error, accountId) => [

                    tag(accountTag(accountId)),

                    ...(result ?? []).map(
                        domain => tag(domainTag(domain))
                    ),

                ],

            }),

            getCloudflareDomainById: builder.query<
                CloudflareDomain,
                number
            >({

                query: id => `${BASE_URL}/id/${id}`,

                providesTags: result =>
                    result ? [tag(domainTag(result))] : [],

            }),

            getCloudflareDomain: builder.query<
                CloudflareDomain,
                DomainIdentifier
            >({

                query: domainPath,

                providesTags: (_result, _error, params) => [
                    tag(domainTag(params)),
                ],

            }),

            getCloudflareDomainDetails: builder.query<
                Record<string, unknown>,
                DomainIdentifier
            >({

                query: params =>
                    `${domainPath(params)}/details`,

                providesTags: (_result, _error, params) => [
                    tag(domainTag(params)),
                ],

            }),

            getCloudflareExpiringDomains: builder.query<
                CloudflareDomain[],
                ExpiringDomainsParams
            >({

                query: ({ accountId, days = 30 }) => ({

                    url: `${accountPath(accountId)}/expiring`,

                    params: { days },

                }),

                providesTags: (_result, _error, params) => [
                    tag(accountTag(params.accountId)),
                ],

            }),

            syncCloudflareDomains: builder.mutation<
                CloudflareDomain[],
                string
            >({

                query: accountId => ({

                    url: `${accountPath(accountId)}/sync`,

                    method: "POST",

                }),

                invalidatesTags: (_result, error) =>
                    error ? [] : ["CloudflareDomain"],

            }),

            syncCloudflareDomain: builder.mutation<
                CloudflareDomain,
                DomainIdentifier
            >({

                query: params => ({

                    url: `${domainPath(params)}/sync`,

                    method: "POST",

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : mutationTags(params),

            }),

            searchCloudflareDomains: builder.query<
                unknown,
                DomainSearchParams
            >({

                query: ({ accountId, keyword }) => ({

                    url: `${accountPath(accountId)}/search`,

                    params: { q: keyword },

                }),

                keepUnusedDataFor: 0,

            }),

            checkCloudflareDomains: builder.mutation<
                DomainCheckResponse,
                DomainCheckParams
            >({

                query: ({ accountId, domains }) => ({

                    url: `${accountPath(accountId)}/check`,

                    method: "POST",

                    body: { domains },

                }),

            }),

            registerCloudflareDomain: builder.mutation<
                DomainWorkflow,
                DomainRegisterParams
            >({

                query: ({ accountId, body }) => ({

                    url: `${accountPath(accountId)}/register`,

                    method: "POST",

                    body,

                }),

            }),

            updateCloudflareDomain: builder.mutation<
                DomainWorkflow,
                DomainUpdateParams
            >({

                query: ({ autoRenew, ...params }) => ({

                    url: domainPath(params),

                    method: "PATCH",

                    body: { autoRenew },

                }),

            }),

            getCloudflareDomainRegistrationStatus: builder.query<
                DomainWorkflow,
                DomainIdentifier
            >({

                query: params =>
                    `${domainPath(params)}/registration-status`,

                keepUnusedDataFor: 0,

            }),

            getCloudflareDomainUpdateStatus: builder.query<
                DomainWorkflow,
                DomainIdentifier
            >({

                query: params =>
                    `${domainPath(params)}/update-status`,

                keepUnusedDataFor: 0,

            }),

            getCloudflareDomainTransferStatus: builder.query<
                DomainWorkflow,
                DomainIdentifier
            >({

                query: params =>
                    `${domainPath(params)}/transfer-in-status`,

            }),

            getCloudflareDomainExtensions: builder.query<
                Record<string, unknown>,
                DomainExtensionsParams
            >({

                query: ({ accountId, cursor }) => ({

                    url: `${accountPath(accountId)}/extensions`,

                    params: cursor ? { cursor } : {},

                }),

            }),

            getCloudflareDomainExtension: builder.query<
                Record<string, unknown>,
                DomainExtensionParams
            >({

                query: ({ accountId, extension }) =>
                    `${accountPath(accountId)}/extensions/${encodeURIComponent(extension)}`,

            }),

            deleteLocalCloudflareDomain: builder.mutation<
                void,
                DomainIdentifier
            >({

                query: params => ({

                    url: `${domainPath(params)}/local`,

                    method: "DELETE",

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : mutationTags(params),

            }),

        }),

        overrideExisting: false,

    });

export const {

    useGetCloudflareDomainsQuery,

    useGetCloudflareDomainsByAccountQuery,

    useGetCloudflareDomainByIdQuery,

    useGetCloudflareDomainQuery,

    useGetCloudflareDomainDetailsQuery,

    useGetCloudflareExpiringDomainsQuery,

    useSyncCloudflareDomainsMutation,

    useSyncCloudflareDomainMutation,

    useLazySearchCloudflareDomainsQuery,

    useCheckCloudflareDomainsMutation,

    useRegisterCloudflareDomainMutation,

    useUpdateCloudflareDomainMutation,

    useGetCloudflareDomainRegistrationStatusQuery,

    useGetCloudflareDomainUpdateStatusQuery,

    useGetCloudflareDomainTransferStatusQuery,

    useGetCloudflareDomainExtensionsQuery,

    useGetCloudflareDomainExtensionQuery,

    useDeleteLocalCloudflareDomainMutation,

} = cloudflareDomainApi;