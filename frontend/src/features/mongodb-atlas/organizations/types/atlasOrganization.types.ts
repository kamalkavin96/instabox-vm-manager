import type {
    AtlasResourceStatus,
    AtlasSyncStatus,
} from "../../common/types/atlas.enums";

import type {
    AtlasUUID,
    AtlasJsonObject,
    AtlasResourceEntity,
    AtlasPageParams,
    AtlasPageResponse,
} from "../../common/types/atlas.common.types";


// ==================================================
// ORGANIZATION RESPONSE
// ==================================================

export interface AtlasOrganizationResponse
    extends AtlasResourceEntity {

    accountId: AtlasUUID;

    organizationId: string;

    organizationName: string;

    description: string | null;

    metadata: AtlasJsonObject | null;
}


// ==================================================
// ORGANIZATION LIST PARAMETERS
// ==================================================

export interface AtlasOrganizationListParams
    extends AtlasPageParams {

    accountId?: AtlasUUID;

    resourceStatus?: AtlasResourceStatus;

    syncStatus?: AtlasSyncStatus;
}


// ==================================================
// ORGANIZATION SCOPE
// ==================================================

export interface AtlasOrganizationScope {

    accountId?: AtlasUUID;
}


// ==================================================
// ORGANIZATION PAGE RESPONSE
// ==================================================

export type AtlasOrganizationPageResponse =
    AtlasPageResponse<AtlasOrganizationResponse>;


// ==================================================
// ORGANIZATION SUMMARY
// ==================================================

export interface AtlasOrganizationSummaryResponse {

    accountId: AtlasUUID | null;

    organizationId: AtlasUUID | null;

    totalOrganizations: number;

    activeOrganizations: number;

    unavailableOrganizations: number;

    unknownOrganizations: number;

    syncedOrganizations: number;

    syncingOrganizations: number;

    partiallySyncedOrganizations: number;

    failedOrganizations: number;

    totalProjects: number;

    totalClusters: number;

    freeClusters: number;

    flexClusters: number;

    dedicatedClusters: number;

    unknownClusters: number;

    totalConnections: number;
}