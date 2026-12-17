import type {
    AtlasConnectionType,
    AtlasConnectionStatus,
    AtlasDatabaseAuthType,
} from "../../common/types/atlas.enums";

import type {
    AtlasUUID,
    AtlasTimestamp,
    AtlasBaseEntity,
} from "../../common/types/atlas.common.types";


// ==================================================
// CONNECTION RESPONSE
// ==================================================

export interface AtlasConnectionResponse
    extends AtlasBaseEntity {

    accountId: AtlasUUID;

    organizationId: AtlasUUID;

    projectId: AtlasUUID;

    clusterId: AtlasUUID;

    connectionName: string;

    description: string | null;

    connectionType: AtlasConnectionType;

    authType: AtlasDatabaseAuthType;

    connectionStringConfigured: boolean;

    username: string | null;

    passwordConfigured: boolean;

    host: string | null;

    port: number | null;

    databaseName: string | null;

    authDatabase: string | null;

    replicaSet: string | null;

    tlsEnabled: boolean;

    defaultConnection: boolean;

    connectionStatus: AtlasConnectionStatus;

    connectionError: string | null;

    lastTestedAt: AtlasTimestamp | null;
}


// ==================================================
// CREATE CONNECTION REQUEST
// ==================================================

export interface AtlasConnectionCreateRequest {

    connectionName: string;

    description?: string | null;

    connectionType: AtlasConnectionType;

    authType: AtlasDatabaseAuthType;

    connectionString?: string | null;

    username?: string | null;

    password?: string | null;

    host?: string | null;

    port?: number | null;

    databaseName?: string | null;

    authDatabase?: string | null;

    replicaSet?: string | null;

    tlsEnabled?: boolean;

    defaultConnection?: boolean;
}


// ==================================================
// UPDATE CONNECTION REQUEST
// ==================================================

export type AtlasConnectionUpdateRequest =
    Partial<AtlasConnectionCreateRequest>;


// ==================================================
// CREATE CONNECTION MUTATION ARGUMENT
// ==================================================

export interface AtlasCreateConnectionArgs {

    clusterId: AtlasUUID;

    request: AtlasConnectionCreateRequest;
}


// ==================================================
// UPDATE CONNECTION MUTATION ARGUMENT
// ==================================================

export interface AtlasUpdateConnectionArgs {

    connectionId: AtlasUUID;

    request: AtlasConnectionUpdateRequest;
}


// ==================================================
// CONNECTION TEST RESPONSE
// ==================================================

export interface AtlasConnectionTestResponse {

    connectionId: AtlasUUID;

    clusterId: AtlasUUID;

    connectionName: string;

    success: boolean;

    status: AtlasConnectionStatus;

    message: string;

    latencyMs: number | null;

    durationMs: number;

    serverVersion: string | null;

    testedAt: AtlasTimestamp;
}


// ==================================================
// CONNECTION FORM VALUES
// ==================================================

export interface AtlasConnectionFormValues {

    connectionName: string;

    description: string;

    connectionType: AtlasConnectionType;

    authType: AtlasDatabaseAuthType;

    connectionString: string;

    username: string;

    password: string;

    host: string;

    port: string;

    databaseName: string;

    authDatabase: string;

    replicaSet: string;

    tlsEnabled: boolean;

    defaultConnection: boolean;
}


// ==================================================
// CURRENTLY SUPPORTED AUTHENTICATION METHODS
// ==================================================

export type AtlasSupportedDatabaseAuthType =
    Extract<
        AtlasDatabaseAuthType,
        "NONE" | "URI_EMBEDDED" | "USERNAME_PASSWORD"
    >;