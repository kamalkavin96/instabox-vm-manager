import { baseApi } from "@/store/api/baseApi";

import type {
    OracleTenancy,
    OracleRegion,
    OracleAvailableRegion,
    OracleIamUser,
    OracleTenancyMetadata,
    OracleCredentialVerificationResponse,
} from "../types/tenancy.types";

const BASE_URL = "/oracle/tenancies";

const tenancyPath = (tenancyId: string) =>
    `${BASE_URL}/${encodeURIComponent(tenancyId)}`;

export const oracleTenancyApi = baseApi
    .enhanceEndpoints({
        addTagTypes: [
            "OracleTenancy",
            "OracleCompartment",
            "OracleInstance",
        ],
    })
    .injectEndpoints({
        endpoints: (builder) => ({

            getOracleTenancies: builder.query<
                OracleTenancy[],
                void
            >({
                query: () => BASE_URL,

                providesTags: (result) => [
                    { type: "OracleTenancy", id: "LIST" },

                    ...(result ?? []).map((tenancy) => ({
                        type: "OracleTenancy" as const,
                        id: tenancy.tenancyId,
                    })),
                ],
            }),

            getOracleTenancy: builder.query<
                OracleTenancy,
                string
            >({
                query: tenancyPath,

                providesTags: (_result, _error, tenancyId) => [
                    { type: "OracleTenancy", id: tenancyId },
                ],
            }),

            getOracleTenancyById: builder.query<
                OracleTenancy,
                number
            >({
                query: (id) => `${BASE_URL}/id/${id}`,

                providesTags: (result) =>
                    result
                        ? [{
                            type: "OracleTenancy",
                            id: result.tenancyId,
                        }]
                        : [],
            }),

            deleteOracleTenancy: builder.mutation<
                void,
                string
            >({
                query: (tenancyId) => ({
                    url: tenancyPath(tenancyId),
                    method: "DELETE",
                }),

                invalidatesTags: (_result, error, tenancyId) =>
                    error
                        ? []
                        : [
                            {
                                type: "OracleTenancy",
                                id: "LIST",
                            },
                            {
                                type: "OracleTenancy",
                                id: tenancyId,
                            },
                            "OracleCompartment",
                            "OracleInstance",
                        ],
            }),

            syncOracleTenancy: builder.mutation<
                OracleTenancy,
                string
            >({
                query: (tenancyId) => ({
                    url: `${tenancyPath(tenancyId)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (_result, error, tenancyId) =>
                    error
                        ? []
                        : [
                            { type: "OracleTenancy", id: "LIST" },
                            { type: "OracleTenancy", id: tenancyId },
                        ],
            }),

            verifyOracleTenancy: builder.mutation<
                OracleCredentialVerificationResponse,
                string
            >({
                query: (tenancyId) => ({
                    url: `${tenancyPath(tenancyId)}/verify`,
                    method: "POST",
                }),

                invalidatesTags: (_result, _error, tenancyId) => [
                    { type: "OracleTenancy", id: "LIST" },
                    { type: "OracleTenancy", id: tenancyId },
                ],
            }),

            getOracleTenancyDetails: builder.query<
                OracleTenancyMetadata,
                string
            >({
                query: (tenancyId) =>
                    `${tenancyPath(tenancyId)}/details`,

                providesTags: (_result, _error, tenancyId) => [
                    { type: "OracleTenancy", id: tenancyId },
                ],
            }),

            getOracleSubscribedRegions: builder.query<
                OracleRegion[],
                string
            >({
                query: (tenancyId) =>
                    `${tenancyPath(tenancyId)}/regions`,

                providesTags: (_result, _error, tenancyId) => [
                    { type: "OracleTenancy", id: tenancyId },
                ],
            }),

            getOracleAvailableRegions: builder.query<
                OracleAvailableRegion[],
                string
            >({
                query: (tenancyId) =>
                    `${tenancyPath(tenancyId)}/regions/available`,

                providesTags: (_result, _error, tenancyId) => [
                    { type: "OracleTenancy", id: tenancyId },
                ],
            }),

            getOracleTenancyUser: builder.query<
                OracleIamUser,
                string
            >({
                query: (tenancyId) =>
                    `${tenancyPath(tenancyId)}/user`,

                providesTags: (_result, _error, tenancyId) => [
                    { type: "OracleTenancy", id: tenancyId },
                ],
            }),

            getOracleTenanciesByRegion: builder.query<
                OracleTenancy[],
                string
            >({
                query: (region) =>
                    `${BASE_URL}/region/${encodeURIComponent(region)}`,

                providesTags: ["OracleTenancy"],
            }),

            getOracleTenanciesByStatus: builder.query<
                OracleTenancy[],
                boolean
            >({
                query: (verified) =>
                    `${BASE_URL}/status/${verified}`,

                providesTags: ["OracleTenancy"],
            }),
        }),

        overrideExisting: false,
    });

export const {
    useGetOracleTenanciesQuery,
    useGetOracleTenancyQuery,
    useGetOracleTenancyByIdQuery,
    useDeleteOracleTenancyMutation,
    useSyncOracleTenancyMutation,
    useVerifyOracleTenancyMutation,
    useGetOracleTenancyDetailsQuery,
    useGetOracleSubscribedRegionsQuery,
    useGetOracleAvailableRegionsQuery,
    useGetOracleTenancyUserQuery,
    useGetOracleTenanciesByRegionQuery,
    useGetOracleTenanciesByStatusQuery,
} = oracleTenancyApi;