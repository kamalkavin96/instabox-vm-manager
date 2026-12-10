export interface AivenAccount {

    id: number;

    accountId: string;

    accountName: string;

    organizationId: string | null;

    parentAccountId: string | null;

    rootAccountId: string | null;

    tenantId: string | null;

    accountOwnerTeamId: string | null;

    primaryBillingGroupId: string | null;

    features: unknown;

    description: string | null;

    enabled: boolean;

    accountCreatedAt: string | null;

    accountUpdatedAt: string | null;

    syncedAt: string | null;

    createdAt: string;

    updatedAt: string;

}


export interface AivenAccountAccess {

    id: number;

    credentialId: number;

    credentialName: string;

    credentialEnabled: boolean;

    accountId: string;

    accountName: string;

    accessSource: string | null;

    accountMember: boolean | null;

    accountOwner: boolean | null;

    accessible: boolean;

    lastSeenAt: string | null;

    syncedAt: string | null;

}


export interface AivenAccountRequest {

    accountName: string;

    parentAccountId?: string;

    primaryBillingGroupId?: string;

}


export interface AivenAccountScope {

    credentialId: number;

    accountId: string;

}


export interface AivenAccountCreateArgs {

    credentialId: number;

    request: AivenAccountRequest;

}


export interface AivenAccountUpdateArgs
    extends AivenAccountScope {

    request: AivenAccountRequest;

}