import { baseApi } from "@/store/api/baseApi";

import type {
    OracleHeatWave,
    HeatWaveIdentifier,
    HeatWaveScope,
    HeatWaveAction,
    HeatWaveUpdateRequest,
    HeatWaveClusterRequest,
    HeatWaveCluster,
    HeatWaveSyncResponse,
    HeatWaveOperationResponse,
} from "../types/heatwave.types";

const BASE_URL = "/oracle/heatwave";

const tenancyPath = (tenancyId: string) =>
    `${BASE_URL}/tenancy/${encodeURIComponent(tenancyId)}`;

const dbPath = ({
    tenancyId,
    dbSystemId,
}: HeatWaveIdentifier) =>
    `${tenancyPath(tenancyId)}/${encodeURIComponent(dbSystemId)}`;

export const oracleHeatWaveApi = baseApi

    .enhanceEndpoints({
        addTagTypes: ["OracleHeatWave"],
    })

    .injectEndpoints({

        endpoints: (builder) => ({

            getOracleHeatWaveSystems: builder.query<
                OracleHeatWave[],
                void
            >({
                query: () => BASE_URL,
                providesTags: ["OracleHeatWave"],
            }),

            getOracleHeatWaveById: builder.query<
                OracleHeatWave,
                number
            >({
                query: (id) => `${BASE_URL}/id/${id}`,
                providesTags: ["OracleHeatWave"],
            }),

            getOracleHeatWaveByTenancy: builder.query<
                OracleHeatWave[],
                string
            >({
                query: tenancyPath,
                providesTags: ["OracleHeatWave"],
            }),

            getOracleHeatWaveByCompartment: builder.query<
                OracleHeatWave[],
                {
                    tenancyId: string;
                    compartmentId: string;
                }
            >({
                query: ({ tenancyId, compartmentId }) =>
                    `${tenancyPath(tenancyId)}/compartment/${encodeURIComponent(compartmentId)}`,

                providesTags: ["OracleHeatWave"],
            }),

            getOracleHeatWaveByRegion: builder.query<
                OracleHeatWave[],
                {
                    tenancyId: string;
                    region: string;
                }
            >({
                query: ({ tenancyId, region }) =>
                    `${tenancyPath(tenancyId)}/region/${encodeURIComponent(region)}`,

                providesTags: ["OracleHeatWave"],
            }),

            getOracleHeatWave: builder.query<
                OracleHeatWave,
                HeatWaveIdentifier
            >({
                query: dbPath,
                providesTags: ["OracleHeatWave"],
            }),

            getOracleHeatWaveDetails: builder.query<
                Record<string, unknown>,
                HeatWaveIdentifier
            >({
                query: (args) => `${dbPath(args)}/details`,
                providesTags: ["OracleHeatWave"],
            }),

            syncAllOracleHeatWave: builder.mutation<
                HeatWaveSyncResponse,
                void
            >({
                query: () => ({
                    url: `${BASE_URL}/sync-all`,
                    method: "POST",
                    timeout: 600_000,
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

            syncOracleHeatWaveTenancy: builder.mutation<
                HeatWaveSyncResponse,
                string
            >({
                query: (tenancyId) => ({
                    url: `${tenancyPath(tenancyId)}/sync-all`,
                    method: "POST",
                    timeout: 300_000,
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

            syncOracleHeatWaveScope: builder.mutation<
                HeatWaveSyncResponse,
                HeatWaveScope
            >({
                query: ({ tenancyId, ...params }) => ({
                    url: `${tenancyPath(tenancyId)}/sync`,
                    method: "POST",
                    params,
                    timeout: 300_000,
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

            syncOracleHeatWave: builder.mutation<
                OracleHeatWave,
                HeatWaveIdentifier
            >({
                query: (args) => ({
                    url: `${dbPath(args)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

            updateOracleHeatWave: builder.mutation<
                HeatWaveOperationResponse,
                HeatWaveIdentifier & {
                    body: HeatWaveUpdateRequest;
                }
            >({
                query: ({ body, ...args }) => ({
                    url: dbPath(args),
                    method: "PUT",
                    body,
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

            executeOracleHeatWaveAction: builder.mutation<
                HeatWaveOperationResponse,
                HeatWaveIdentifier & {
                    action: HeatWaveAction;
                }
            >({
                query: ({ action, ...args }) => ({
                    url: `${dbPath(args)}/actions/${action}`,
                    method: "POST",
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

            deleteOracleHeatWave: builder.mutation<
                HeatWaveOperationResponse,
                HeatWaveIdentifier
            >({
                query: (args) => ({
                    url: dbPath(args),
                    method: "DELETE",
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

            getOracleHeatWaveCluster: builder.query<
                HeatWaveCluster,
                HeatWaveIdentifier
            >({
                query: (args) => `${dbPath(args)}/cluster`,
                providesTags: ["OracleHeatWave"],
            }),

            addOracleHeatWaveCluster: builder.mutation<
                HeatWaveOperationResponse,
                HeatWaveIdentifier & {
                    body: HeatWaveClusterRequest;
                }
            >({
                query: ({ body, ...args }) => ({
                    url: `${dbPath(args)}/cluster`,
                    method: "POST",
                    body,
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

            resizeOracleHeatWaveCluster: builder.mutation<
                HeatWaveOperationResponse,
                HeatWaveIdentifier & {
                    clusterSize: number;
                }
            >({
                query: ({ clusterSize, ...args }) => ({
                    url: `${dbPath(args)}/cluster`,
                    method: "PUT",
                    params: { clusterSize },
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

            deleteOracleHeatWaveCluster: builder.mutation<
                HeatWaveOperationResponse,
                HeatWaveIdentifier
            >({
                query: (args) => ({
                    url: `${dbPath(args)}/cluster`,
                    method: "DELETE",
                }),

                invalidatesTags: ["OracleHeatWave"],
            }),

        }),

        overrideExisting: false,

    });

export const {

    useGetOracleHeatWaveSystemsQuery,

    useGetOracleHeatWaveByIdQuery,

    useGetOracleHeatWaveByTenancyQuery,

    useGetOracleHeatWaveByCompartmentQuery,

    useGetOracleHeatWaveByRegionQuery,

    useGetOracleHeatWaveQuery,

    useGetOracleHeatWaveDetailsQuery,

    useSyncAllOracleHeatWaveMutation,

    useSyncOracleHeatWaveTenancyMutation,

    useSyncOracleHeatWaveScopeMutation,

    useSyncOracleHeatWaveMutation,

    useUpdateOracleHeatWaveMutation,

    useExecuteOracleHeatWaveActionMutation,

    useDeleteOracleHeatWaveMutation,

    useGetOracleHeatWaveClusterQuery,

    useAddOracleHeatWaveClusterMutation,

    useResizeOracleHeatWaveClusterMutation,

    useDeleteOracleHeatWaveClusterMutation,

} = oracleHeatWaveApi;