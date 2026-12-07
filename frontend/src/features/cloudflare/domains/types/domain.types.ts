export type DomainStatus =
    | "active"
    | "registration_pending"
    | "transfer_pending"
    | "expired"
    | "suspended"
    | "redemption_period"
    | "pending_delete";

export interface CloudflareDomain {

    id: number;

    accountId: string;

    domainName: string;

    status: DomainStatus | string | null;

    autoRenew: boolean | null;

    locked: boolean | null;

    privacyMode: string | null;

    domainCreatedAt: string | null;

    domainExpiresAt: string | null;

    syncedAt: string | null;
}

export interface DomainIdentifier {

    accountId: string;

    domainName: string;
}

export interface DomainPricing {

    currency: string;

    registration_cost: string;

    renewal_cost: string;
}

export interface DomainAvailability {

    name: string;

    registrable: boolean;

    tier?: string;

    reason?: string;

    pricing?: DomainPricing;
}

export interface DomainCheckResponse {

    domains: DomainAvailability[];
}

export interface DomainCheckParams {

    accountId: string;

    domains: string[];
}

export interface DomainSearchParams {

    accountId: string;

    keyword: string;
}

export interface DomainRegisterRequest {

    domainName: string;

    autoRenew: boolean;

    expectedRegistrationCost: string;

    expectedRenewalCost: string;

    currency: string;

    confirmed: boolean;
}

export interface DomainRegisterParams {

    accountId: string;

    body: DomainRegisterRequest;
}

export interface DomainUpdateParams
    extends DomainIdentifier {

    autoRenew: boolean;
}

export interface DomainWorkflow {

    state?: string;

    completed?: boolean;

    created_at?: string;

    updated_at?: string;

    links?: Record<string, string>;

    context?: Record<string, unknown>;

    error?: {
        code?: string;
        message?: string;
    };
}

export interface DomainExtensionParams {

    accountId: string;

    extension: string;
}

export interface DomainExtensionsParams {

    accountId: string;

    cursor?: string;
}

export interface ExpiringDomainsParams {

    accountId: string;

    days?: number;
}