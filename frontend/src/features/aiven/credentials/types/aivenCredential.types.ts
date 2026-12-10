export interface AivenCredential {
    id: number;
    name: string;
    maskedToken: string;
    description: string | null;
    enabled: boolean;
    expiresAt: string | null;
    lastValidatedAt: string | null;
    lastValidationStatus: string;
    lastSyncedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface AivenCredentialCreateRequest {
    name: string;
    apiToken: string;
    description?: string;
    expiresAt?: string;
}

export interface AivenCredentialUpdateRequest {
    name?: string;
    apiToken?: string;
    description?: string;
    enabled?: boolean;
    expiresAt?: string;
}

export interface AivenCredentialFormValues {
    name: string;
    apiToken: string;
    description: string;
    enabled: boolean;
    expiresAt: string;
}

export type AivenCredentialFormMode =
    | "create"
    | "edit";