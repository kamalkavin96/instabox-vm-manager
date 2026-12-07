import type {
    AwsDynamoDbTable,
} from "../types/awsDynamoDb.types";

export function formatBytes(
    bytes?: number | null
): string {

    if (bytes == null) return "—";

    if (bytes === 0) return "0 B";

    const units = ["B", "KB", "MB", "GB", "TB"];

    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );

    return `${(
        bytes / Math.pow(1024, index)
    ).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

export function formatDate(
    value?: string | null
): string {

    if (!value) return "—";

    return new Date(value).toLocaleString();
}

export function formatNumber(
    value?: number | null
): string {

    if (value == null) return "—";

    return value.toLocaleString();
}

export function getTableRoute(
    table: AwsDynamoDbTable
): string {

    return `/aws/dynamodb/${table.accountId}/${encodeURIComponent(
        table.region
    )}/${encodeURIComponent(table.tableName)}`;
}

export function getApiError(
    error: unknown
): string {

    if (error instanceof Error) {
        return error.message;
    }

    if (typeof error === "object" && error !== null) {

        const response = error as {
            data?: {
                message?: string;
                detail?: string;
                error?: string;
            };
            error?: string;
        };

        return response.data?.message
            ?? response.data?.detail
            ?? response.data?.error
            ?? response.error
            ?? "Request failed";
    }

    return "Request failed";
}