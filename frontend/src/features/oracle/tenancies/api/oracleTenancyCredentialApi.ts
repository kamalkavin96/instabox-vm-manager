import type {
    OracleTenancy,
    OracleTenancyCreateRequest,
    OracleTenancyUpdateRequest,
    OracleCredentialVerificationResponse,
    OracleApiError,
} from "../types/tenancy.types";

const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ?? "/api/v1"
).replace(/\/+$/, "");

const BASE_URL = `${API_BASE_URL}/oracle/tenancies`;

async function request<T>(
    path: string,
    method: "POST" | "PUT",
    body: unknown,
): Promise<T> {

    const response = await fetch(`${BASE_URL}${path}`, {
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

        const error: OracleApiError = await response
            .json()
            .catch(() => ({}));

        throw new Error(
            error.message ||
            `Oracle request failed (${response.status})`,
        );
    }

    return response.json() as Promise<T>;
}

export const oracleTenancyCredentialApi = {

    create(
        body: OracleTenancyCreateRequest,
    ): Promise<OracleTenancy> {

        return request("", "POST", body);
    },

    update(
        tenancyId: string,
        body: OracleTenancyUpdateRequest,
    ): Promise<OracleTenancy> {

        return request(
            `/${encodeURIComponent(tenancyId)}`,
            "PUT",
            body,
        );
    },

    verify(
        body: OracleTenancyCreateRequest,
    ): Promise<OracleCredentialVerificationResponse> {

        return request("/verify", "POST", body);
    },
};