import {
    aivenPostgresPaths,
} from "./aivenPostgresPaths";

import type {
    AivenPostgresScope,
    AivenPostgresLiveScope,
    AivenPostgresMessageResponse,

    AivenPostgresUserCreateArgs,
    AivenPostgresUserCredential,
    AivenPostgresUserPasswordArgs,

    AivenPostgresConfiguration,
    AivenPostgresConfigValidateArgs,
    AivenPostgresConfigUpdateArgs,

    AivenPostgresConnection,
    AivenPostgresConnectionConfigurations,
} from "../types/aivenPostgres.types";


// ==================================================
// Internal HTTP request
// ==================================================

interface PostgresRequestOptions {

    method?: "GET" | "POST" | "PUT" | "PATCH";

    body?: unknown;

    params?: Record<string, string>;

    signal?: AbortSignal;
}


function buildUrl(
    path: string,
    params?: Record<string, string>,
): string {

    const baseUrl =
        import.meta.env.VITE_API_BASE_URL;

    if (
        typeof baseUrl !== "string" ||
        !baseUrl.trim()
    ) {

        throw new Error(
            "VITE_API_BASE_URL is not configured.",
        );

    }


    const base =
        baseUrl.replace(/\/+$/, "");

    const resource =
        path.replace(/^\/+/, "");

    const query = params

        ? new URLSearchParams(params).toString()

        : "";


    return `${base}/${resource}${query ? `?${query}` : ""}`;
}


async function executeRequest(
    path: string,
    options: PostgresRequestOptions = {},
    accept = "application/json",
): Promise<Response> {

    const headers = new Headers({

        Accept: accept,

    });


    if (options.body !== undefined) {

        headers.set(
            "Content-Type",
            "application/json",
        );

    }


    let response: Response;

    try {

        response = await fetch(

            buildUrl(
                path,
                options.params,
            ),

            {

                method: options.method ?? "GET",

                headers,

                cache: "no-store",

                credentials: "same-origin",

                signal: options.signal,

                body:
                    options.body === undefined

                        ? undefined

                        : JSON.stringify(
                            options.body,
                        ),

            },

        );

    } catch (error) {

        if (
            error instanceof Error &&
            error.name === "AbortError"
        ) {

            throw error;

        }


        throw {

            status: "FETCH_ERROR",

            error:
                "Unable to connect to the backend.",

        };

    }


    if (!response.ok) {

        // Do not expose raw provider responses.
        // They may contain sensitive information.

        throw {

            status: response.status,

            data: {

                message:
                    "PostgreSQL request failed.",

            },

        };

    }


    return response;
}


async function requestJson<T>(
    path: string,
    options?: PostgresRequestOptions,
): Promise<T> {

    const response =
        await executeRequest(
            path,
            options,
        );


    try {

        return await response.json() as T;

    } catch {

        throw {

            status: "PARSING_ERROR",

            originalStatus: response.status,

            error: "Invalid backend response.",

        };

    }
}


// ==================================================
// User management
// ==================================================

export async function createAivenPostgresUser(
    args: AivenPostgresUserCreateArgs,
    signal?: AbortSignal,
): Promise<AivenPostgresUserCredential> {

    return requestJson(

        aivenPostgresPaths.users.create(args),

        {

            method: "POST",

            body: args.request,

            signal,

        },

    );
}


export async function resetAivenPostgresUserPassword(
    args: AivenPostgresUserPasswordArgs,
    signal?: AbortSignal,
): Promise<AivenPostgresMessageResponse> {

    return requestJson(

        aivenPostgresPaths.users.resetPassword(
            args,
            args.username,
        ),

        {

            method: "PUT",

            params: {

                confirmation:
                    args.confirmation,

            },

            body: args.request,

            signal,

        },

    );
}


// ==================================================
// Configuration
// ==================================================

export async function getAivenPostgresConfiguration(
    args: AivenPostgresScope,
    signal?: AbortSignal,
): Promise<AivenPostgresConfiguration> {

    return requestJson(

        aivenPostgresPaths.configuration.details(
            args,
        ),

        {

            signal,

        },

    );
}


export async function syncAivenPostgresConfiguration(
    args: AivenPostgresLiveScope,
    signal?: AbortSignal,
): Promise<AivenPostgresConfiguration> {

    return requestJson(

        aivenPostgresPaths.configuration.sync(
            args,
        ),

        {

            method: "POST",

            signal,

        },

    );
}


export async function syncAivenPostgresConfigSchema(
    args: AivenPostgresLiveScope,
    signal?: AbortSignal,
): Promise<AivenPostgresConfiguration> {

    return requestJson(

        aivenPostgresPaths.configuration.syncSchema(
            args,
        ),

        {

            method: "POST",

            signal,

        },

    );
}


export async function validateAivenPostgresConfiguration(
    args: AivenPostgresConfigValidateArgs,
    signal?: AbortSignal,
): Promise<AivenPostgresMessageResponse> {

    return requestJson(

        aivenPostgresPaths.configuration.validate(
            args,
        ),

        {

            method: "POST",

            body: args.request,

            signal,

        },

    );
}


export async function updateAivenPostgresConfiguration(
    args: AivenPostgresConfigUpdateArgs,
    signal?: AbortSignal,
): Promise<AivenPostgresMessageResponse> {

    return requestJson(

        aivenPostgresPaths.configuration.update(
            args,
        ),

        {

            method: "PATCH",

            params: {

                confirmation:
                    args.confirmation,

            },

            body: args.request,

            signal,

        },

    );
}


// ==================================================
// Connection information
// ==================================================

export async function getAivenPostgresConnection(
    args: AivenPostgresLiveScope,
    signal?: AbortSignal,
): Promise<AivenPostgresConnection> {

    return requestJson(

        aivenPostgresPaths.connection.details(
            args,
        ),

        {

            signal,

        },

    );
}


export async function getAivenPostgresConnectionConfigurations(
    args: AivenPostgresLiveScope,
    signal?: AbortSignal,
): Promise<AivenPostgresConnectionConfigurations> {

    return requestJson(

        aivenPostgresPaths.connection.configurations(
            args,
        ),

        {

            signal,

        },

    );
}


// ==================================================
// Certificate download
// ==================================================

export async function downloadAivenPostgresCaCertificate(
    args: AivenPostgresLiveScope,
    signal?: AbortSignal,
): Promise<Blob> {

    const response = await executeRequest(

        aivenPostgresPaths.connection.caCertificate(
            args,
        ),

        {

            signal,

        },

        "application/octet-stream",

    );


    return response.blob();
}