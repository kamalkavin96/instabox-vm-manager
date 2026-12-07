export interface OracleBucket {

    id: number;

    tenancyId: string;

    compartmentId: string;

    namespaceName: string;

    bucketName: string;

    region: string;

    bucketId: string;

    storageTier: string;

    publicAccessType: string;

    versioning: string;

    objectEventsEnabled: boolean;

    replicationEnabled: boolean;

    readOnly: boolean;

    approximateCount: number | null;

    approximateSize: number | null;

    kmsKeyId: string | null;

    metadata: Record<string, string> | null;

    freeformTags: Record<string, string> | null;

    definedTags: Record<string, unknown> | null;

    bucketCreatedAt: string | null;

    syncedAt: string | null;
}

export interface OracleObject {

    name: string;

    size: number;

    etag: string;

    storageTier: string | null;

    archivalState: string | null;

    timeCreated: string | null;

    timeModified: string | null;
}

export interface OracleObjectList {

    objects: OracleObject[];

    prefixes: string[];

    nextStartWith: string | null;
}

export interface BucketCreateRequest {

    compartmentId: string;

    region: string;

    bucketName: string;

    storageTier: "Standard" | "Archive";

    versioningEnabled: boolean;

    objectEventsEnabled: boolean;

    kmsKeyId?: string;

    freeformTags?: Record<string, string>;
}

export interface BucketUpdateRequest {

    versioning?: "Enabled" | "Suspended";

    objectEventsEnabled?: boolean;

    metadata?: Record<string, string>;

    freeformTags?: Record<string, string>;
}

export interface BucketSyncResponse {

    status: "SUCCESS" | "PARTIAL_SUCCESS" | "FAILED" | "EMPTY";

    totalTenancies: number;

    successfulScopes: number;

    failedScopes: number;

    synchronizedBuckets: number;

    failures: {

        tenancyId: string;

        compartmentId: string | null;

        region: string | null;

        message: string;

    }[];
}

export interface ObjectListArgs {

    id: number;

    prefix?: string;

    start?: string;

    recursive?: boolean;

    limit?: number;
}