export type JsonObject = Record<string, unknown>;

export interface CloudflareAccount {
    id: number;
    accountId: string;
    name: string;
    type: string | null;

    enforceTwoFactor: boolean | null;
    apiAccessEnabled: boolean | null;
    useAccountCustomNsByDefault: boolean | null;

    defaultNameservers: string | null;
    accessApprovalExpiry: string | null;
    abuseContactEmail: string | null;

    accountCreatedAt: string | null;
    registeredAt: string | null;
    syncedAt: string | null;
}

export interface CloudflareDiscoveredAccount {
    id: string;
    name: string;
    type?: string;
    created_on?: string;
    managed_by?: JsonObject;
    settings?: JsonObject;
}

export interface DiscoverAccountRequest {
    apiToken: string;
}

export interface CreateAccountRequest {
    accountId: string;
    apiToken: string;
}

export interface UpdateAccountRequest {
    accountId: string;
    apiToken: string;
}

export interface CloudflareTokenVerification {
    id: string;
    status: string;
    not_before?: string;
    expires_on?: string;
}

export interface CloudflareAccountMember {
    id: string;
    status?: string;
    user?: {
        id?: string;
        email?: string;
        first_name?: string;
        last_name?: string;
    };
    roles?: CloudflareAccountRole[];
}

export interface CloudflareAccountRole {
    id: string;
    name: string;
    description?: string;
    permissions?: JsonObject;
}

export interface CloudflareAccountSubscription {
    id?: string;
    state?: string;
    currency?: string;
    price?: number;
    rate_plan?: {
        id?: string;
        public_name?: string;
    };
}

export interface CloudflareApiError {
    status?: number;
    upstreamStatus?: number;
    error?: string;
    message?: string;
    timestamp?: string;
}