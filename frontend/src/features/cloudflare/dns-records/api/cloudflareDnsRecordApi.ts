import { baseApi } from "@/store/api/baseApi";


import type {
    CloudflareDnsRecord,
    DnsZoneIdentifier,
    DnsRecordIdentifier,
    CreateDnsRecordParams,
    UpdateDnsRecordParams,
    DnsRecordTypeParams,
    SyncDnsRecordsParams,
    UpdateDnsProxyParams,
    CreateTunnelDnsParams,
    DnsBatchParams,
    DnsRecordRawDetails,
} from "../types/dns-record.types";

const BASE_URL = "/cloudflare/dns-records";

const accountPath = (accountId: string) =>
    `${BASE_URL}/account/${encodeURIComponent(accountId)}`;

const zonePath = ({
    accountId,
    zoneId,
}: DnsZoneIdentifier) =>
    `${accountPath(accountId)}/zone/${encodeURIComponent(zoneId)}`;

const recordPath = ({
    recordId,
    ...params
}: DnsRecordIdentifier) =>
    `${zonePath(params)}/${encodeURIComponent(recordId)}`;

const accountTag = (accountId: string) =>
    `ACCOUNT:${accountId}`;

const zoneTag = ({
    accountId,
    zoneId,
}: DnsZoneIdentifier) =>
    `ZONE:${accountId}:${zoneId}`;

const recordTag = ({
    accountId,
    zoneId,
    recordId,
}: DnsRecordIdentifier) =>
    `RECORD:${accountId}:${zoneId}:${recordId}`;

const tag = (id: string) => ({
    type: "CloudflareDnsRecord" as const,
    id,
});

const listTags = (params: DnsZoneIdentifier) => [

    tag("LIST"),

    tag(accountTag(params.accountId)),

    tag(zoneTag(params)),

];

const mutationTags = (
    params: DnsRecordIdentifier
) => [

    ...listTags(params),

    tag(recordTag(params)),

];

