import { baseApi } from "@/store/api/baseApi";

import type {
    GcpAccount,
    GcpOrganization,
    GcpOrganizationArgs,
    GcpSyncResponse,
    GcpAccountSyncResponse,
} from "../types/gcpOrganization.types";

const BASE = "/gcp/organizations";

const organizationUrl = ({
    accountId,
    organizationId,
}: GcpOrganizationArgs) =>
    `${BASE}/account/${accountId}/${encodeURIComponent(organizationId)}`;

export const gcpOrganizationApi = baseApi
    .enhanceEndpoints({
        addTagTypes: [
            "GcpAccount",
            "GcpOrganization",
            "GcpProject",
        ],
    })
    .injectEndpoints({
        endpoints: (builder) => ({

            getGcpAccounts: builder.query<GcpAccount[], void>({
                query: () => `${BASE}/accounts`,
                providesTags: ["GcpAccount"],
            }),

            getGcpAccount: builder.query<GcpAccount, number>({
                query: (accountId) =>
                    `${BASE}/accounts/${accountId}`,
                providesTags: ["GcpAccount"],
            }),

            deleteGcpAccount: builder.mutation<void, number>({
                query: (accountId) => ({
                    url: `${BASE}/accounts/${accountId}`,
                    method: "DELETE",
                }),
                invalidatesTags: [
                    "GcpAccount",
                    "GcpOrganization",
                    "GcpProject",
                ],
            }),

            getGcpOrganizations: builder.query<
                GcpOrganization[],
                void
            >({
                query: () => BASE,
                providesTags: ["GcpOrganization"],
            }),

            getGcpOrganizationsByAccount: builder.query<
                GcpOrganization[],
                number
            >({
                query: (accountId) =>
                    `${BASE}/account/${accountId}`,
                providesTags: ["GcpOrganization"],
            }),

            getGcpOrganizationById: builder.query<
                GcpOrganization,
                number
            >({
                query: (id) => `${BASE}/id/${id}`,
                providesTags: ["GcpOrganization"],
            }),

            getGcpOrganization: builder.query<
                GcpOrganization,
                GcpOrganizationArgs
            >({
                query: organizationUrl,
                providesTags: ["GcpOrganization"],
            }),

            getGcpOrganizationDetails: builder.query<
                Record<string, unknown>,
                GcpOrganizationArgs
            >({
                query: (args) =>
                    `${organizationUrl(args)}/details`,
            }),

            syncAllGcpOrganizations: builder.mutation<
                GcpSyncResponse,
                void
            >({
                query: () => ({
                    url: `${BASE}/sync-all`,
                    method: "POST",
                    timeout: 300000,
                }),
                invalidatesTags: [
                    "GcpAccount",
                    "GcpOrganization",
                ],
            }),

            syncGcpAccountOrganizations: builder.mutation<
                GcpAccountSyncResponse,
                number
            >({
                query: (accountId) => ({
                    url: `${BASE}/account/${accountId}/sync`,
                    method: "POST",
                    timeout: 120000,
                }),
                invalidatesTags: [
                    "GcpAccount",
                    "GcpOrganization",
                ],
            }),

            syncGcpOrganization: builder.mutation<
                GcpOrganization,
                GcpOrganizationArgs
            >({
                query: (args) => ({
                    url: `${organizationUrl(args)}/sync`,
                    method: "POST",
                }),
                invalidatesTags: [
                    "GcpAccount",
                    "GcpOrganization",
                ],
            }),

            getGcpOrganizationIamPolicy: builder.query<
                Record<string, unknown>,
                GcpOrganizationArgs
            >({
                query: (args) =>
                    `${organizationUrl(args)}/iam-policy`,
            }),

            testGcpOrganizationPermissions: builder.mutation<
                { permissions?: string[] },
                GcpOrganizationArgs & {
                    permissions: string[];
                }
            >({
                query: ({ permissions, ...args }) => ({
                    url: `${organizationUrl(args)}/permissions/test`,
                    method: "POST",
                    body: { permissions },
                }),
            }),
        }),

        overrideExisting: false,
    });

export const {
    useGetGcpAccountsQuery,
    useGetGcpAccountQuery,
    useDeleteGcpAccountMutation,
    useGetGcpOrganizationsQuery,
    useGetGcpOrganizationsByAccountQuery,
    useGetGcpOrganizationByIdQuery,
    useGetGcpOrganizationQuery,
    useGetGcpOrganizationDetailsQuery,
    useSyncAllGcpOrganizationsMutation,
    useSyncGcpAccountOrganizationsMutation,
    useSyncGcpOrganizationMutation,
    useGetGcpOrganizationIamPolicyQuery,
    useTestGcpOrganizationPermissionsMutation,
} = gcpOrganizationApi;