export type AuthKeyStatus =
    | "AVAILABLE"
    | "EXPIRED"
    | "REVOKED"
    | "NOT_LISTED";

export interface TailscaleAuthKey {
    id: number;
    accountId: number;
    keyId: string;
    description: string | null;
    reusable: boolean | null;
    ephemeral: boolean | null;
    preauthorized: boolean | null;
    tags: string[];
    status: AuthKeyStatus;
    keyCreatedAt: string | null;
    expiresAt: string | null;
    revokedAt: string | null;
    syncedAt: string | null;
}

export interface AuthKeyCreateRequest {
    description: string;
    reusable: boolean;
    ephemeral: boolean;
    preauthorized: boolean;
    expiryDays: number;
    tags: string[];
}

export interface AuthKeyCreatedResponse {
    authKey: string;
    metadata: TailscaleAuthKey | null;
    metadataSaved: boolean;
}

export interface AuthKeyArgs {
    accountId: number;
    keyId: string;
}

export interface AuthKeySyncResponse {
    status:
        | "EMPTY"
        | "SUCCESS"
        | "FAILED"
        | "PARTIAL_SUCCESS";

    totalAccounts: number;
    successfulAccounts: number;
    failedAccounts: number;
    synchronizedKeys: number;

    failures: {
        accountId: number;
        accountName: string;
        message: string;
    }[];
}