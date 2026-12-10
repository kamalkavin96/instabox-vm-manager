import type {

    PostgresConfiguration,

    PostgresSettingChanges,

} from "./postgresConfiguration.utils";


interface ConfigurationScope {

    credentialId: number;

    serviceId: number;

}


interface ConfigurationMessage {

    message: string | null;

    errors: unknown[] | null;

}


function localPath(serviceId: number) {

    return `aiven/services/${serviceId}/postgresql/configuration`;

}


function livePath({

    credentialId,

    serviceId,

}: ConfigurationScope) {

    return `aiven/credentials/${credentialId}/services/${serviceId}/postgresql/configuration`;

}

export class PostgresConfigurationError extends Error {

    public readonly status: number;

    constructor(status: number) {

        super(`Configuration request failed (${status})`);

        this.name = "PostgresConfigurationError";

        this.status = status;

    }
}


async function request<T>(

    path: string,

    method: "GET" | "POST" | "PATCH" = "GET",

    body?: unknown,

    signal?: AbortSignal,

): Promise<T> {

    const baseUrl = String(
        import.meta.env.VITE_API_BASE_URL ?? "",
    ).replace(/\/+$/, "");


    const response = await fetch(

        `${baseUrl}/${path}`,

        {

            method,

            signal,

            cache: "no-store",

            headers: {

                Accept: "application/json",

                ...(body !== undefined && {

                    "Content-Type": "application/json",

                }),

            },

            ...(body !== undefined && {

                body: JSON.stringify(body),

            }),

        },

    );


    if (!response.ok) {

        throw new PostgresConfigurationError(
            response.status,
        );

    }


    return await response.json() as T;
}


export function getPostgresConfiguration(

    serviceId: number,

    signal?: AbortSignal,

) {

    return request<PostgresConfiguration>(

        localPath(serviceId),

        "GET",

        undefined,

        signal,

    );
}


export function syncPostgresConfiguration(
    scope: ConfigurationScope,
) {

    return request<PostgresConfiguration>(

        `${livePath(scope)}/sync`,

        "POST",

    );
}


export function syncPostgresConfigurationSchema(
    scope: ConfigurationScope,
) {

    return request<PostgresConfiguration>(

        `${livePath(scope)}/schema/sync`,

        "POST",

    );
}


export function validatePostgresConfiguration(

    scope: ConfigurationScope,

    changes: PostgresSettingChanges,

) {

    return request<ConfigurationMessage>(

        `${livePath(scope)}/validate`,

        "POST",

        {

            user_config: {

                pg: changes,

            },

        },

    );
}


export function updatePostgresConfiguration(

    scope: ConfigurationScope,

    serviceName: string,

    changes: PostgresSettingChanges,

) {

    const params = new URLSearchParams({

        confirmation: serviceName,

    });


    return request<ConfigurationMessage>(

        `${livePath(scope)}?${params.toString()}`,

        "PATCH",

        {

            user_config: {

                pg: changes,

            },

        },

    );
}


export function getConfigurationErrorMessage(
    error: unknown,
): string {

    if (error instanceof PostgresConfigurationError) {

        switch (error.status) {

            case 400:
                return "Configuration validation failed.";

            case 401:
                return "Authentication is required.";

            case 403:
                return "Access denied or configuration mutations are disabled.";

            case 404:
                return "Configuration is not available.";

            case 409:
                return "Configuration conflict. Synchronize and retry.";

            case 429:
                return "Too many requests. Try again later.";

            default:
                return "Unable to complete the configuration request.";

        }

    }


    return "Unable to connect to the configuration service.";
}