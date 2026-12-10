export interface AivenProjectTechnicalEmail {
    email: string;
}

export interface AivenProject {
    id: number;
    projectId: string;
    organizationId: string;
    accountId: string | null;
    parentId: string | null;
    billingGroupId: string | null;
    basePort: number | null;
    tags: Record<string, string> | null;
    features: unknown;
    techEmails: AivenProjectTechnicalEmail[] | null;
    endOfLifeExtension: unknown;
    description: string | null;
    enabled: boolean;
    detailsFetched: boolean;
    detailsSyncedAt: string | null;
    syncedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface AivenProjectScope {
    credentialId: number;
    organizationId: string;
}

export interface AivenProjectLocalArgs {
    organizationId: string;
    projectId: string;
}

export interface AivenProjectArgs
    extends AivenProjectScope {
    projectId: string;
}

export interface AivenProjectCreateRequest {
    projectId: string;
    billingGroupId: string;
    parentId?: string;
    basePort?: number;
    tags?: Record<string, string>;
    techEmails?: AivenProjectTechnicalEmail[];
}

export interface AivenProjectUpdateRequest {
    projectName?: string;
    billingGroupId?: string;
    parentId?: string;
    basePort?: number;
    tags?: Record<string, string>;
    techEmails?: AivenProjectTechnicalEmail[];
}

export interface AivenProjectCreateArgs
    extends AivenProjectScope {
    request: AivenProjectCreateRequest;
}

export interface AivenProjectUpdateArgs
    extends AivenProjectArgs {
    request: AivenProjectUpdateRequest;
}

export interface AivenProjectDeleteArgs
    extends AivenProjectArgs {
    confirmation: string;
}