import { baseApi } from "@/store/api/baseApi";

import type {
    OracleInstance,
    InstanceIdentifier,
    InstanceScope,
    InstanceAction,
    InstanceCreateRequest,
    InstanceUpdateRequest,
    OracleInstanceSyncResponse,
    OracleAvailabilityDomain,
    OracleFaultDomain,
    OracleShape,
    OracleImage,
    OracleVcn,
    OracleSubnet,
} from "../types/instance.types";

import type {
    OracleGlobalInstanceSyncResponse,
} from "../types/instance.types";


// ======================================================
// API Paths
// ======================================================

const BASE_URL = "/oracle/instances";

const tenancyPath = (tenancyId: string) =>
    `${BASE_URL}/tenancy/${encodeURIComponent(tenancyId)}`;

const instancePath = ({
    tenancyId,
    instanceId,
}: InstanceIdentifier) =>
    `${tenancyPath(tenancyId)}/${encodeURIComponent(instanceId)}`;

const catalogPath = (
    tenancyId: string,
    resource: string,
) =>
    `${tenancyPath(tenancyId)}/catalog/${resource}`;


// ======================================================
// RTK Query API
// ======================================================

export const oracleInstanceApi = baseApi

    .enhanceEndpoints({

        addTagTypes: ["OracleInstance"],

    })

    .injectEndpoints({

        endpoints: (builder) => ({

            // ==========================================
            // SYNC ALL INSTANCES
            // ==========================================

            syncAllOracleInstances: builder.mutation<
    OracleGlobalInstanceSyncResponse,
    void
>({

    query: () => ({

        url: `${BASE_URL}/sync-all`,

        method: "POST",

        timeout: 600_000,

    }),

    invalidatesTags: ["OracleInstance"],

}),


            // ==========================================
            // GET ALL INSTANCES
            // ==========================================

            getOracleInstances: builder.query<
                OracleInstance[],
                void
            >({

                query: () => BASE_URL,

                providesTags: ["OracleInstance"],

            }),


            // ==========================================
            // GET BY DATABASE ID
            // ==========================================

            getOracleInstanceById: builder.query<
                OracleInstance,
                number
            >({

                query: (id) => `${BASE_URL}/id/${id}`,

                providesTags: ["OracleInstance"],

            }),


            // ==========================================
            // GET BY TENANCY
            // ==========================================

            getOracleInstancesByTenancy: builder.query<
                OracleInstance[],
                string
            >({

                query: tenancyPath,

                providesTags: ["OracleInstance"],

            }),


            // ==========================================
            // GET BY COMPARTMENT
            // ==========================================

            getOracleInstancesByCompartment: builder.query<
                OracleInstance[],
                {
                    tenancyId: string;
                    compartmentId: string;
                }
            >({

                query: ({
                    tenancyId,
                    compartmentId,
                }) =>
                    `${tenancyPath(tenancyId)}/compartment/${encodeURIComponent(compartmentId)}`,

                providesTags: ["OracleInstance"],

            }),


            // ==========================================
            // GET BY REGION
            // ==========================================

            getOracleInstancesByRegion: builder.query<
                OracleInstance[],
                {
                    tenancyId: string;
                    region: string;
                }
            >({

                query: ({
                    tenancyId,
                    region,
                }) =>
                    `${tenancyPath(tenancyId)}/region/${encodeURIComponent(region)}`,

                providesTags: ["OracleInstance"],

            }),


            // ==========================================
            // GET SINGLE INSTANCE
            // ==========================================

            getOracleInstance: builder.query<
                OracleInstance,
                InstanceIdentifier
            >({

                query: instancePath,

                providesTags: ["OracleInstance"],

            }),


            // ==========================================
            // GET INSTANCE DETAILS
            // ==========================================

            getOracleInstanceDetails: builder.query<
                Record<string, unknown>,
                InstanceIdentifier
            >({

                query: (args) =>
                    `${instancePath(args)}/details`,

                providesTags: ["OracleInstance"],

            }),


            // ==========================================
            // CREATE INSTANCE
            // ==========================================

            createOracleInstance: builder.mutation<
                OracleInstance,
                {
                    tenancyId: string;
                    body: InstanceCreateRequest;
                }
            >({

                query: ({
                    tenancyId,
                    body,
                }) => ({

                    url: tenancyPath(tenancyId),

                    method: "POST",

                    body,

                }),

                invalidatesTags: ["OracleInstance"],

            }),


            // ==========================================
            // UPDATE INSTANCE
            // ==========================================

            updateOracleInstance: builder.mutation<
                OracleInstance,
                InstanceIdentifier & {
                    body: InstanceUpdateRequest;
                }
            >({

                query: ({
                    body,
                    ...args
                }) => ({

                    url: instancePath(args),

                    method: "PUT",

                    body,

                }),

                invalidatesTags: ["OracleInstance"],

            }),


            // ==========================================
            // EXECUTE INSTANCE ACTION
            // ==========================================

            executeOracleInstanceAction: builder.mutation<
                OracleInstance,
                InstanceIdentifier & {
                    action: InstanceAction;
                }
            >({

                query: ({
                    action,
                    ...args
                }) => ({

                    url: `${instancePath(args)}/actions/${action}`,

                    method: "POST",

                }),

                invalidatesTags: ["OracleInstance"],

            }),


            // ==========================================
            // TERMINATE INSTANCE
            // ==========================================

            terminateOracleInstance: builder.mutation<
                void,
                InstanceIdentifier & {
                    preserveBootVolume: boolean;
                }
            >({

                query: ({
                    preserveBootVolume,
                    ...args
                }) => ({

                    url: instancePath(args),

                    method: "DELETE",

                    params: {
                        preserveBootVolume,
                    },

                }),

                invalidatesTags: ["OracleInstance"],

            }),


            // ==========================================
            // TENANCY-WIDE SYNCHRONIZATION
            // ==========================================

            syncOracleTenancyInstances: builder.mutation<
                OracleInstanceSyncResponse,
                string
            >({

                query: (tenancyId) => ({

                    url: `${tenancyPath(tenancyId)}/sync-all`,

                    method: "POST",

                    timeout: 300_000,

                }),

                invalidatesTags: ["OracleInstance"],

            }),


            // ==========================================
            // COMPARTMENT AND REGION SYNCHRONIZATION
            // ==========================================

            syncOracleInstances: builder.mutation<
                OracleInstance[],
                InstanceScope
            >({

                query: ({
                    tenancyId,
                    ...params
                }) => ({

                    url: `${tenancyPath(tenancyId)}/sync`,

                    method: "POST",

                    params,

                    timeout: 300_000,

                }),

                invalidatesTags: ["OracleInstance"],

            }),


            // ==========================================
            // SINGLE INSTANCE SYNCHRONIZATION
            // ==========================================

            syncOracleInstance: builder.mutation<
                OracleInstance,
                InstanceIdentifier
            >({

                query: (args) => ({

                    url: `${instancePath(args)}/sync`,

                    method: "POST",

                }),

                invalidatesTags: ["OracleInstance"],

            }),


            // ==========================================
            // AVAILABILITY DOMAINS
            // ==========================================

            getOracleAvailabilityDomains: builder.query<
                OracleAvailabilityDomain[],
                {
                    tenancyId: string;
                    region: string;
                }
            >({

                query: ({
                    tenancyId,
                    ...params
                }) => ({

                    url: catalogPath(
                        tenancyId,
                        "availability-domains",
                    ),

                    params,

                }),

            }),


            // ==========================================
            // FAULT DOMAINS
            // ==========================================

            getOracleFaultDomains: builder.query<
                OracleFaultDomain[],
                {
                    tenancyId: string;
                    region: string;
                    availabilityDomain: string;
                }
            >({

                query: ({
                    tenancyId,
                    ...params
                }) => ({

                    url: catalogPath(
                        tenancyId,
                        "fault-domains",
                    ),

                    params,

                }),

            }),


            // ==========================================
            // COMPUTE SHAPES
            // ==========================================

            getOracleShapes: builder.query<
                OracleShape[],
                InstanceScope & {
                    availabilityDomain?: string;
                    imageId?: string;
                }
            >({

                query: ({
                    tenancyId,
                    ...params
                }) => ({

                    url: catalogPath(
                        tenancyId,
                        "shapes",
                    ),

                    params,

                }),

            }),


            // ==========================================
            // OPERATING SYSTEM IMAGES
            // ==========================================

            getOracleImages: builder.query<
                OracleImage[],
                InstanceScope & {
                    shape?: string;
                }
            >({

                query: ({
                    tenancyId,
                    ...params
                }) => ({

                    url: catalogPath(
                        tenancyId,
                        "images",
                    ),

                    params,

                }),

            }),


            // ==========================================
            // VIRTUAL CLOUD NETWORKS
            // ==========================================

            getOracleVcns: builder.query<
                OracleVcn[],
                InstanceScope
            >({

                query: ({
                    tenancyId,
                    ...params
                }) => ({

                    url: catalogPath(
                        tenancyId,
                        "vcns",
                    ),

                    params,

                }),

            }),


            // ==========================================
            // SUBNETS
            // ==========================================

            getOracleSubnets: builder.query<
                OracleSubnet[],
                InstanceScope & {
                    vcnId?: string;
                }
            >({

                query: ({
                    tenancyId,
                    ...params
                }) => ({

                    url: catalogPath(
                        tenancyId,
                        "subnets",
                    ),

                    params,

                }),

            }),

        }),

        overrideExisting: false,

    });


// ======================================================
// Export Hooks
// ======================================================

export const {

    useSyncAllOracleInstancesMutation,

    useGetOracleInstancesQuery,

    useGetOracleInstanceByIdQuery,

    useGetOracleInstancesByTenancyQuery,

    useGetOracleInstancesByCompartmentQuery,

    useGetOracleInstancesByRegionQuery,

    useGetOracleInstanceQuery,

    useGetOracleInstanceDetailsQuery,

    useCreateOracleInstanceMutation,

    useUpdateOracleInstanceMutation,

    useExecuteOracleInstanceActionMutation,

    useTerminateOracleInstanceMutation,

    useSyncOracleTenancyInstancesMutation,

    useSyncOracleInstancesMutation,

    useSyncOracleInstanceMutation,

    useGetOracleAvailabilityDomainsQuery,

    useGetOracleFaultDomainsQuery,

    useGetOracleShapesQuery,

    useGetOracleImagesQuery,

    useGetOracleVcnsQuery,

    useGetOracleSubnetsQuery,

} = oracleInstanceApi;