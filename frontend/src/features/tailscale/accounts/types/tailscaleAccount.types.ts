export type TailscaleAuthenticationType =
    | "API_TOKEN"
    | "OAUTH_CLIENT";

export interface TailscaleAccount {

    id: number;

    accountName: string;

    tailnet: string;

    authenticationType: TailscaleAuthenticationType;

    credentialsVerified: boolean;

    deviceCount: number;

    verifiedAt: string | null;

    tokenExpiresAt: string | null;

    syncedAt: string | null;

    createdAt: string;

    updatedAt: string | null;
}

export interface TailscaleAccountRequest {

    accountName: string;

    tailnet: string;

    authenticationType: TailscaleAuthenticationType;

    apiToken?: string;

    oauthClientId?: string;

    oauthClientSecret?: string;

    tokenExpiresAt?: string;
}

export interface TailscaleVerificationResponse {

    verified: boolean;

    tailnet: string;

    deviceCount: number;

    message: string;

    verifiedAt: string;
}

export interface TailscaleSyncResponse {

    status:
        | "EMPTY"
        | "SUCCESS"
        | "FAILED"
        | "PARTIAL_SUCCESS";

    totalAccounts: number;

    successfulAccounts: number;

    failedAccounts: number;

    failures: {
        accountId: number;
        accountName: string;
        message: string;
    }[];
}