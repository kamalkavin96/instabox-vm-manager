export type TunnelStatus =
    | "healthy"
    | "degraded"
    | "down"
    | "inactive"
    | string;

export interface CloudflareTunnel {
    id: number;
    accountId: string;
    tunnelId: string;
    name: string;

    configSource: string | null;
    remoteConfig: boolean | null;

    status: TunnelStatus | null;
    tunnelType: string | null;
    tunnelDomain: string;

    tunnelCreatedAt: string | null;
    tunnelDeletedAt: string | null;

    connectionsActiveAt: string | null;
    connectionsInactiveAt: string | null;

    syncedAt: string | null;
}

export interface TunnelIdentifier {
    accountId: string;
    tunnelId: string;
}

export interface CreateTunnelRequest {
    name: string;
}

export interface UpdateTunnelRequest {
    name: string;
}

export interface CreateTunnelParams {
    accountId: string;
    body: CreateTunnelRequest;
}

export interface UpdateTunnelParams extends TunnelIdentifier {
    body: UpdateTunnelRequest;
}

export interface SyncTunnelsParams {
    accountId: string;
    removeMissing?: boolean;
}

export interface TunnelTokenResponse {
    tunnelId: string;
    token: string;
}

export interface TunnelIngress {
    hostname?: string;
    path?: string;
    service: string;
    originRequest?: Record<string, unknown>;
}

export interface TunnelConfig {
    ingress: TunnelIngress[];
    originRequest?: Record<string, unknown>;
}

export interface TunnelConfigurationResponse {
    config: TunnelConfig;
    source?: string;
    version?: number;
    created_at?: string;
    tunnel_id?: string;
}

export interface TunnelConfigurationRequest {
    config: TunnelConfig;
}

export interface UpdateTunnelConfigurationParams
    extends TunnelIdentifier {

    body: TunnelConfigurationRequest;
}

export interface TunnelConnection {
    id?: string;
    uuid?: string;

    client_id?: string;
    client_version?: string;

    colo_name?: string;
    origin_ip?: string;

    opened_at?: string;
    is_pending_reconnect?: boolean;
}

export interface TunnelConnector {
    id?: string;
    arch?: string;
    version?: string;
    run_at?: string;

    features?: string[];

    connections?: TunnelConnection[];

    [key: string]: unknown;
}

export interface TunnelConnectorParams
    extends TunnelIdentifier {

    connectorId: string;
}

export interface CleanupConnectionsParams
    extends TunnelIdentifier {

    clientId?: string;
    all?: boolean;
}

export type TunnelRawDetails =
    Record<string, unknown>;