export const cloudflareDnsRecordApi = baseApi

    .enhanceEndpoints({

        addTagTypes: [
            "CloudflareDnsRecord",
        ],

    })

    .injectEndpoints({

        endpoints: (builder) => ({

            // GET ALL

            getCloudflareDnsRecords: builder.query<
                CloudflareDnsRecord[],
                void
            >({

                query: () => BASE_URL,

                providesTags: (result) => [

                    tag("LIST"),

                    ...(result ?? []).map(
                        (record) => tag(recordTag(record))
                    ),

                ],

            }),

            // GET BY DATABASE ID

            getCloudflareDnsRecordById: builder.query<
                CloudflareDnsRecord,
                number
            >({

                query: (id) => `${BASE_URL}/id/${id}`,

                providesTags: (result) =>
                    result
                        ? [tag(recordTag(result))]
                        : [],

            }),

            // GET BY ACCOUNT

            getCloudflareDnsRecordsByAccount: builder.query<
                CloudflareDnsRecord[],
                string
            >({

                query: accountPath,

                providesTags: (result, _error, accountId) => [

                    tag(accountTag(accountId)),

                    ...(result ?? []).map(
                        (record) => tag(recordTag(record))
                    ),

                ],

            }),

            // GET BY ZONE

            getCloudflareDnsRecordsByZone: builder.query<
                CloudflareDnsRecord[],
                DnsZoneIdentifier
            >({

                query: zonePath,

                providesTags: (result, _error, params) => [

                    tag(zoneTag(params)),

                    ...(result ?? []).map(
                        (record) => tag(recordTag(record))
                    ),

                ],

            }),

            // GET SINGLE RECORD

            getCloudflareDnsRecord: builder.query<
                CloudflareDnsRecord,
                DnsRecordIdentifier
            >({

                query: recordPath,

                providesTags: (_result, _error, params) => [

                    tag(recordTag(params)),

                ],

            }),

            // GET BY TYPE

            getCloudflareDnsRecordsByType: builder.query<
                CloudflareDnsRecord[],
                DnsRecordTypeParams
            >({

                query: ({ type, ...params }) =>
                    `${zonePath(params)}/type/${encodeURIComponent(type)}`,

                providesTags: (result, _error, params) => [

                    tag(zoneTag(params)),

                    ...(result ?? []).map(
                        (record) => tag(recordTag(record))
                    ),

                ],

            }),

            // CREATE

            createCloudflareDnsRecord: builder.mutation<
                CloudflareDnsRecord,
                CreateDnsRecordParams
            >({

                query: ({ body, ...params }) => ({

                    url: zonePath(params),

                    method: "POST",

                    body,

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : listTags(params),

            }),

            // PARTIAL UPDATE

            updateCloudflareDnsRecord: builder.mutation<
                CloudflareDnsRecord,
                UpdateDnsRecordParams
            >({

                query: ({ body, ...params }) => ({

                    url: recordPath(params),

                    method: "PATCH",

                    body,

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : mutationTags(params),

            }),

            // REPLACE

            replaceCloudflareDnsRecord: builder.mutation<
                CloudflareDnsRecord,
                UpdateDnsRecordParams
            >({

                query: ({ body, ...params }) => ({

                    url: recordPath(params),

                    method: "PUT",

                    body,

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : mutationTags(params),

            }),

            // DELETE

            deleteCloudflareDnsRecord: builder.mutation<
                void,
                DnsRecordIdentifier
            >({

                query: (params) => ({

                    url: recordPath(params),

                    method: "DELETE",

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : mutationTags(params),

            }),

            // SYNC ZONE

            syncCloudflareDnsRecords: builder.mutation<
                CloudflareDnsRecord[],
                SyncDnsRecordsParams
            >({

                query: ({
                    removeMissing = false,
                    ...params
                }) => ({

                    url: `${zonePath(params)}/sync`,

                    method: "POST",

                    params: {
                        removeMissing,
                    },

                }),

                invalidatesTags: (result, error, params) =>
                    error ? [] : [

                        ...listTags(params),

                        ...(result ?? []).map(
                            (record) => tag(recordTag(record))
                        ),

                        ...(params.removeMissing
                            ? ["CloudflareDnsRecord" as const]
                            : []
                        ),

                    ],

            }),

            // SYNC SINGLE RECORD

            syncCloudflareDnsRecord: builder.mutation<
                CloudflareDnsRecord,
                DnsRecordIdentifier
            >({

                query: (params) => ({

                    url: `${recordPath(params)}/sync`,

                    method: "POST",

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : mutationTags(params),

            }),

            // PROXY MANAGEMENT

            updateCloudflareDnsProxy: builder.mutation<
                CloudflareDnsRecord,
                UpdateDnsProxyParams
            >({

                query: ({ proxied, ...params }) => ({

                    url: `${recordPath(params)}/proxy`,

                    method: "PATCH",

                    params: {
                        proxied,
                    },

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : mutationTags(params),

            }),

            // RAW JSON

            getCloudflareDnsRecordDetails: builder.query<
                DnsRecordRawDetails,
                DnsRecordIdentifier
            >({

                query: (params) =>
                    `${recordPath(params)}/details`,

                providesTags: (_result, _error, params) => [

                    tag(recordTag(params)),

                ],

            }),

            // CREATE TUNNEL CNAME

            createCloudflareTunnelDns: builder.mutation<
                CloudflareDnsRecord,
                CreateTunnelDnsParams
            >({

                query: ({ body, ...params }) => ({

                    url: `${zonePath(params)}/tunnel`,

                    method: "POST",

                    body,

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : listTags(params),

            }),

            // BATCH OPERATIONS

            batchCloudflareDnsRecords: builder.mutation<
                unknown,
                DnsBatchParams
            >({

                query: ({ body, ...params }) => ({

                    url: `${zonePath(params)}/batch`,

                    method: "POST",

                    body,

                }),

                invalidatesTags: (_result, error) =>
                    error
                        ? []
                        : ["CloudflareDnsRecord"],

            }),

        }),

        overrideExisting: false,

    });

export const {

    useGetCloudflareDnsRecordsQuery,

    useGetCloudflareDnsRecordByIdQuery,

    useGetCloudflareDnsRecordsByAccountQuery,

    useGetCloudflareDnsRecordsByZoneQuery,

    useGetCloudflareDnsRecordQuery,

    useGetCloudflareDnsRecordsByTypeQuery,

    useCreateCloudflareDnsRecordMutation,

    useUpdateCloudflareDnsRecordMutation,

    useReplaceCloudflareDnsRecordMutation,

    useDeleteCloudflareDnsRecordMutation,

    useSyncCloudflareDnsRecordsMutation,

    useSyncCloudflareDnsRecordMutation,

    useUpdateCloudflareDnsProxyMutation,

    useGetCloudflareDnsRecordDetailsQuery,

    useCreateCloudflareTunnelDnsMutation,

    useBatchCloudflareDnsRecordsMutation,

} = cloudflareDnsRecordApi;