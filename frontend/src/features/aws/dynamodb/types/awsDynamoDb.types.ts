export type DynamoDbBillingMode =
    | "PAY_PER_REQUEST"
    | "PROVISIONED";

export type DynamoDbKeyType =
    | "S"
    | "N"
    | "B";

export type DynamoDbTableClass =
    | "STANDARD"
    | "STANDARD_INFREQUENT_ACCESS";

export type DynamoDbStreamViewType =
    | "KEYS_ONLY"
    | "NEW_IMAGE"
    | "OLD_IMAGE"
    | "NEW_AND_OLD_IMAGES";

export interface AwsDynamoDbTable {

    id: number | null;

    accountId: number;

    region: string;

    tableId: string | null;

    tableName: string;

    tableArn: string | null;

    tableStatus: string;

    billingMode: DynamoDbBillingMode;

    tableClass: DynamoDbTableClass;

    partitionKey: string;

    partitionKeyType: DynamoDbKeyType;

    sortKey: string | null;

    sortKeyType: DynamoDbKeyType | null;

    itemCount: number | null;

    tableSizeBytes: number | null;

    readCapacityUnits: number | null;

    writeCapacityUnits: number | null;

    deletionProtectionEnabled: boolean;

    streamEnabled: boolean;

    streamViewType: DynamoDbStreamViewType | null;

    streamArn: string | null;

    tableDetails: Record<string, unknown> | null;

    awsCreatedAt: string | null;

    syncedAt: string | null;
}

export interface DynamoDbTableIdentifier {

    accountId: number;

    region: string;

    tableName: string;
}

export interface AwsDynamoDbCreateTableRequest {

    tableName: string;

    partitionKey: string;

    partitionKeyType: DynamoDbKeyType;

    sortKey?: string;

    sortKeyType?: DynamoDbKeyType;

    billingMode: DynamoDbBillingMode;

    readCapacityUnits?: number;

    writeCapacityUnits?: number;

    tableClass: DynamoDbTableClass;

    deletionProtectionEnabled: boolean;

    streamEnabled: boolean;

    streamViewType?: DynamoDbStreamViewType;

    tags?: Record<string, string>;
}

export interface AwsDynamoDbUpdateTableRequest {

    billingMode?: DynamoDbBillingMode;

    readCapacityUnits?: number;

    writeCapacityUnits?: number;

    tableClass?: DynamoDbTableClass;

    deletionProtectionEnabled?: boolean;

    streamEnabled?: boolean;

    streamViewType?: DynamoDbStreamViewType;
}

export interface AwsDynamoDbSyncFailure {

    accountId: number;

    region: string | null;

    message: string;
}

export interface AwsDynamoDbSyncResponse {

    status:
        | "SUCCESS"
        | "PARTIAL_SUCCESS"
        | "FAILED"
        | "EMPTY";

    successfulRegions: number;

    failedRegions: number;

    synchronizedTables: number;

    failures: AwsDynamoDbSyncFailure[];
}