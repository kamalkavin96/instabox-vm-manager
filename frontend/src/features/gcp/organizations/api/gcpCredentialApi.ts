import type {
    GcpAccount,
    GcpAccountRequest,
    GcpVerificationResponse,
} from "../types/gcpOrganization.types";

const API_BASE = (
    import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/$/, "");

const BASE = `${API_BASE}/gcp/organizations/accounts`;

async function credentialRequest<T>(
    url: string,
    method: string,
    body: GcpAccountRequest,
): Promise<T> {

    const response = await fetch(url, {
        method,
        credentials: "include",
        cache: "no-store",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        throw new Error(
            `GCP request failed (${response.status})`
        );
    }

    return response.json() as Promise<T>;
}

export const gcpCredentialApi = {

    register: (request: GcpAccountRequest) =>
        credentialRequest<GcpAccount>(
            BASE,
            "POST",
            request,
        ),

    verify: (request: GcpAccountRequest) =>
        credentialRequest<GcpVerificationResponse>(
            `${BASE}/verify`,
            "POST",
            request,
        ),

    update: (
        accountId: number,
        request: GcpAccountRequest,
    ) =>
        credentialRequest<GcpAccount>(
            `${BASE}/${accountId}`,
            "PUT",
            request,
        ),
};