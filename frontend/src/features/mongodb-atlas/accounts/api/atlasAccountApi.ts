import { trackAtlasDeletion } from "../../common/utils/atlasDelete.utils";

import { trackAtlasSynchronization } from "../../common/utils/atlasSyncResult.utils";

import {
    atlasBaseApi,
    atlasQueryParams,
    ATLAS_CACHE,
} from "../../common/api/atlasBaseApi";

import {
    ATLAS_ENDPOINTS,
} from "../../common/constants/atlas.endpoints";

import {
    ATLAS_TAGS,
} from "../../common/constants/atlas.tags";

import type {
    AtlasUUID,
    AtlasDeleteResponse,
} from "../../common/types/atlas.common.types";

import type {
    AtlasAccountSyncResult,
} from "../../common/types/atlas.sync.types";

import type {
    AtlasAccountResponse,
    AtlasAccountListParams,
    AtlasAccountPageResponse,
    AtlasAccountSummaryResponse,
    AtlasCreateAccountRequest,
    AtlasCreateAccountResponse,
    AtlasUpdateAccountArgs,
    AtlasUpdateCredentialsArgs,
    AtlasAccountValidationResponse,
} from "../types/atlasAccount.types";


const ENDPOINTS = ATLAS_ENDPOINTS.ACCOUNTS;


