import { baseApi } from "@/store/api/baseApi";

import type {
    GcpProject,
    GcpProjectArgs,
    GcpProjectCreateRequest,
    GcpProjectUpdateRequest,
    GcpOperation,
    GcpProjectSyncResponse,
} from "../types/gcpProject.types";

const BASE = "/gcp/projects";

const projectPath = ({
    accountId,
    projectNumber,
}: GcpProjectArgs) =>
    `${BASE}/account/${accountId}/${projectNumber}`;

export const gcpProjectApi = baseApi

    .enhanceEndpoints({

        addTagTypes: ["GcpProject"],

    })

    .injectEndpoints({

        endpoints: (builder) => ({

            getGcpProjects: builder.query<
                GcpProject[],
                void
            >({

                query: () => BASE,

                providesTags: ["GcpProject"],
            }),

            getGcpProjectsByAccount: builder.query<
                GcpProject[],
                number
            >({

                query: (accountId) =>
                    `${BASE}/account/${accountId}`,

                providesTags: ["GcpProject"],
            }),

            getGcpProjectsByOrganization: builder.query<
                GcpProject[],
                {
                    accountId: number;
                    organizationId: string;
                }
            >({

                query: ({
                    accountId,
                    organizationId,
                }) =>
                    `${BASE}/account/${accountId}/organization/${organizationId}`,

                providesTags: ["GcpProject"],
            }),

            getGcpProjectsByFolder: builder.query<
                GcpProject[],
                {
                    accountId: number;
                    folderId: string;
                }
            >({

                query: ({ accountId, folderId }) =>
                    `${BASE}/account/${accountId}/folder/${folderId}`,

                providesTags: ["GcpProject"],
            }),

            getGcpProjectById: builder.query<
                GcpProject,
                number
            >({

                query: (id) => `${BASE}/id/${id}`,

                providesTags: ["GcpProject"],
            }),

            getGcpProject: builder.query<
                GcpProject,
                GcpProjectArgs
            >({

                query: projectPath,

                providesTags: ["GcpProject"],
            }),

            getGcpProjectDetails: builder.query<
                Record<string, unknown>,
                GcpProjectArgs
            >({

                query: (args) =>
                    `${projectPath(args)}/details`,
            }),

            syncAllGcpProjects: builder.mutation<
                GcpProjectSyncResponse,
                void
            >({

                query: () => ({

                    url: `${BASE}/sync-all`,

                    method: "POST",

                    timeout: 300000,
                }),

                invalidatesTags: ["GcpProject"],
            }),

            syncGcpAccountProjects: builder.mutation<
                GcpProjectSyncResponse,
                number
            >({

                query: (accountId) => ({

                    url: `${BASE}/account/${accountId}/sync`,

                    method: "POST",

                    timeout: 120000,
                }),

                invalidatesTags: ["GcpProject"],
            }),

            syncGcpParentProjects: builder.mutation<
                GcpProjectSyncResponse,
                {
                    accountId: number;
                    parent: string;
                }
            >({

                query: ({ accountId, parent }) => ({

                    url: `${BASE}/account/${accountId}/sync-parent`,

                    method: "POST",

                    params: { parent },

                    timeout: 120000,
                }),

                invalidatesTags: ["GcpProject"],
            }),

            syncGcpProject: builder.mutation<
                GcpProject,
                GcpProjectArgs
            >({

                query: (args) => ({

                    url: `${projectPath(args)}/sync`,

                    method: "POST",
                }),

                invalidatesTags: ["GcpProject"],
            }),

            createGcpProject: builder.mutation<
                GcpOperation,
                {
                    accountId: number;
                    body: GcpProjectCreateRequest;
                }
            >({

                query: ({ accountId, body }) => ({

                    url: `${BASE}/account/${accountId}`,

                    method: "POST",

                    body,
                }),
            }),

            updateGcpProject: builder.mutation<
                GcpOperation,
                GcpProjectArgs & {
                    body: GcpProjectUpdateRequest;
                }
            >({

                query: ({ body, ...args }) => ({

                    url: projectPath(args),

                    method: "PATCH",

                    body,
                }),
            }),

            deleteGcpProject: builder.mutation<
                GcpOperation,
                GcpProjectArgs & {
                    confirmation: string;
                }
            >({

                query: ({ confirmation, ...args }) => ({

                    url: projectPath(args),

                    method: "DELETE",

                    params: { confirmation },
                }),
            }),

            undeleteGcpProject: builder.mutation<
                GcpOperation,
                GcpProjectArgs
            >({

                query: (args) => ({

                    url: `${projectPath(args)}/undelete`,

                    method: "POST",
                }),
            }),

            moveGcpProject: builder.mutation<
                GcpOperation,
                GcpProjectArgs & {
                    destinationParent: string;
                }
            >({

                query: ({
                    destinationParent,
                    ...args
                }) => ({

                    url: `${projectPath(args)}/move`,

                    method: "POST",

                    body: { destinationParent },
                }),
            }),

            getGcpProjectIamPolicy: builder.query<
                Record<string, unknown>,
                GcpProjectArgs
            >({

                query: (args) =>
                    `${projectPath(args)}/iam-policy`,
            }),

            testGcpProjectPermissions: builder.mutation<
                { permissions?: string[] },
                GcpProjectArgs & {
                    permissions: string[];
                }
            >({

                query: ({
                    permissions,
                    ...args
                }) => ({

                    url: `${projectPath(args)}/permissions/test`,

                    method: "POST",

                    body: { permissions },
                }),
            }),

            getGcpProjectOperation: builder.query<
                GcpOperation,
                {
                    accountId: number;
                    operationName: string;
                }
            >({

                query: ({
                    accountId,
                    operationName,
                }) => ({

                    url: `${BASE}/account/${accountId}/operations`,

                    params: { operationName },
                }),

                keepUnusedDataFor: 0,
            }),

        }),

    });

export const {

    useGetGcpProjectsQuery,

    useGetGcpProjectsByAccountQuery,

    useGetGcpProjectsByOrganizationQuery,

    useGetGcpProjectsByFolderQuery,

    useGetGcpProjectByIdQuery,

    useGetGcpProjectQuery,

    useGetGcpProjectDetailsQuery,

    useSyncAllGcpProjectsMutation,

    useSyncGcpAccountProjectsMutation,

    useSyncGcpParentProjectsMutation,

    useSyncGcpProjectMutation,

    useCreateGcpProjectMutation,

    useUpdateGcpProjectMutation,

    useDeleteGcpProjectMutation,

    useUndeleteGcpProjectMutation,

    useMoveGcpProjectMutation,

    useGetGcpProjectIamPolicyQuery,

    useTestGcpProjectPermissionsMutation,

    useGetGcpProjectOperationQuery,

    useLazyGetGcpProjectOperationQuery,

} = gcpProjectApi;