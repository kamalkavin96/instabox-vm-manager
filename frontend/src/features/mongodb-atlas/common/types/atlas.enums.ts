// ==================================================
// ATLAS ADMINISTRATION AUTHENTICATION
// ==================================================

export type AtlasAuthType =
    | "API_KEY"
    | "SERVICE_ACCOUNT";


// ==================================================
// ACCOUNT STATUS
// ==================================================

export type AtlasAccountStatus =
    | "PENDING"
    | "ACTIVE"
    | "INVALID_CREDENTIALS"
    | "ACCESS_DENIED"
    | "DISABLED"
    | "ERROR";


// ==================================================
// SYNCHRONIZATION STATUS
// ==================================================

export type AtlasSyncStatus =
    | "PENDING"
    | "SYNCING"
    | "SUCCESS"
    | "PARTIAL_SUCCESS"
    | "FAILED";


// ==================================================
// RESOURCE STATUS
// ==================================================

export type AtlasResourceStatus =
    | "ACTIVE"
    | "UNAVAILABLE"
    | "UNKNOWN";


// ==================================================
// DEPLOYMENT TYPE
// ==================================================

export type AtlasDeploymentType =
    | "FREE"
    | "FLEX"
    | "DEDICATED"
    | "UNKNOWN";


// ==================================================
// CONNECTION TYPE
// ==================================================

export type AtlasConnectionType =
    | "ATLAS_SRV"
    | "CUSTOM_URI"
    | "HOST_PORT";


// ==================================================
// DATABASE AUTHENTICATION TYPE
// ==================================================

export type AtlasDatabaseAuthType =
    | "NONE"
    | "URI_EMBEDDED"
    | "USERNAME_PASSWORD"
    | "X509"
    | "AWS_IAM"
    | "OIDC";


// ==================================================
// CONNECTION STATUS
// ==================================================

export type AtlasConnectionStatus =
    | "NOT_TESTED"
    | "TESTING"
    | "CONNECTED"
    | "AUTHENTICATION_FAILED"
    | "CONNECTION_TIMEOUT"
    | "NETWORK_ERROR"
    | "FAILED";


// ==================================================
// COMMON TYPES
// ==================================================

export type AtlasSortDirection =
    | "asc"
    | "desc";

export type AtlasResourceType =
    | "ACCOUNT"
    | "ORGANIZATION"
    | "PROJECT"
    | "CLUSTER"
    | "CONNECTION";