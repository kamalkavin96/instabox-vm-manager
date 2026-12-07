import type {
    TailscaleAccount,
    TailscaleAccountRequest,
    TailscaleVerificationResponse,
} from "../types/tailscaleAccount.types";

const BASE_URL =
    `${import.meta.env.VITE_API_BASE_URL}/tailscale/accounts`;

async function request<T>(
    path: string,
    method: string,
    body: TailscaleAccountRequest
): Promise<T> {

    const response = await fetch(`${BASE_URL}${path}`, {

        method,

        credentials: "include",

        cache: "no-store",

        headers: {
            "Content-Type": "application/json",
        },

        body: JSON.stringify(body),
    });

    if (!response.ok) {

        const error = await response.json()
            .catch(() => null);

        throw new Error(
            error?.message ??
            "Tailscale account request failed"
        );
    }

    return response.json();
}

export const tailscaleCredentialApi = {

    create: (body: TailscaleAccountRequest) =>
        request<TailscaleAccount>("", "POST", body),

    update: (
        accountId: number,
        body: TailscaleAccountRequest
    ) =>
        request<TailscaleAccount>(
            `/${accountId}`,
            "PUT",
            body
        ),

    verify: (body: TailscaleAccountRequest) =>
        request<TailscaleVerificationResponse>(
            "/verify",
            "POST",
            body
        ),
};