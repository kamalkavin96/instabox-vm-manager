export type JsonObject = Record<string, unknown>;

export interface CloudflareWorker {
    id: number;
    accountId: string;
    workerId: string;
    name: string;

    logpush: boolean | null;
    observabilityEnabled: boolean | null;
    subdomainEnabled: boolean | null;
    previewsEnabled: boolean | null;

    tags: string[] | null;

    observability: JsonObject | null;
    subdomain: JsonObject | null;
    tailConsumers: JsonObject[] | null;

    workerCreatedAt: string | null;
    workerUpdatedAt: string | null;
    workerDeployedAt: string | null;
    syncedAt: string | null;
}

export interface WorkerIdentifier {
    accountId: string;
    workerId: string;
}

export interface CreateWorkerRequest {
    name: string;
    logpush?: boolean;
    tags?: string[];
    observability?: JsonObject;
    subdomain?: JsonObject;
}

export interface UpdateWorkerRequest {
    name?: string;
    logpush?: boolean;
    tags?: string[];
    observability?: JsonObject;
    subdomain?: JsonObject;
    tailConsumers?: JsonObject[];
}

export interface CreateWorkerArgs {
    accountId: string;
    body: CreateWorkerRequest;
}

export interface UpdateWorkerArgs extends WorkerIdentifier {
    body: UpdateWorkerRequest;
}

export interface SyncWorkersArgs {
    accountId: string;
    removeMissing?: boolean;
}

export interface WorkerSourceRequest {
    sourceCode: string;
    compatibilityDate: string;
    compatibilityFlags?: string[];
}

export interface UploadWorkerSourceArgs
    extends WorkerIdentifier {
    body: WorkerSourceRequest;
}

export interface WorkerSourceResponse {
    sourceCode: string;
    contentType: string;
}

export interface WorkerSecret {
    name: string;
    type: string;
}

export interface WorkerSecretRequest {
    name: string;
    text: string;
}

export interface PutWorkerSecretArgs
    extends WorkerIdentifier {
    body: WorkerSecretRequest;
}

export interface DeleteWorkerSecretArgs
    extends WorkerIdentifier {
    secretName: string;
}

export interface UpdateWorkerSettingsArgs
    extends WorkerIdentifier {
    body: JsonObject;
}

export interface WorkerVersionsArgs
    extends WorkerIdentifier {
    page?: number;
    perPage?: number;
}

export interface WorkerVersionArgs
    extends WorkerIdentifier {
    versionId: string;
}

export interface WorkerBinding {
    name: string;
    type: string;

    text?: string;
    json?: unknown;
    namespace_id?: string;
    bucket_name?: string;
    database_id?: string;
    service?: string;
    environment?: string;

    [key: string]: unknown;
}

export interface WorkerVersion {
    id: string;
    number?: number;
    metadata?: JsonObject;
    annotations?: JsonObject;
    resources?: JsonObject;

    [key: string]: unknown;
}

export interface WorkerDeployment {
    id: string;
    created_on?: string;
    source?: string;
    strategy?: string;
    author_email?: string;

    versions?: {
        version_id: string;
        percentage: number;
    }[];

    [key: string]: unknown;
}

export interface WorkerDomain {
    id: string;
    hostname: string;
    service?: string;
    environment?: string;
    zone_id?: string;
    zone_name?: string;

    [key: string]: unknown;
}