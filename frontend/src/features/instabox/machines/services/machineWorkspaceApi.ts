import { baseApi } from "@/store/api/baseApi";

export type ConnectionKind = "ssh" | "sftp";

export interface Connection {
    host: string;
    port: number;
    username: string;

    hasSecretKey?: boolean;
    secretKey?: string;

    sshCommand?: string;
    lastConnectedAt?: string;
    lastConnectionStatus?: string;

    createdAt?: string;
    updatedAt?: string;
}

interface RenameMachineRequest {
    id: string;
    name: string;
}

interface ConnectionRequest {
    id: string;
    kind: ConnectionKind;
}

interface SaveConnectionRequest extends ConnectionRequest {
    create: boolean;
    body: Connection;
}

const machineRoot = (id: string) =>
    `/machines/${encodeURIComponent(id)}`;

const connectionPath = (
    id: string,
    kind: ConnectionKind
) => `${machineRoot(id)}/instabox/${kind}`;

const connectionTag = (
    id: string,
    kind: ConnectionKind
) => ({
    type: "Machine" as const,
    id: `${id}:${kind}`,
});

// Docker and Ports endpoints are owned by their respective features.
// Existing connection and machine deletion endpoint paths are preserved.

export const machineWorkspaceApi = baseApi.injectEndpoints({

    endpoints: (builder) => ({

        // ###################################################
        // Get SSH / SFTP Configuration
        // ###################################################

        workspaceConnection: builder.query<
            Connection | null,
            ConnectionRequest
        >({

            async queryFn(
                { id, kind },
                _api,
                _extraOptions,
                fetchWithBQ
            ) {

                const result = await fetchWithBQ({
                    url: connectionPath(id, kind),
                    method: "GET",
                });

                if (result.error) {

                    if (result.error.status === 404) {
                        return { data: null };
                    }

                    return {
                        error: result.error,
                    };
                }

                return {
                    data: result.data as Connection,
                };
            },

            providesTags: (_result, _error, { id, kind }) => [
                connectionTag(id, kind),
            ],
        }),

        // ###################################################
        // Create or Update SSH / SFTP Configuration
        // ###################################################

        saveConnection: builder.mutation<
            unknown,
            SaveConnectionRequest
        >({

            query: ({ id, kind, create, body }) => ({
                url: connectionPath(id, kind),

                method: create ? "POST" : "PUT",

                body,
            }),

            invalidatesTags: (_result, error, { id, kind }) =>
                error
                    ? []
                    : [connectionTag(id, kind)],
        }),

        // ###################################################
        // Create Managed SSH / SFTP Token
        // ###################################################

        createWorkspaceConnection: builder.mutation<
            Connection,
            ConnectionRequest
        >({

            query: ({ id, kind }) => ({
                url: connectionPath(id, kind),

                method: "POST",
            }),

            invalidatesTags: (_result, error, { id, kind }) =>
                error
                    ? []
                    : [connectionTag(id, kind)],
        }),

        // ###################################################
        // Revoke Managed SSH / SFTP Token
        // ###################################################

        deleteWorkspaceConnection: builder.mutation<
            void,
            ConnectionRequest
        >({

            query: ({ id, kind }) => ({
                url: connectionPath(id, kind),

                method: "DELETE",
            }),

            invalidatesTags: (_result, error, { id, kind }) =>
                error
                    ? []
                    : [connectionTag(id, kind)],
        }),

        // ###################################################
        // Rename Machine
        // ###################################################

        renameWorkspaceMachine: builder.mutation<
            unknown,
            RenameMachineRequest
        >({

            query: ({ id, name }) => ({
                url: `/instabox/machines/${encodeURIComponent(id)}/rename`,

                method: "PATCH",

                body: {
                    name,
                },
            }),

            invalidatesTags: (_result, error, { id }) =>
                error
                    ? []
                    : [
                        {
                            type: "Machine",
                            id,
                        },
                        {
                            type: "Machine",
                            id: "LIST",
                        },
                    ],
        }),

        // ###################################################
        // Delete Machine
        // ###################################################

        deleteWorkspaceMachine: builder.mutation<
            unknown,
            string
        >({

            query: (id) => ({
                url: `/instabox/machines/${encodeURIComponent(id)}`,

                method: "DELETE",
            }),

            invalidatesTags: (_result, error, id) =>
                error
                    ? []
                    : [
                        {
                            type: "Machine",
                            id,
                        },
                        {
                            type: "Machine",
                            id: "LIST",
                        },
                        connectionTag(id, "ssh"),
                        connectionTag(id, "sftp"),
                        "Docker",
                        "Port",
                        "Organization",
                    ],
        }),

    }),

    overrideExisting: false,
});

export const {
    useWorkspaceConnectionQuery,
    useSaveConnectionMutation,
    useCreateWorkspaceConnectionMutation,
    useDeleteWorkspaceConnectionMutation,
    useRenameWorkspaceMachineMutation,
    useDeleteWorkspaceMachineMutation,
} = machineWorkspaceApi;