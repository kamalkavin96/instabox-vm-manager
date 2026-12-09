import { baseApi } from "@/store/api/baseApi";

import { DOCKER_API_BASE } from "../constants/docker.constants";

import type {
    DockerFleet,
    DockerFleetResponse,
    DockerSyncResponse,
    DockerSyncStatus,
    DockerMachineSyncResult,
    DockerContainerActionRequest,
} from "../types/docker.types";

import {
    normalizeDockerFleet,
    scopeDockerFleet,
} from "../utils/docker.utils";

// =========================================================
// API PATHS
// =========================================================

const machineDockerPath = (machineId: string) =>
    `/instabox/machines/${encodeURIComponent(machineId)}/docker`;

// =========================================================
// CACHE TAGS
// =========================================================

const dockerTag = (machineId?: string | void) => ({
    type: "Docker" as const,
    id: machineId || "FLEET",
});

const invalidateDocker = (machineId?: string | void) => {

    if (!machineId) {

        return ["Docker" as const];
    }

    return [
        dockerTag(machineId),
        dockerTag(),
    ];
};

// =========================================================
// RTK QUERY API
// =========================================================

export const dockerApi = baseApi.injectEndpoints({

    endpoints: (builder) => ({

        // =================================================
        // GET DOCKER INVENTORY
        // =================================================

        getDockerFleet: builder.query<
            DockerFleet,
            string | void
        >({

            query: (machineId) => ({

                url: machineId
                    ? machineDockerPath(machineId)
                    : `${DOCKER_API_BASE}/fleet`,

                method: "GET",
            }),

            transformResponse: (
                response: DockerFleetResponse,
                _meta,
                machineId
            ) => {

                const fleet = normalizeDockerFleet(response);

                return scopeDockerFleet(
                    fleet,
                    machineId || undefined
                );
            },

            providesTags: (
                _result,
                _error,
                machineId
            ) => [
                dockerTag(machineId),
            ],

            keepUnusedDataFor: 60,
        }),

        // =================================================
        // SYNCHRONIZE DOCKER INVENTORY
        // =================================================

        syncDockerResources: builder.mutation<
            DockerSyncResponse,
            string | void
        >({

            query: (machineId) => ({

                url: machineId
                    ? `${machineDockerPath(machineId)}/sync`
                    : `${DOCKER_API_BASE}/sync`,

                method: "POST",
            }),

            invalidatesTags: (
                _result,
                error,
                machineId
            ) => {

                return error
                    ? []
                    : invalidateDocker(machineId);
            },
        }),

        // =================================================
        // GET MACHINE SYNC STATUS
        // =================================================

        getDockerSyncStatus: builder.query<
            DockerSyncStatus,
            string
        >({

            query: (machineId) => ({

                url: `${machineDockerPath(machineId)}/status`,

                method: "GET",
            }),

            providesTags: (
                _result,
                _error,
                machineId
            ) => [
                dockerTag(machineId),
            ],
        }),

        // =================================================
        // GET FLEET SYNC STATUS
        // =================================================

        getDockerFleetStatus: builder.query<
            DockerMachineSyncResult[],
            void
        >({

            query: () => ({

                url: `${DOCKER_API_BASE}/status`,

                method: "GET",
            }),

            providesTags: [
                dockerTag(),
            ],
        }),

        // =================================================
        // CONTAINER LIFECYCLE OPERATIONS
        // =================================================

        executeDockerContainerAction: builder.mutation<
            DockerSyncStatus,
            DockerContainerActionRequest
        >({

            query: ({
                machineId,
                containerId,
                action,
            }) => ({

                url:
                    `${machineDockerPath(machineId)}` +
                    `/containers/${encodeURIComponent(containerId)}` +
                    `/actions/${action}`,

                method: "POST",
            }),

            invalidatesTags: (
                _result,
                error,
                { machineId }
            ) => {

                return error
                    ? []
                    : invalidateDocker(machineId);
            },
        }),
    }),

    overrideExisting: false,
});

// =========================================================
// EXPORT GENERATED HOOKS
// =========================================================

export const {

    useGetDockerFleetQuery,

    useLazyGetDockerFleetQuery,

    useSyncDockerResourcesMutation,

    useGetDockerSyncStatusQuery,

    useLazyGetDockerSyncStatusQuery,

    useGetDockerFleetStatusQuery,

    useLazyGetDockerFleetStatusQuery,

    useExecuteDockerContainerActionMutation,

} = dockerApi;