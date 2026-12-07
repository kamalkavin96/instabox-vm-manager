export interface OracleTenancy {
    id: number;
    accountName: string;
    tenancyId: string;
    tenancyName: string | null;
    description: string | null;
    userId: string;
    fingerprint: string;
    region: string;
    homeRegionKey: string | null;
    homeRegionName: string | null;
    credentialsVerified: boolean;
    verifiedAt: string | null;
    registeredAt: string;
    updatedAt: string | null;
    syncedAt: string | null;
}

export interface OracleTenancyCreateRequest {
    accountName: string;
    tenancyId: string;
    userId: string;
    fingerprint: string;
    region: string;
    privateKey: string;
    passphrase: string | null;
}

export type OracleTenancyUpdateRequest = Omit<
    OracleTenancyCreateRequest,
    "tenancyId"
>;

export interface OracleCredentialVerificationResponse {
    verified: boolean;
    tenancyId: string;
    tenancyName: string;
    region: string;
    message: string;
    verifiedAt: string;
}

export interface OracleRegion {
    regionName: string;
    regionKey: string;
    status: string | null;
    homeRegion: boolean;
}

export interface OracleAvailableRegion {
    regionName: string;
    regionKey: string;
}

export interface OracleIamUser {
    id: string;
    name: string;
    description: string | null;
    email: string | null;
    emailVerified: boolean | null;
    lifecycleState: string | null;
    timeCreated: string | null;
    isMfaActivated: boolean | null;
}

export type OracleTenancyMetadata = Record<string, unknown>;

export interface OracleApiError {
    status?: number;
    message?: string;
    error?: string;
    oracleStatus?: number;
    oracleErrorCode?: string;
    oracleRequestId?: string;
}