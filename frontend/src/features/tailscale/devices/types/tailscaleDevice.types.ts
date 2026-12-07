export interface TailscaleDevice {
    id: number;
    accountId: number;
    deviceId: string;
    nodeId: string | null;
    name: string | null;
    hostname: string | null;
    user: string | null;
    os: string | null;
    clientVersion: string | null;
    ipv4: string | null;
    ipv6: string | null;
    authorized: boolean | null;
    keyExpiryDisabled: boolean | null;
    updateAvailable: boolean | null;
    isExternal: boolean | null;
    blocksIncomingConnections: boolean | null;
    addresses: string[];
    tags: string[];
    advertisedRoutes: string[] | null;
    enabledRoutes: string[] | null;
    deviceCreatedAt: string | null;
    lastSeen: string | null;
    expiresAt: string | null;
    syncedAt: string | null;
}

export interface TailscaleDeviceArgs {
    accountId: number;
    deviceId: string;
}

export interface TailscaleDeviceRoutes {
    advertisedRoutes: string[];
    enabledRoutes: string[];
}

export interface TailscaleDeviceSyncResponse {
    status:
        | "EMPTY"
        | "SUCCESS"
        | "FAILED"
        | "PARTIAL_SUCCESS";

    totalAccounts: number;
    successfulAccounts: number;
    failedAccounts: number;
    synchronizedDevices: number;

    failures: {
        accountId: number;
        accountName: string;
        message: string;
    }[];
}

export type DeviceManageAction =
    | "rename"
    | "tags"
    | "authorization"
    | "key-expiry"
    | "expire"
    | "delete";