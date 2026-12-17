import type {
    AtlasResourceStatus,
    AtlasResourceType,
    AtlasSortDirection,
    AtlasSyncStatus,
} from "./atlas.enums";


// ==================================================
// COMMON PRIMITIVE TYPES
// ==================================================

export type AtlasUUID = string;

export type AtlasTimestamp = string;

export type AtlasNullable<T> = T | null;


// ==================================================
// JSON METADATA
// ==================================================

export type AtlasJsonPrimitive =
    | string
    | number
    | boolean
    | null;

export type AtlasJsonValue =
    | AtlasJsonPrimitive
    | AtlasJsonObject
    | AtlasJsonValue[];

export interface AtlasJsonObject {
    [key: string]: AtlasJsonValue;
}


// ==================================================
// BASE ENTITY
// ==================================================

export interface AtlasBaseEntity {

    id: AtlasUUID;

    createdAt: AtlasTimestamp;

    updatedAt: AtlasTimestamp;
}


// ==================================================
// SYNCHRONIZED ENTITY
// ==================================================

export interface AtlasSynchronizedEntity
    extends AtlasBaseEntity {

    syncStatus: AtlasSyncStatus;

    syncError: string | null;

    syncedAt: AtlasTimestamp | null;
}


// ==================================================
// RESOURCE ENTITY
// ==================================================

export interface AtlasResourceEntity
    extends AtlasSynchronizedEntity {

    resourceStatus: AtlasResourceStatus;
}


// ==================================================
// PAGINATION RESPONSE
// ==================================================

export interface AtlasPageResponse<T> {

    content: T[];

    page: number;

    size: number;

    totalElements: number;

    totalPages: number;

    first: boolean;

    last: boolean;

    hasNext: boolean;

    hasPrevious: boolean;
}


// ==================================================
// PAGINATION REQUEST
// ==================================================

export interface AtlasPageParams {

    page?: number;

    size?: number;

    search?: string;

    sortBy?: string;

    sortDirection?: AtlasSortDirection;
}


// ==================================================
// RESOURCE SCOPE
// ==================================================

export interface AtlasResourceScope {

    accountId?: AtlasUUID;

    organizationId?: AtlasUUID;

    projectId?: AtlasUUID;

    clusterId?: AtlasUUID;
}


// ==================================================
// COMMON OPERATION RESPONSE
// ==================================================

export interface AtlasOperationResponse {

    success: boolean;

    message: string;

    timestamp: AtlasTimestamp;
}


// ==================================================
// DELETE RESPONSE
// ==================================================

export interface AtlasDeleteResponse {

    success: boolean;

    resourceId: AtlasUUID;

    resourceType: AtlasResourceType;

    message: string;

    deletedAccounts: number;

    deletedOrganizations: number;

    deletedProjects: number;

    deletedClusters: number;

    deletedConnections: number;

    timestamp: AtlasTimestamp;
}


// ==================================================
// ERROR RESPONSE
// ==================================================

export interface AtlasErrorResponse {

    success: boolean;

    status: number;

    errorCode: string;

    message: string;

    path: string;

    fieldErrors: Record<string, string> | null;

    timestamp: AtlasTimestamp;
}