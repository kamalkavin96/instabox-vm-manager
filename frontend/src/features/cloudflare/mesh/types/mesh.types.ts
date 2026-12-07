export type MeshStatus =
    | "healthy"
    | "degraded"
    | "inactive"
    | "down";

export interface CloudflareMeshNode {

    id: number;

    accountId: string;

    nodeId: string;

    name: string;

    status: MeshStatus | string | null;

    tunnelType: string | null;

    nodeCreatedAt: string | null;

    nodeDeletedAt: string | null;

    connectionsActiveAt: string | null;

    connectionsInactiveAt: string | null;

    syncedAt: string | null;
}

export interface MeshNodeIdentifier {

    accountId: string;

    nodeId: string;
}

export interface MeshCreateRequest {

    name: string;

    ha: boolean;
}

export interface MeshUpdateRequest {

    name: string;
}

export interface CreateMeshParams {

    accountId: string;

    body: MeshCreateRequest;
}

export interface UpdateMeshParams
    extends MeshNodeIdentifier {

    body: MeshUpdateRequest;
}

export interface SyncMeshParams {

    accountId: string;

    removeMissing?: boolean;
}

export interface MeshTokenResponse {

    nodeId: string;

    token: string;
}

export interface MeshEdgeConnection {

    id?: string;

    client_id?: string;

    client_version?: string;

    colo_name?: string;

    opened_at?: string;

    origin_ip?: string;
}

export interface MeshConnection {

    id?: string;

    arch?: string;

    version?: string;

    run_at?: string;

    features?: string[];

    ha_status?: "active" | "passive" | "offline";

    conns?: MeshEdgeConnection[];
}

export interface MeshConfigurationParams
    extends MeshNodeIdentifier {

    body: Record<string, unknown>;
}