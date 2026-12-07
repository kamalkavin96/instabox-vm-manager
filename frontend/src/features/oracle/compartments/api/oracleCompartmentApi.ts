import { baseApi } from "@/store/api/baseApi";

import type {
    OracleCompartment,
    OracleCompartmentTree,
    CompartmentIdentifier,
    OracleCompartmentCreateRequest,
    OracleCompartmentUpdateRequest,
    OracleCompartmentMoveRequest,
    OracleCompartmentOperationResponse,
} from "../types/compartment.types";

const BASE_URL = "/oracle/compartments";

const tenancyPath = (tenancyId: string) =>
    `${BASE_URL}/tenancy/${encodeURIComponent(tenancyId)}`;

const compartmentPath = ({
    tenancyId,
    compartmentId,
}: CompartmentIdentifier) =>
    `${tenancyPath(tenancyId)}/${encodeURIComponent(compartmentId)}`;

const tenancyTag = (tenancyId: string) => ({
    type: "OracleCompartment" as const,
    id: `TENANCY:${tenancyId}`,
});

const compartmentTag = ({
    tenancyId,
    compartmentId,
}: CompartmentIdentifier) => ({
    type: "OracleCompartment" as const,
    id: `${tenancyId}:${compartmentId}`,
});

const listTag = {
    type: "OracleCompartment" as const,
    id: "LIST",
};

export const oracleCompartmentApi = baseApi
    .enhanceEndpoints({
        addTagTypes: ["OracleCompartment"],
    })
    .injectEndpoints({

        endpoints: (builder) => ({

            getOracleCompartments: builder.query<
                OracleCompartment[],
                void
            >({
                query: () => BASE_URL,

                providesTags: (result) => [
                    listTag,
                    ...(result ?? []).map(compartmentTag),
                ],
            }),

            getOracleCompartmentById: builder.query<
                OracleCompartment,
                number
            >({
                query: (id) => `${BASE_URL}/id/${id}`,

                providesTags: (result) =>
                    result ? [compartmentTag(result)] : [],
            }),

            getOracleCompartmentsByTenancy: builder.query<
                OracleCompartment[],
                string
            >({
                query: tenancyPath,

                providesTags: (result, _error, tenancyId) => [
                    tenancyTag(tenancyId),
                    ...(result ?? []).map(compartmentTag),
                ],
            }),

            getOracleCompartment: builder.query<
                OracleCompartment,
                CompartmentIdentifier
            >({
                query: compartmentPath,

                providesTags: (_result, _error, args) => [
                    compartmentTag(args),
                ],
            }),

            getOracleCompartmentTree: builder.query<
                OracleCompartmentTree[],
                string
            >({
                query: (tenancyId) =>
                    `${tenancyPath(tenancyId)}/tree`,

                providesTags: (_result, _error, tenancyId) => [
                    tenancyTag(tenancyId),
                ],
            }),

            getOracleCompartmentChildren: builder.query<
                OracleCompartment[],
                CompartmentIdentifier
            >({
                query: (args) =>
                    `${compartmentPath(args)}/children`,

                providesTags: (_result, _error, args) => [
                    tenancyTag(args.tenancyId),
                ],
            }),

            getOracleCompartmentsByStatus: builder.query<
                OracleCompartment[],
                { tenancyId: string; status: string }
            >({
                query: ({ tenancyId, status }) =>
                    `${tenancyPath(tenancyId)}/status/${encodeURIComponent(status)}`,

                providesTags: (_result, _error, args) => [
                    tenancyTag(args.tenancyId),
                ],
            }),

            getOracleCompartmentDetails: builder.query<
                Record<string, unknown>,
                CompartmentIdentifier
            >({
                query: (args) =>
                    `${compartmentPath(args)}/details`,

                providesTags: (_result, _error, args) => [
                    compartmentTag(args),
                ],
            }),

            createOracleCompartment: builder.mutation<
                OracleCompartment,
                {
                    tenancyId: string;
                    body: OracleCompartmentCreateRequest;
                }
            >({
                query: ({ tenancyId, body }) => ({
                    url: tenancyPath(tenancyId),
                    method: "POST",
                    body,
                }),

                invalidatesTags: (_result, error, args) =>
                    error ? [] : [
                        listTag,
                        tenancyTag(args.tenancyId),
                    ],
            }),

            updateOracleCompartment: builder.mutation<
                OracleCompartment,
                CompartmentIdentifier & {
                    body: OracleCompartmentUpdateRequest;
                }
            >({
                query: ({ body, ...args }) => ({
                    url: compartmentPath(args),
                    method: "PUT",
                    body,
                }),

                invalidatesTags: (_result, error, args) =>
                    error ? [] : [
                        listTag,
                        tenancyTag(args.tenancyId),
                        compartmentTag(args),
                    ],
            }),

            deleteOracleCompartment: builder.mutation<
                OracleCompartmentOperationResponse,
                CompartmentIdentifier
            >({
                query: (args) => ({
                    url: compartmentPath(args),
                    method: "DELETE",
                }),

                invalidatesTags: (_result, error, args) =>
                    error ? [] : [
                        listTag,
                        tenancyTag(args.tenancyId),
                        compartmentTag(args),
                    ],
            }),

            moveOracleCompartment: builder.mutation<
                OracleCompartmentOperationResponse,
                CompartmentIdentifier & {
                    body: OracleCompartmentMoveRequest;
                }
            >({
                query: ({ body, ...args }) => ({
                    url: `${compartmentPath(args)}/move`,
                    method: "POST",
                    body,
                }),

                invalidatesTags: (_result, error, args) =>
                    error ? [] : [
                        listTag,
                        tenancyTag(args.tenancyId),
                        compartmentTag(args),
                    ],
            }),

            syncOracleCompartments: builder.mutation<
                OracleCompartment[],
                string
            >({
                query: (tenancyId) => ({
                    url: `${tenancyPath(tenancyId)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (_result, error) =>
                    error ? [] : ["OracleCompartment"],
            }),

            syncOracleCompartment: builder.mutation<
                OracleCompartment,
                CompartmentIdentifier
            >({
                query: (args) => ({
                    url: `${compartmentPath(args)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (_result, error, args) =>
                    error ? [] : [
                        listTag,
                        tenancyTag(args.tenancyId),
                        compartmentTag(args),
                    ],
            }),
        }),

        overrideExisting: false,
    });

export const {
    useGetOracleCompartmentsQuery,
    useGetOracleCompartmentByIdQuery,
    useGetOracleCompartmentsByTenancyQuery,
    useGetOracleCompartmentQuery,
    useGetOracleCompartmentTreeQuery,
    useGetOracleCompartmentChildrenQuery,
    useGetOracleCompartmentsByStatusQuery,
    useGetOracleCompartmentDetailsQuery,
    useCreateOracleCompartmentMutation,
    useUpdateOracleCompartmentMutation,
    useDeleteOracleCompartmentMutation,
    useMoveOracleCompartmentMutation,
    useSyncOracleCompartmentsMutation,
    useSyncOracleCompartmentMutation,
} = oracleCompartmentApi;