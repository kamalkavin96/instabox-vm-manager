export type AwsAuthenticationType =
    | "ACCESS_KEY"
    | "TEMPORARY_CREDENTIALS"
    | "ASSUME_ROLE"
    | "DEFAULT_CREDENTIALS";

export interface AwsAccount {

    id: number;

    accountName: string;

    accountNumber: string;

    principalArn: string;

    principalId: string;

    authenticationType: AwsAuthenticationType;

    defaultRegion: string;

    roleArn?: string | null;

    credentialExpiresAt?: string | null;

    credentialsVerified: boolean;

    verifiedAt?: string | null;

    syncedAt?: string | null;

    createdAt?: string | null;

    updatedAt?: string | null;
}

export interface AwsAccountRequest {

    accountName: string;

    authenticationType: AwsAuthenticationType;

    defaultRegion: string;

    accessKeyId?: string;

    secretAccessKey?: string;

    sessionToken?: string;

    roleArn?: string;

    externalId?: string;

    credentialExpiresAt?: string;
}

export interface AwsIdentity {

    accountNumber: string;

    arn: string;

    userId: string;
}

export interface AwsRegion {

    regionName: string;

    endpoint: string;

    optInStatus: string;
}

export interface AwsAccountDetails {

    account: AwsAccount;

    identity: AwsIdentity;
}

export interface AwsAccountSyncResponse {

    status:
        | "SUCCESS"
        | "PARTIAL_SUCCESS"
        | "FAILED"
        | "EMPTY";

    totalAccounts: number;

    successfulAccounts: number;

    failedAccounts: number;

    failures: {
        accountId: number;
        accountName: string;
        message: string;
    }[];
}