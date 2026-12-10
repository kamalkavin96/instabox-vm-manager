import type {
    AivenPostgresResource,
    AivenPostgresPoolMode,
    AivenPostgresMetricsPeriod,
} from "../types/aivenPostgres.types";


// ==================================================
// Constants
// ==================================================

export const POSTGRES_POOL_MODES = [

    "session",

    "transaction",

    "statement",

] as const satisfies readonly AivenPostgresPoolMode[];


export const POSTGRES_METRICS_PERIODS = [

    "hour",

    "day",

    "week",

    "month",

    "year",

] as const satisfies readonly AivenPostgresMetricsPeriod[];


export const POSTGRES_METRICS_PERIOD_LABELS:
    Record<AivenPostgresMetricsPeriod, string> = {

        hour: "Last Hour",

        day: "Last 24 Hours",

        week: "Last Week",

        month: "Last Month",

        year: "Last Year",

    };


export const POSTGRES_POOL_MODE_LABELS:
    Record<AivenPostgresPoolMode, string> = {

        session: "Session",

        transaction: "Transaction",

        statement: "Statement",

    };


// ==================================================
// Service type
// ==================================================

export function isPostgresService(
    serviceType: string | null | undefined,
): boolean {

    return serviceType
        ?.trim()
        .toLowerCase() === "pg";
}


// ==================================================
// Validation
// ==================================================

export function isValidPostgresDatabaseName(
    value: string,
): boolean {

    const name = value.trim();

    return (
        name.length >= 1 &&
        name.length <= 40
    );
}


export function isValidPostgresUsername(
    value: string,
): boolean {

    const username = value.trim();

    return (
        username.length >= 1 &&
        username.length <= 64
    );
}


export function isValidPostgresPoolName(
    value: string,
): boolean {

    const name = value.trim();

    return (
        name.length >= 1 &&
        name.length <= 63
    );
}


export function isValidPostgresPoolSize(
    value: number,
): boolean {

    return (
        Number.isInteger(value) &&
        value >= 1 &&
        value <= 10000
    );
}


export function isValidPostgresPoolMode(
    value: string,
): value is AivenPostgresPoolMode {

    return POSTGRES_POOL_MODES.some(

        (mode) => mode === value,

    );
}


export function isValidPostgresMetricsPeriod(
    value: string,
): value is AivenPostgresMetricsPeriod {

    return POSTGRES_METRICS_PERIODS.some(

        (period) => period === value,

    );
}


export function isValidPostgresPassword(
    value: string,
): boolean {

    return (
        value.length >= 8 &&
        value.length <= 256
    );
}


export function matchesPostgresConfirmation(
    expected: string,
    actual: string,
): boolean {

    return actual === expected;
}


// ==================================================
// Resource status
// ==================================================

export function getPostgresResourceStatus(
    resource: AivenPostgresResource,
): "Present" | "Missing" {

    return resource.present

        ? "Present"

        : "Missing";
}


export function getPostgresResourceSummary<
    T extends AivenPostgresResource
>(
    resources: readonly T[],
) {

    const present = resources.filter(

        (resource) => resource.present,

    ).length;


    return {

        total: resources.length,

        present,

        missing: resources.length - present,

    };
}


// ==================================================
// Search
// ==================================================

export function matchesPostgresSearch(
    search: string,
    ...values: unknown[]
): boolean {

    const normalized =
        search.trim().toLowerCase();


    if (!normalized) return true;


    return values.some((value) => {

        if (value == null) return false;

        return String(value)

            .toLowerCase()

            .includes(normalized);

    });
}


// ==================================================
// Display helpers
// ==================================================

export function getPostgresPoolModeLabel(
    value: string | null | undefined,
): string {

    if (!value) return "—";


    return isValidPostgresPoolMode(value)

        ? POSTGRES_POOL_MODE_LABELS[value]

        : value;
}


export function getPostgresReplicationLabel(
    value: boolean | null | undefined,
): string {

    if (value == null) return "Unknown";


    return value

        ? "Allowed"

        : "Not Allowed";
}


const PROTECTED_POSTGRES_USERS = new Set([

    "avnadmin",

    "postgres",

    "aiven",

    "replication",

]);


export function isProtectedPostgresUser(
    username: string,
): boolean {

    return (
        PROTECTED_POSTGRES_USERS.has(username) ||
        username.startsWith("pg_")
    );
}