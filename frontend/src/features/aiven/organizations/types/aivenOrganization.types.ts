export type AivenOrganizationTier =
    | "business"
    | "personal";


export interface AivenOrganization {

    id: number;

    organizationId: string;

    organizationName: string;

    accountId: string | null;

    defaultGovernanceUserGroupId: string | null;

    tier: string | null;

    description: string | null;

    enabled: boolean;

    organizationCreatedAt: string | null;

    organizationUpdatedAt: string | null;

    syncedAt: string | null;

    createdAt: string;

    updatedAt: string;

}


export interface AivenOrganizationAccess {

    id: number;

    credentialId: number;

    credentialName: string;

    credentialEnabled: boolean;

    credentialExpiresAt: string | null;

    organizationId: string;

    organizationName: string;

    accessible: boolean;

    lastSeenAt: string | null;

    syncedAt: string | null;

}


export interface AivenOrganizationRequest {

    organizationName?: string;

    primaryBillingGroupId?: string;

    tier?: AivenOrganizationTier;

}


export interface AivenOrganizationScope {

    credentialId: number;

    organizationId: string;

}


export interface AivenOrganizationCreateArgs {

    credentialId: number;

    request: AivenOrganizationRequest;

}


export interface AivenOrganizationUpdateArgs
    extends AivenOrganizationScope {

    request: AivenOrganizationRequest;

}


export interface AivenOrganizationProjectsArgs
    extends AivenOrganizationScope {

    billingGroupId?: string;

}


// Live provider project response

export interface AivenOrganizationProject {

    project_id: string;

    organization_id: string | null;

    account_id: string | null;

    parent_id: string | null;

    billing_group_id: string | null;

    base_port: number | null;

    tags: Record<string, string> | null;

    features: Record<string, boolean> | null;

    tech_emails: unknown[] | null;

    end_of_life_extension: Record<
        string,
        {
            eol_date: string | null;
            version: string | null;
        }
    > | null;

}