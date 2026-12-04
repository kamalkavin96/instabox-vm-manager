import { baseApi } from "@/store/api/baseApi";

import {
    DOCKER_API_BASE,
} from "../constants/docker.constants";

import type {
    DockerFleet,
    DockerFleetResponse,
} from "../types/docker.types";

import {
    normalizeDockerFleet,
    scopeDockerFleet,
} from "../utils/docker.utils";

export const dockerApi = baseApi.injectEndpoints({

    endpoints: (builder) => ({

        // Get all Docker resources or machine-specific resources

        getDockerFleet: builder.query<
            DockerFleet,
            string | void
        >({

            query: (machineId) => ({

                url: `${DOCKER_API_BASE}/fleet`,

                method: "GET",

                params: machineId
                    ? { machineId }
                    : undefined,
            }),

            transformResponse: (
                response: DockerFleetResponse,
                _meta,
                machineId
            ) => {

                const fleet =
                    normalizeDockerFleet(response);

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
                {
                    type: "Docker",
                    id: machineId || "FLEET",
                },
            ],

            keepUnusedDataFor: 60,
        }),

        // Synchronize Docker resources

        syncDockerResources: builder.mutation<
            unknown,
            string | void
        >({

            query: (machineId) => ({

                url: machineId
                    ? `${DOCKER_API_BASE}/sync/${encodeURIComponent(machineId)}`
                    : `${DOCKER_API_BASE}/sync`,

                method: "POST",
            }),

            invalidatesTags: (
                _result,
                error,
                machineId
            ) => {

                if (error) {
                    return [];
                }

                if (!machineId) {
                    return ["Docker"];
                }

                return [
                    {
                        type: "Docker",
                        id: machineId,
                    },
                    {
                        type: "Docker",
                        id: "FLEET",
                    },
                ];
            },
        }),
    }),

    overrideExisting: false,
});

export const {
    useGetDockerFleetQuery,
    useLazyGetDockerFleetQuery,
    useSyncDockerResourcesMutation,
} = dockerApi;