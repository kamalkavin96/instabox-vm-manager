export interface GcpAccount {
    id: number;
    accountName: string;
    clientEmail: string;
    homeProjectId: string;
    privateKeyId: string | null;
    credentialsVerified: boolean;
    organizationCount: number;
    verifiedAt: string | null;
    syncedAt: string | null;
    createdAt: string;
    updatedAt: string | null;
}

export interface GcpOrganization {
    id: number;
    accountId: number;
    organizationId: string;
    resourceName: string;
    displayName: string;
    state: string;
    directoryCustomerId: string | null;
    etag: string | null;
    organizationCreatedAt: string | null;
    organizationUpdatedAt: string | null;
    organizationDeletedAt: string | null;
    syncedAt: string | null;
}

export interface GcpAccountRequest {
    accountName: string;
    credentialsJson: string;
}

export interface GcpOrganizationArgs {
    accountId: number;
    organizationId: string;
}

export interface GcpVerificationResponse {
    verified: boolean;
    clientEmail: string;
    homeProjectId: string;
    organizationCount: number;
    organizations: Record<string, unknown>[];
}

export interface GcpSyncResponse {
    status: "SUCCESS" | "FAILED" | "PARTIAL_SUCCESS" | "EMPTY";
    totalAccounts: number;
    successfulAccounts: number;
    failedAccounts: number;
    synchronizedOrganizations: number;
    failures: {
        accountId: number;
        accountName: string;
        message: string;
    }[];
}

export interface GcpAccountSyncResponse {
    status: string;
    synchronizedOrganizations: number;
}