// ==================================================
// Common arguments
// ==================================================

export interface AivenPostgresScope {
    serviceId: number;
}

export interface AivenPostgresLiveScope
    extends AivenPostgresScope {

    credentialId: number;
}

export interface AivenPostgresListArgs
    extends AivenPostgresScope {

    includeMissing?: boolean;
}


// ==================================================
// Common responses
// ==================================================

export interface AivenPostgresMessageResponse {
    message: string | null;
    errors: unknown[] | null;
}

export interface AivenPostgresServiceIdentity {

    serviceId: number;

    organizationId: string;

    projectId: string;

    serviceName: string;
}

export interface AivenPostgresResource
    extends AivenPostgresServiceIdentity {

    id: number;

    present: boolean;

    lastSeenAt: string | null;

    syncedAt: string | null;

    createdAt: string;

    updatedAt: string;
}


// ==================================================
// Database management
// ==================================================

export interface AivenPostgresDatabase
    extends AivenPostgresResource {

    databaseName: string;
}

export interface AivenPostgresDatabaseCreateRequest {

    database: string;

    lc_collate?: string;

    lc_ctype?: string;
}

export interface AivenPostgresDatabaseCreateArgs
    extends AivenPostgresLiveScope {

    request: AivenPostgresDatabaseCreateRequest;
}

export interface AivenPostgresDatabaseDeleteArgs
    extends AivenPostgresLiveScope {

    databaseName: string;

    confirmation: string;
}


// ==================================================
// User management
// ==================================================

export interface AivenPostgresUser
    extends AivenPostgresResource {

    username: string;

    userType: string | null;

    passwordEncryptionType: string | null;

    passwordUpdatedAt: string | null;

    replicationAllowed: boolean | null;
}

export interface AivenPostgresUserCreateRequest {

    username: string;

    access_control?: {

        pg_allow_replication?: boolean;

    };
}

export interface AivenPostgresUserCreateArgs
    extends AivenPostgresLiveScope {

    request: AivenPostgresUserCreateRequest;
}

export interface AivenPostgresUserCredential {

    serviceId: number;

    username: string;

    password: string | null;

    passwordEncryptionType: string | null;

    passwordAvailable: boolean;
}

export interface AivenPostgresUserPasswordRequest {

    new_password?: string;
}

export interface AivenPostgresUserPasswordArgs
    extends AivenPostgresLiveScope {

    username: string;

    confirmation: string;

    request?: AivenPostgresUserPasswordRequest;
}

export interface AivenPostgresUserDeleteArgs
    extends AivenPostgresLiveScope {

    username: string;

    confirmation: string;
}


// ==================================================
// Connection pools
// ==================================================

export type AivenPostgresPoolMode =
    | "session"
    | "transaction"
    | "statement";

export interface AivenPostgresPool
    extends AivenPostgresResource {

    poolName: string;

    databaseName: string;

    username: string | null;

    poolMode: string | null;

    poolSize: number | null;
}

export interface AivenPostgresPoolArgs
    extends AivenPostgresScope {

    poolName: string;
}

export interface AivenPostgresPoolCreateRequest {

    pool_name: string;

    database: string;

    username?: string;

    pool_mode?: AivenPostgresPoolMode;

    pool_size?: number;
}

export interface AivenPostgresPoolUpdateRequest {

    database?: string;

    username?: string;

    pool_mode?: AivenPostgresPoolMode;

    pool_size?: number;
}

export interface AivenPostgresPoolCreateArgs
    extends AivenPostgresLiveScope {

    request: AivenPostgresPoolCreateRequest;
}

export interface AivenPostgresPoolUpdateArgs
    extends AivenPostgresLiveScope {

    poolName: string;

    request: AivenPostgresPoolUpdateRequest;
}

export interface AivenPostgresPoolDeleteArgs
    extends AivenPostgresLiveScope {

    poolName: string;

    confirmation: string;
}


// ==================================================
// Configuration
// ==================================================

export interface AivenPostgresConfiguration
    extends AivenPostgresServiceIdentity {

    id: number;

    serviceVersion: string | null;

    defaultVersion: string | null;

    latestAvailableVersion: string | null;

    userConfig: unknown;

    configSchema: unknown;

    configSyncedAt: string | null;

    schemaSyncedAt: string | null;

    createdAt: string;

    updatedAt: string;

    version: number;
}

export interface AivenPostgresConfigUpdateRequest {

    user_config: Record<string, unknown>;
}

export interface AivenPostgresConfigValidateArgs
    extends AivenPostgresLiveScope {

    request: AivenPostgresConfigUpdateRequest;
}

export interface AivenPostgresConfigUpdateArgs
    extends AivenPostgresConfigValidateArgs {

    confirmation: string;
}


// ==================================================
// Monitoring
// ==================================================

export type AivenPostgresMetricsPeriod =
    | "hour"
    | "day"
    | "week"
    | "month"
    | "year";

export interface AivenPostgresMetricsArgs
    extends AivenPostgresLiveScope {

    period?: AivenPostgresMetricsPeriod;
}

export interface AivenPostgresMetrics
    extends AivenPostgresServiceIdentity {

    serviceType: string;

    period: AivenPostgresMetricsPeriod;

    metricsAvailable: boolean;

    metrics: unknown;

    fetchedAt: string;
}


// ==================================================
// Connection details
// ==================================================

export interface AivenPostgresConnection
    extends AivenPostgresServiceIdentity {

    serviceVersion: string | null;

    state: string | null;

    host: string | null;

    port: number | null;

    database: string | null;

    username: string | null;

    providerSslMode: string | null;

    sslMode: string | null;

    jdbcUrl: string | null;

    connectionUri: string | null;

    passwordIncluded: boolean;

    fetchedAt: string;
}

export interface AivenPostgresConnectionConfigurations {

    serviceId: number;

    serviceName: string;

    springBootYaml: string;

    springBootProperties: string;

    python: string;

    nodeJs: string;

    psql: string;

    environmentVariables: string;

    pgAdmin: Record<string, unknown>;

    dbeaver: Record<string, unknown>;
}