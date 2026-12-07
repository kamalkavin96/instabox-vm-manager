import { baseApi } from "@/store/api/baseApi";

import type {
    CloudflareZone,
    ZoneIdentifier,
    CreateZoneParams,
    UpdateZoneParams,
    SyncZonesParams,
    ZoneNameParams,
    ZoneStatusParams,
    ZoneRawDetails,
    ZoneSettingParams,
    CloudflareZoneSetting,
    UpdateZoneSettingParams,
} from "../types/zone.types";

const BASE_URL = "/cloudflare/zones";

const accountPath = (accountId: string) =>
    `${BASE_URL}/account/${encodeURIComponent(accountId)}`;

const zonePath = ({
    accountId,
    zoneId,
}: ZoneIdentifier) =>
    `${accountPath(accountId)}/${encodeURIComponent(zoneId)}`;

const accountTag = (accountId: string) =>
    `ACCOUNT:${accountId}`;

const zoneTag = ({
    accountId,
    zoneId,
}: ZoneIdentifier) =>
    `ZONE:${accountId}:${zoneId}`;

const settingTag = ({
    accountId,
    zoneId,
    settingId,
}: ZoneSettingParams) =>
    `SETTING:${accountId}:${zoneId}:${settingId}`;

const zoneListTags = (accountId: string) => [

    {
        type: "CloudflareZone" as const,
        id: "LIST",
    },

    {
        type: "CloudflareZone" as const,
        id: accountTag(accountId),
    },

];

const zoneMutationTags = (
    params: ZoneIdentifier
) => [

    ...zoneListTags(params.accountId),

    {
        type: "CloudflareZone" as const,
        id: zoneTag(params),
    },

];

