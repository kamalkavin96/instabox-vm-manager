export const EDITABLE_POSTGRES_SETTINGS = [

    "log_min_duration_statement",
    "idle_in_transaction_session_timeout",
    "statement_timeout",
    "lock_timeout",
    "max_parallel_workers",
    "max_parallel_workers_per_gather",

] as const;


export type PostgresSettingName =
    typeof EDITABLE_POSTGRES_SETTINGS[number];


export type PostgresSettingValues =
    Partial<Record<PostgresSettingName, string>>;


export type PostgresSettingChanges =
    Partial<Record<PostgresSettingName, number>>;


export interface PostgresSettingSchema {

    name: PostgresSettingName;

    title: string;

    description: string;

    minimum?: number;

    maximum?: number;

    defaultValue?: number;

    readOnly: boolean;

}


export interface PostgresConfiguration {

    id: number;

    serviceId: number;

    organizationId: string;

    projectId: string;

    serviceName: string;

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


export function asObject(
    value: unknown,
): Record<string, unknown> {

    if (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    ) {

        return value as Record<string, unknown>;

    }

    return {};
}


function asNumber(
    value: unknown,
): number | undefined {

    return (
        typeof value === "number" &&
        Number.isFinite(value)
    )
        ? value
        : undefined;
}


export function getPostgresSettingSchemas(
    schema: unknown,
): PostgresSettingSchema[] {

    const root = asObject(schema);

    const properties =
        asObject(root.properties);

    const pg =
        asObject(properties.pg);

    const pgProperties =
        asObject(pg.properties);


    return EDITABLE_POSTGRES_SETTINGS.flatMap(
        (name) => {

            const property =
                asObject(pgProperties[name]);


            if (property.type !== "integer") {

                return [];

            }


            return [{

                name,

                title:
                    typeof property.title === "string"
                        ? property.title
                        : name,

                description:
                    typeof property.description === "string"
                        ? property.description
                        : "",

                minimum: asNumber(property.minimum),

                maximum: asNumber(property.maximum),

                defaultValue: asNumber(property.default),

                readOnly: property.readOnly === true,

            }];

        },
    );
}


export function getPostgresSettingValues(
    userConfig: unknown,
): PostgresSettingValues {

    const pg =
        asObject(asObject(userConfig).pg);


    const values: PostgresSettingValues = {};


    for (const name of EDITABLE_POSTGRES_SETTINGS) {

        const value = pg[name];

        if (typeof value === "number") {

            values[name] = String(value);

        }

    }


    return values;
}


export function validatePostgresSettings(

    values: PostgresSettingValues,

    original: PostgresSettingValues,

    schemas: PostgresSettingSchema[],

) {

    const errors:
        Partial<Record<PostgresSettingName, string>> = {};

    const changes: PostgresSettingChanges = {};


    for (const schema of schemas) {

        const name = schema.name;

        const value = values[name] ?? "";

        const previous = original[name] ?? "";


        if (
            schema.readOnly ||
            value === previous ||
            value.trim() === ""
        ) continue;


        if (!/^-?\d+$/.test(value.trim())) {

            errors[name] = "Enter a valid integer.";

            continue;

        }


        const number = Number(value);


        if (!Number.isSafeInteger(number)) {

            errors[name] = "Invalid integer range.";

            continue;

        }


        if (
            schema.minimum !== undefined &&
            number < schema.minimum
        ) {

            errors[name] =
                `Minimum value: ${schema.minimum}`;

            continue;

        }


        if (
            schema.maximum !== undefined &&
            number > schema.maximum
        ) {

            errors[name] =
                `Maximum value: ${schema.maximum}`;

            continue;

        }


        if (
            previous !== "" &&
            number === Number(previous)
        ) continue;


        changes[name] = number;

    }


    return {

        errors,

        changes,

        valid: Object.keys(errors).length === 0,

        hasChanges: Object.keys(changes).length > 0,

    };
}