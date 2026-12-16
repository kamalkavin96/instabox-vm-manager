import { aivenApi } from "../../api/aivenApi";

import {
    AIVEN_API_TAGS,
    AIVEN_HIERARCHY_TAGS,
} from "../../api/aivenApiTags";

import type {
    AivenAccount,
    AivenAddAccountRequest,
    AivenUpdateTokenRequest,
    AivenResourceCount,
    AivenBulkSyncResponse,
    AivenAccountSyncResult,
    AivenOperationResponse,
    AivenAccountOrganization,
} from "../types/aivenAccount.types";


const ACCOUNT_PATH = "aiven/accounts";


function accountPath(userId: string): string {

    return `${ACCOUNT_PATH}/${encodeURIComponent(userId)}`;

}


export const aivenAccountApi = aivenApi.injectEndpoints({

    endpoints: (builder) => ({

        // GET ALL ACCOUNTS

        getAivenAccounts:
            builder.query<AivenAccount[], void>({

                query: () => ACCOUNT_PATH,

                providesTags: [AIVEN_API_TAGS.ACCOUNT],

            }),


        // GET ACCOUNT DETAILS

        getAivenAccount:
            builder.query<AivenAccount, string>({

                query: (userId) => accountPath(userId),

                providesTags: [AIVEN_API_TAGS.ACCOUNT],

            }),


        // GET ACCOUNT ORGANIZATIONS

        getAivenAccountOrganizations:
            builder.query<AivenAccountOrganization[], string>({

                query: (userId) =>
                    `${accountPath(userId)}/organizations`,

                providesTags: [
                    AIVEN_API_TAGS.ACCOUNT,
                    AIVEN_API_TAGS.ORGANIZATION,
                ],

            }),


        // SYNC ALL ACCOUNTS

        syncAllAivenAccounts:
            builder.mutation<AivenBulkSyncResponse, void>({

                query: () => ({
                    url: `${ACCOUNT_PATH}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (result) =>
                    result && result.successfulAccounts > 0
                        ? AIVEN_HIERARCHY_TAGS
                        : [],

            }),


        // SYNC PARTICULAR ACCOUNT

        syncAivenAccount:
            builder.mutation<AivenAccountSyncResult, string>({

                query: (userId) => ({
                    url: `${accountPath(userId)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (result) =>
                    result?.status === "SUCCESS"
                        ? AIVEN_HIERARCHY_TAGS
                        : [],

            }),


        // DELETE ACCOUNT

        deleteAivenAccount:
            builder.mutation<AivenOperationResponse, string>({

                query: (userId) => ({
                    url: accountPath(userId),
                    method: "DELETE",
                }),

                invalidatesTags: (_result, error) =>
                    error ? [] : AIVEN_HIERARCHY_TAGS,

            }),

    }),

    overrideExisting: false,

});


export const {

    useGetAivenAccountsQuery,

    useGetAivenAccountQuery,

    useGetAivenAccountOrganizationsQuery,

    useSyncAllAivenAccountsMutation,

    useSyncAivenAccountMutation,

    useDeleteAivenAccountMutation,

} = aivenAccountApi;


// =============================================================
// SECURE TOKEN REQUESTS
// =============================================================

async function executeTokenRequest(

    path: string,

    method: "POST" | "PUT",

    request: AivenAddAccountRequest | AivenUpdateTokenRequest,

): Promise<AivenResourceCount> {

    const baseUrl = import.meta.env.VITE_API_BASE_URL;

    if (!baseUrl) {

        throw new Error("API base URL is not configured");

    }

    const response = await fetch(

        `${baseUrl.replace(/\/+$/, "")}/${path}`,

        {
            method,

            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },

            body: JSON.stringify(request),

            cache: "no-store",
        },

    );

    if (!response.ok) {

        const error = await response.json().catch(() => null);

        throw new Error(
            typeof error?.message === "string"
                ? error.message
                : `Request failed (${response.status})`,
        );

    }

    return response.json();

}


// ADD ACCOUNT

export function addAivenAccount(
    request: AivenAddAccountRequest,
): Promise<AivenResourceCount> {

    return executeTokenRequest(
        ACCOUNT_PATH,
        "POST",
        request,
    );

}


// UPDATE ACCOUNT TOKEN

export function updateAivenAccountToken(
    userId: string,
    request: AivenResourceCount extends never
        ? never
        : AivenUpdateTokenRequest,
): Promise<AivenResourceCount> {

    return executeTokenRequest(
        `${accountPath(userId)}/token`,
        "PUT",
        request,
    );

}