export const atlasAccountApi =
    atlasBaseApi.injectEndpoints({

        endpoints: (builder) => ({


            // ==========================================
            // GET ACCOUNTS
            // ==========================================

            getAtlasAccounts: builder.query<
                AtlasAccountPageResponse,
                AtlasAccountListParams | void
            >({

                query: (params) => ({

                    url: ENDPOINTS.LIST,

                    method: "GET",

                    params: atlasQueryParams(params),

                }),

                providesTags: (result) => [

                    {
                        type: ATLAS_TAGS.ACCOUNT,
                        id: "LIST",
                    },

                    ...(result?.content ?? []).map(
                        (account) => ({

                            type: ATLAS_TAGS.ACCOUNT,

                            id: account.id,

                        })
                    ),

                ],

            }),


            // ==========================================
            // GET ACCOUNT
            // ==========================================

            getAtlasAccount: builder.query<
                AtlasAccountResponse,
                AtlasUUID
            >({

                query: (accountId) =>
                    ENDPOINTS.DETAILS(accountId),

                providesTags: (_result, _error, accountId) => [

                    {
                        type: ATLAS_TAGS.ACCOUNT,
                        id: accountId,
                    },

                ],

            }),


            // ==========================================
            // GET GLOBAL SUMMARY
            // ==========================================

            getAtlasAccountsSummary: builder.query<
                AtlasAccountSummaryResponse,
                void
            >({

                query: () => ENDPOINTS.SUMMARY,

                providesTags: [

                    {
                        type: ATLAS_TAGS.ACCOUNT_SUMMARY,
                        id: "GLOBAL",
                    },

                ],

            }),


            // ==========================================
            // GET ACCOUNT SUMMARY
            // ==========================================

            getAtlasAccountSummary: builder.query<
                AtlasAccountSummaryResponse,
                AtlasUUID
            >({

                query: (accountId) =>
                    ENDPOINTS.ACCOUNT_SUMMARY(accountId),

                providesTags: (_result, _error, accountId) => [

                    {
                        type: ATLAS_TAGS.ACCOUNT_SUMMARY,
                        id: accountId,
                    },

                ],

            }),


            // ==========================================
            // CREATE ACCOUNT AND IMPORT RESOURCES
            // ==========================================

            createAtlasAccount: builder.mutation<
                AtlasCreateAccountResponse,
                AtlasCreateAccountRequest
            >({

                query: (request) => ({

                    url: ENDPOINTS.CREATE,

                    method: "POST",

                    body: request,

                }),

                invalidatesTags: [...ATLAS_CACHE.ALL],

            }),


            // ==========================================
            // UPDATE ACCOUNT
            // ==========================================

            updateAtlasAccount: builder.mutation<
                AtlasAccountResponse,
                AtlasUpdateAccountArgs
            >({

                query: ({ accountId, request }) => ({

                    url: ENDPOINTS.DETAILS(accountId),

                    method: "PATCH",

                    body: request,

                }),

                invalidatesTags: [...ATLAS_CACHE.ACCOUNT],

            }),


            // ==========================================
            // UPDATE CREDENTIALS
            // ==========================================

            updateAtlasAccountCredentials: builder.mutation<
                AtlasAccountResponse,
                AtlasUpdateCredentialsArgs
            >({

                query: ({ accountId, request }) => ({

                    url: ENDPOINTS.CREDENTIALS(accountId),

                    method: "PUT",

                    body: request,

                }),

                invalidatesTags: [...ATLAS_CACHE.ACCOUNT],

            }),


            // ==========================================
            // VALIDATE ACCOUNT
            // ==========================================

            validateAtlasAccount: builder.mutation<
                AtlasAccountValidationResponse,
                AtlasUUID
            >({

                query: (accountId) => ({

                    url: ENDPOINTS.VALIDATE(accountId),

                    method: "POST",

                }),

                invalidatesTags: [...ATLAS_CACHE.ACCOUNT],

            }),


            // ==========================================
            // SYNC ACCOUNT
            // ==========================================

            syncAtlasAccount: builder.mutation<
                AtlasAccountSyncResult,
                AtlasUUID
            >({
            // ATLAS_SYNC_TRACKER:syncAtlasAccount
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasSynchronization(
                    "ACCOUNT",
                    "Synchronize Account",
                    requestId,
                    queryFulfilled,
                );

            },


                query: (accountId) => ({

                    url: ENDPOINTS.SYNC(accountId),

                    method: "POST",

                }),

                invalidatesTags: [...ATLAS_CACHE.ALL],

            }),


            // ==========================================
            // SYNC ALL ACCOUNTS
            // ==========================================

            syncAllAtlasAccounts: builder.mutation<
                AtlasAccountSyncResult[],
                void
            >({
            // ATLAS_SYNC_TRACKER:syncAllAtlasAccounts
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasSynchronization(
                    "ACCOUNT",
                    "Synchronize All Accounts",
                    requestId,
                    queryFulfilled,
                );

            },


                query: () => ({

                    url: ENDPOINTS.SYNC_ALL,

                    method: "POST",

                }),

                invalidatesTags: [...ATLAS_CACHE.ALL],

            }),


            // ==========================================
            // DELETE LOCAL ACCOUNT
            // ==========================================

            deleteAtlasAccount: builder.mutation<
                AtlasDeleteResponse,
                AtlasUUID
            >({
            // ATLAS_DELETE_TRACKER:deleteAtlasAccount
            async onQueryStarted(
                _argument,
                { requestId, queryFulfilled },
            ) {

                await trackAtlasDeletion(
                    "ACCOUNT",
                    requestId,
                    queryFulfilled,
                );

            },


                query: (accountId) => ({

                    url: ENDPOINTS.DETAILS(accountId),

                    method: "DELETE",

                }),

                invalidatesTags: [...ATLAS_CACHE.ALL],

            }),

        }),

        overrideExisting: false,

    });


// ==================================================
// GENERATED HOOKS
// ==================================================

export const {

    useGetAtlasAccountsQuery,

    useLazyGetAtlasAccountsQuery,

    useGetAtlasAccountQuery,

    useGetAtlasAccountsSummaryQuery,

    useGetAtlasAccountSummaryQuery,

    useCreateAtlasAccountMutation,

    useUpdateAtlasAccountMutation,

    useUpdateAtlasAccountCredentialsMutation,

    useValidateAtlasAccountMutation,

    useSyncAtlasAccountMutation,

    useSyncAllAtlasAccountsMutation,

    useDeleteAtlasAccountMutation,

} = atlasAccountApi;
