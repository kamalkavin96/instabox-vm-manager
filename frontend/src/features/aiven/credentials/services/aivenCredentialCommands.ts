import { aivenApiPaths } from "../../api/aivenApiPaths";

import type {
    AivenCredential,
    AivenCredentialCreateRequest,
    AivenCredentialUpdateRequest,
} from "../types/aivenCredential.types";


async function executeCredentialCommand(
    path: string,
    method: "POST" | "PATCH",
    body:
        | AivenCredentialCreateRequest
        | AivenCredentialUpdateRequest,
): Promise<AivenCredential> {

    const baseUrl =
        import.meta.env.VITE_API_BASE_URL;

    if (!baseUrl) {
        throw new Error("API base URL is not configured");
    }

    const url =
        `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;

    let response: Response;

    try {

        response = await fetch(url, {
            method,
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify(body),
            cache: "no-store",
        });

    } catch {

        throw {
            status: "FETCH_ERROR",
        };

    }

    if (!response.ok) {

        throw {
            status: response.status,
        };

    }

    try {

        return await response.json();

    } catch {

        throw {
            status: "PARSING_ERROR",
            originalStatus: response.status,
        };

    }

}


export function createAivenCredential(
    request: AivenCredentialCreateRequest,
): Promise<AivenCredential> {

    return executeCredentialCommand(
        aivenApiPaths.credentials.list,
        "POST",
        request,
    );

}


export function updateAivenCredential(
    id: number,
    request: AivenCredentialUpdateRequest,
): Promise<AivenCredential> {

    return executeCredentialCommand(
        aivenApiPaths.credentials.details(id),
        "PATCH",
        request,
    );

}