export const cloudflareZoneApi = baseApi

    .enhanceEndpoints({

        addTagTypes: [
            "CloudflareZone",
            "CloudflareDnsRecord",
        ],

    })

    .injectEndpoints({

        endpoints: (builder) => ({

            // GET ALL

            getCloudflareZones: builder.query<
                CloudflareZone[],
                void
            >({

                query: () => BASE_URL,

                providesTags: (result) => [

                    {
                        type: "CloudflareZone",
                        id: "LIST",
                    },

                    ...(result ?? []).map((zone) => ({
                        type: "CloudflareZone" as const,
                        id: zoneTag(zone),
                    })),

                ],

            }),

            // GET BY DATABASE ID

            getCloudflareZoneById: builder.query<
                CloudflareZone,
                number
            >({

                query: (id) => `${BASE_URL}/id/${id}`,

                providesTags: (result) =>
                    result
                        ? [{
                            type: "CloudflareZone",
                            id: zoneTag(result),
                        }]
                        : [],

            }),

            // GET BY ACCOUNT

            getCloudflareZonesByAccount: builder.query<
                CloudflareZone[],
                string
            >({

                query: accountPath,

                providesTags: (result, _error, accountId) => [

                    {
                        type: "CloudflareZone",
                        id: accountTag(accountId),
                    },

                    ...(result ?? []).map((zone) => ({
                        type: "CloudflareZone" as const,
                        id: zoneTag(zone),
                    })),

                ],

            }),

            // GET SINGLE ZONE

            getCloudflareZone: builder.query<
                CloudflareZone,
                ZoneIdentifier
            >({

                query: zonePath,

                providesTags: (_result, _error, params) => [

                    {
                        type: "CloudflareZone",
                        id: zoneTag(params),
                    },

                ],

            }),

            // GET BY DOMAIN NAME

            getCloudflareZoneByName: builder.query<
                CloudflareZone,
                ZoneNameParams
            >({

                query: ({ accountId, name }) =>
                    `${accountPath(accountId)}/name/`
                    + encodeURIComponent(name),

                providesTags: (result, _error, { accountId }) => [

                    {
                        type: "CloudflareZone",
                        id: accountTag(accountId),
                    },

                    ...(result ? [{
                        type: "CloudflareZone" as const,
                        id: zoneTag(result),
                    }] : []),

                ],

            }),

            // GET BY STATUS

            getCloudflareZonesByStatus: builder.query<
                CloudflareZone[],
                ZoneStatusParams
            >({

                query: ({ accountId, status }) =>
                    `${accountPath(accountId)}/status/`
                    + encodeURIComponent(status),

                providesTags: (result, _error, { accountId }) => [

                    {
                        type: "CloudflareZone",
                        id: accountTag(accountId),
                    },

                    ...(result ?? []).map((zone) => ({
                        type: "CloudflareZone" as const,
                        id: zoneTag(zone),
                    })),

                ],

            }),

            // CREATE

            createCloudflareZone: builder.mutation<
                CloudflareZone,
                CreateZoneParams
            >({

                query: ({ accountId, body }) => ({

                    url: accountPath(accountId),
                    method: "POST",
                    body,

                }),

                invalidatesTags: (_result, error, { accountId }) =>
                    error ? [] : zoneListTags(accountId),

            }),

            // UPDATE

            updateCloudflareZone: builder.mutation<
                CloudflareZone,
                UpdateZoneParams
            >({

                query: ({ body, ...params }) => ({

                    url: zonePath(params),
                    method: "PATCH",
                    body,

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : zoneMutationTags(params),

            }),

            // DELETE

            deleteCloudflareZone: builder.mutation<
                void,
                ZoneIdentifier
            >({

                query: (params) => ({

                    url: zonePath(params),
                    method: "DELETE",

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : [

                        ...zoneMutationTags(params),

                        {
                            type: "CloudflareDnsRecord",
                        },

                    ],

            }),

            // SYNC ACCOUNT ZONES

            syncCloudflareZones: builder.mutation<
                CloudflareZone[],
                SyncZonesParams
            >({

                query: ({
                    accountId,
                    removeMissing = false,
                }) => ({

                    url: `${accountPath(accountId)}/sync`,
                    method: "POST",

                    params: {
                        removeMissing,
                    },

                }),

                invalidatesTags: (result, error, {
                    accountId,
                    removeMissing,
                }) =>

                    error ? [] : [

                        ...zoneListTags(accountId),

                        ...(result ?? []).map((zone) => ({
                            type: "CloudflareZone" as const,
                            id: zoneTag(zone),
                        })),

                        ...(removeMissing ? [
                            "CloudflareZone" as const,
                            "CloudflareDnsRecord" as const,
                        ] : []),

                    ],

            }),

            // SYNC SINGLE ZONE

            syncCloudflareZone: builder.mutation<
                CloudflareZone,
                ZoneIdentifier
            >({

                query: (params) => ({

                    url: `${zonePath(params)}/sync`,
                    method: "POST",

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : zoneMutationTags(params),

            }),

            // RAW METADATA

            getCloudflareZoneDetails: builder.query<
                ZoneRawDetails,
                ZoneIdentifier
            >({

                query: (params) =>
                    `${zonePath(params)}/details`,

                providesTags: (_result, _error, params) => [

                    {
                        type: "CloudflareZone",
                        id: zoneTag(params),
                    },

                ],

            }),

            // ACTIVATION CHECK

            triggerCloudflareZoneActivationCheck:
                builder.mutation<
                    unknown,
                    ZoneIdentifier
                >({

                    query: (params) => ({

                        url: `${zonePath(params)}/activation-check`,
                        method: "PUT",

                    }),

                    invalidatesTags: (_result, error, params) =>
                        error ? [] : zoneMutationTags(params),

                }),

            // GET ZONE SETTING

            getCloudflareZoneSetting: builder.query<
                CloudflareZoneSetting,
                ZoneSettingParams
            >({

                query: ({ settingId, ...params }) =>
                    `${zonePath(params)}/settings/`
                    + encodeURIComponent(settingId),

                providesTags: (_result, _error, params) => [

                    {
                        type: "CloudflareZone",
                        id: settingTag(params),
                    },

                    {
                        type: "CloudflareZone",
                        id: zoneTag(params),
                    },

                ],

            }),

            // UPDATE ZONE SETTING

            updateCloudflareZoneSetting: builder.mutation<
                CloudflareZoneSetting,
                UpdateZoneSettingParams
            >({

                query: ({
                    settingId,
                    body,
                    ...params
                }) => ({

                    url: `${zonePath(params)}/settings/`
                        + encodeURIComponent(settingId),

                    method: "PATCH",

                    body,

                }),

                invalidatesTags: (_result, error, params) =>
                    error ? [] : [

                        {
                            type: "CloudflareZone",
                            id: settingTag(params),
                        },

                    ],

            }),

        }),

        overrideExisting: false,

    });

export const {

    useGetCloudflareZonesQuery,
    useGetCloudflareZoneByIdQuery,
    useGetCloudflareZonesByAccountQuery,
    useGetCloudflareZoneQuery,
    useGetCloudflareZoneByNameQuery,
    useGetCloudflareZonesByStatusQuery,

    useCreateCloudflareZoneMutation,
    useUpdateCloudflareZoneMutation,
    useDeleteCloudflareZoneMutation,

    useSyncCloudflareZonesMutation,
    useSyncCloudflareZoneMutation,

    useGetCloudflareZoneDetailsQuery,

    useTriggerCloudflareZoneActivationCheckMutation,

    useGetCloudflareZoneSettingQuery,
    useUpdateCloudflareZoneSettingMutation,

} = cloudflareZoneApi;