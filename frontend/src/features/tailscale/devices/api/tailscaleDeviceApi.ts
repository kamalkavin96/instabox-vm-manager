import { baseApi } from "@/store/api/baseApi";

import type {
    TailscaleDevice,
    TailscaleDeviceArgs,
    TailscaleDeviceRoutes,
    TailscaleDeviceSyncResponse,
} from "../types/tailscaleDevice.types";

const BASE_URL = "/tailscale/devices";

const deviceUrl = ({
    accountId,
    deviceId,
}: TailscaleDeviceArgs) =>
    `${BASE_URL}/account/${accountId}/${encodeURIComponent(deviceId)}`;

export const tailscaleDeviceApi = baseApi

    .enhanceEndpoints({
        addTagTypes: ["TailscaleDevice"],
    })

    .injectEndpoints({

        endpoints: builder => ({

            getTailscaleDevices: builder.query<
                TailscaleDevice[],
                void
            >({
                query: () => BASE_URL,
                providesTags: ["TailscaleDevice"],
            }),

            getTailscaleDevicesByAccount: builder.query<
                TailscaleDevice[],
                number
            >({
                query: accountId =>
                    `${BASE_URL}/account/${accountId}`,

                providesTags: ["TailscaleDevice"],
            }),

            getTailscaleDeviceById: builder.query<
                TailscaleDevice,
                number
            >({
                query: id => `${BASE_URL}/id/${id}`,
                providesTags: ["TailscaleDevice"],
            }),

            getTailscaleDevice: builder.query<
                TailscaleDevice,
                TailscaleDeviceArgs
            >({
                query: deviceUrl,
                providesTags: ["TailscaleDevice"],
            }),

            getTailscaleDeviceDetails: builder.query<
                Record<string, unknown>,
                TailscaleDeviceArgs
            >({
                query: args =>
                    `${deviceUrl(args)}/details`,

                providesTags: ["TailscaleDevice"],
            }),

            syncAllTailscaleDevices: builder.mutation<
                TailscaleDeviceSyncResponse,
                { removeMissing?: boolean } | void
            >({
                query: args => ({
                    url: `${BASE_URL}/sync-all`,
                    method: "POST",
                    params: {
                        removeMissing:
                            args?.removeMissing ?? false,
                    },
                    timeout: 300000,
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),

            syncTailscaleAccountDevices: builder.mutation<
                number,
                number
            >({
                query: accountId => ({
                    url: `${BASE_URL}/account/${accountId}/sync`,
                    method: "POST",
                    timeout: 120000,
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),

            syncTailscaleDevice: builder.mutation<
                TailscaleDevice,
                TailscaleDeviceArgs
            >({
                query: args => ({
                    url: `${deviceUrl(args)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),

            renameTailscaleDevice: builder.mutation<
                TailscaleDevice,
                TailscaleDeviceArgs & { name: string }
            >({
                query: ({ name, ...args }) => ({
                    url: `${deviceUrl(args)}/name`,
                    method: "PUT",
                    body: { name },
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),

            updateTailscaleDeviceTags: builder.mutation<
                TailscaleDevice,
                TailscaleDeviceArgs & { tags: string[] }
            >({
                query: ({ tags, ...args }) => ({
                    url: `${deviceUrl(args)}/tags`,
                    method: "PUT",
                    body: { tags },
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),

            updateTailscaleDeviceAuthorization: builder.mutation<
                TailscaleDevice,
                TailscaleDeviceArgs & { authorized: boolean }
            >({
                query: ({ authorized, ...args }) => ({
                    url: `${deviceUrl(args)}/authorization`,
                    method: "PUT",
                    body: { authorized },
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),

            updateTailscaleDeviceKeyExpiry: builder.mutation<
                TailscaleDevice,
                TailscaleDeviceArgs & {
                    keyExpiryDisabled: boolean;
                }
            >({
                query: ({ keyExpiryDisabled, ...args }) => ({
                    url: `${deviceUrl(args)}/key-expiry`,
                    method: "PUT",
                    body: { keyExpiryDisabled },
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),

            expireTailscaleDeviceKey: builder.mutation<
                TailscaleDevice,
                TailscaleDeviceArgs
            >({
                query: args => ({
                    url: `${deviceUrl(args)}/expire`,
                    method: "POST",
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),

            getTailscaleDeviceRoutes: builder.query<
                TailscaleDeviceRoutes,
                TailscaleDeviceArgs
            >({
                query: args =>
                    `${deviceUrl(args)}/routes`,

                providesTags: ["TailscaleDevice"],
            }),

            updateTailscaleDeviceRoutes: builder.mutation<
                TailscaleDeviceRoutes,
                TailscaleDeviceArgs & { routes: string[] }
            >({
                query: ({ routes, ...args }) => ({
                    url: `${deviceUrl(args)}/routes`,
                    method: "PUT",
                    body: { routes },
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),

            deleteTailscaleDevice: builder.mutation<
                void,
                TailscaleDeviceArgs
            >({
                query: args => ({
                    url: deviceUrl(args),
                    method: "DELETE",
                }),

                invalidatesTags: ["TailscaleDevice"],
            }),
        }),
    });

export const {
    useGetTailscaleDevicesQuery,
    useGetTailscaleDevicesByAccountQuery,
    useGetTailscaleDeviceByIdQuery,
    useGetTailscaleDeviceQuery,
    useGetTailscaleDeviceDetailsQuery,
    useSyncAllTailscaleDevicesMutation,
    useSyncTailscaleAccountDevicesMutation,
    useSyncTailscaleDeviceMutation,
    useRenameTailscaleDeviceMutation,
    useUpdateTailscaleDeviceTagsMutation,
    useUpdateTailscaleDeviceAuthorizationMutation,
    useUpdateTailscaleDeviceKeyExpiryMutation,
    useExpireTailscaleDeviceKeyMutation,
    useGetTailscaleDeviceRoutesQuery,
    useUpdateTailscaleDeviceRoutesMutation,
    useDeleteTailscaleDeviceMutation,
} = tailscaleDeviceApi;