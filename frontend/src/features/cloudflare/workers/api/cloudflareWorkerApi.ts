import { baseApi } from "@/store/api/baseApi";

import type {
    CloudflareWorker,
    WorkerIdentifier,
    CreateWorkerArgs,
    UpdateWorkerArgs,
    SyncWorkersArgs,
    UploadWorkerSourceArgs,
    WorkerSourceResponse,
    WorkerSecret,
    PutWorkerSecretArgs,
    DeleteWorkerSecretArgs,
    UpdateWorkerSettingsArgs,
    WorkerVersionsArgs,
    WorkerVersionArgs,
    JsonObject,
} from "../types/worker.types";

const BASE_URL = "/cloudflare/workers";

const encode = encodeURIComponent;

const accountPath = (accountId: string) =>
    `${BASE_URL}/account/${encode(accountId)}`;

const workerPath = ({
    accountId,
    workerId,
}: WorkerIdentifier) =>
    `${accountPath(accountId)}/${encode(workerId)}`;

const workerTag = ({
    accountId,
    workerId,
}: WorkerIdentifier) => ({
    type: "CloudflareWorker" as const,
    id: `WORKER:${accountId}:${workerId}`,
});

const accountTag = (accountId: string) => ({
    type: "CloudflareWorker" as const,
    id: `ACCOUNT:${accountId}`,
});

const listTag = {
    type: "CloudflareWorker" as const,
    id: "LIST",
};

const resourceTag = (
    args: WorkerIdentifier,
    resource: string
) => ({
    type: "CloudflareWorker" as const,
    id: `${args.accountId}:${args.workerId}:${resource}`,
});

export const cloudflareWorkerApi = baseApi
    .enhanceEndpoints({
        addTagTypes: ["CloudflareWorker"],
    })
    .injectEndpoints({
        endpoints: (builder) => ({

            // GET ALL WORKERS

            getCloudflareWorkers: builder.query<
                CloudflareWorker[],
                void
            >({
                query: () => BASE_URL,

                providesTags: (result) => [
                    listTag,
                    ...(result ?? []).map(workerTag),
                ],
            }),

            // GET WORKERS BY ACCOUNT

            getCloudflareWorkersByAccount: builder.query<
                CloudflareWorker[],
                string
            >({
                query: accountPath,

                providesTags: (result, _, accountId) => [
                    accountTag(accountId),
                    ...(result ?? []).map(workerTag),
                ],
            }),

            // GET WORKER BY LOCAL DATABASE ID

            getCloudflareWorkerById: builder.query<
                CloudflareWorker,
                number
            >({
                query: (id) => `${BASE_URL}/id/${id}`,

                providesTags: (result) =>
                    result ? [workerTag(result)] : [],
            }),

            // GET SINGLE WORKER

            getCloudflareWorker: builder.query<
                CloudflareWorker,
                WorkerIdentifier
            >({
                query: workerPath,

                providesTags: (_, __, args) => [
                    workerTag(args),
                ],
            }),

            // GET RAW WORKER METADATA

            getCloudflareWorkerDetails: builder.query<
                JsonObject,
                WorkerIdentifier
            >({
                query: (args) =>
                    `${workerPath(args)}/details`,

                providesTags: (_, __, args) => [
                    workerTag(args),
                ],
            }),

            // CREATE WORKER

            createCloudflareWorker: builder.mutation<
                CloudflareWorker,
                CreateWorkerArgs
            >({
                query: ({ accountId, body }) => ({
                    url: accountPath(accountId),
                    method: "POST",
                    body,
                }),

                invalidatesTags: (_, error, { accountId }) =>
                    error
                        ? []
                        : [listTag, accountTag(accountId)],
            }),

            // UPDATE WORKER

            updateCloudflareWorker: builder.mutation<
                CloudflareWorker,
                UpdateWorkerArgs
            >({
                query: ({ body, ...args }) => ({
                    url: workerPath(args),
                    method: "PATCH",
                    body,
                }),

                invalidatesTags: (_, error, args) =>
                    error
                        ? []
                        : [
                            listTag,
                            accountTag(args.accountId),
                            workerTag(args),
                            resourceTag(args, "settings"),
                            resourceTag(args, "subdomain"),
                        ],
            }),

            // DELETE WORKER

            deleteCloudflareWorker: builder.mutation<
                void,
                WorkerIdentifier
            >({
                query: (args) => ({
                    url: workerPath(args),
                    method: "DELETE",
                }),

                invalidatesTags: (_, error, args) =>
                    error
                        ? []
                        : [
                            listTag,
                            accountTag(args.accountId),
                            workerTag(args),
                        ],
            }),

            // SYNC ALL WORKERS FOR AN ACCOUNT

            syncCloudflareWorkers: builder.mutation<
                CloudflareWorker[],
                SyncWorkersArgs
            >({
                query: ({
                    accountId,
                    removeMissing = false,
                }) => ({
                    url: `${accountPath(accountId)}/sync`,
                    method: "POST",
                    params: { removeMissing },
                }),

                invalidatesTags: (result, error, args) =>
                    error
                        ? []
                        : [
                            listTag,
                            accountTag(args.accountId),
                            ...(result ?? []).map(workerTag),
                        ],
            }),

            // SYNC INDIVIDUAL WORKER

            syncCloudflareWorker: builder.mutation<
                CloudflareWorker,
                WorkerIdentifier
            >({
                query: (args) => ({
                    url: `${workerPath(args)}/sync`,
                    method: "POST",
                }),

                invalidatesTags: (_, error, args) =>
                    error
                        ? []
                        : [
                            listTag,
                            accountTag(args.accountId),
                            workerTag(args),
                        ],
            }),

            // DOWNLOAD SOURCE CODE

            getCloudflareWorkerSource: builder.query<
                WorkerSourceResponse,
                WorkerIdentifier
            >({
                query: (args) => ({
                    url: `${workerPath(args)}/source`,

                    responseHandler: async (response) => {
                        if (!response.ok) {
                            const text = await response.text();

                            try {
                                return JSON.parse(text);
                            } catch {
                                return text;
                            }
                        }

                        return {
                            sourceCode: await response.text(),

                            contentType:
                                response.headers.get("content-type")
                                ?? "application/octet-stream",
                        };
                    },
                }),

                keepUnusedDataFor: 0,

                providesTags: (_, __, args) => [
                    resourceTag(args, "source"),
                ],
            }),

            // UPLOAD SOURCE CODE

            uploadCloudflareWorkerSource: builder.mutation<
                CloudflareWorker,
                UploadWorkerSourceArgs
            >({
                query: ({ body, ...args }) => ({
                    url: `${workerPath(args)}/source`,
                    method: "PUT",
                    body,
                }),

                invalidatesTags: (_, error, args) =>
                    error
                        ? []
                        : [
                            listTag,
                            accountTag(args.accountId),
                            workerTag(args),
                            resourceTag(args, "source"),
                            resourceTag(args, "settings"),
                            resourceTag(args, "versions"),
                            resourceTag(args, "deployments"),
                        ],
            }),

            // GET SCRIPT SETTINGS

            getCloudflareWorkerScriptSettings: builder.query<
                JsonObject,
                WorkerIdentifier
            >({
                query: (args) =>
                    `${workerPath(args)}/script-settings`,

                providesTags: (_, __, args) => [
                    resourceTag(args, "settings"),
                ],
            }),

            // GET WORKER SETTINGS

            getCloudflareWorkerSettings: builder.query<
                JsonObject,
                WorkerIdentifier
            >({
                query: (args) =>
                    `${workerPath(args)}/settings`,

                providesTags: (_, __, args) => [
                    resourceTag(args, "settings"),
                ],
            }),

            // UPDATE SETTINGS

            updateCloudflareWorkerSettings: builder.mutation<
                unknown,
                UpdateWorkerSettingsArgs
            >({
                query: ({ body, ...args }) => ({
                    url: `${workerPath(args)}/settings`,
                    method: "PATCH",
                    body,
                }),

                invalidatesTags: (_, error, args) =>
                    error
                        ? []
                        : [
                            workerTag(args),
                            resourceTag(args, "settings"),
                        ],
            }),

            // GET SECRETS

            getCloudflareWorkerSecrets: builder.query<
                WorkerSecret[],
                WorkerIdentifier
            >({
                query: (args) =>
                    `${workerPath(args)}/secrets`,

                providesTags: (_, __, args) => [
                    resourceTag(args, "secrets"),
                ],
            }),

            // CREATE OR REPLACE SECRET

            putCloudflareWorkerSecret: builder.mutation<
                void,
                PutWorkerSecretArgs
            >({
                query: ({ body, ...args }) => ({
                    url: `${workerPath(args)}/secrets`,
                    method: "PUT",
                    body,
                }),

                invalidatesTags: (_, error, args) =>
                    error
                        ? []
                        : [
                            resourceTag(args, "secrets"),
                            resourceTag(args, "settings"),
                            resourceTag(args, "versions"),
                            resourceTag(args, "deployments"),
                        ],
            }),

            // DELETE SECRET

            deleteCloudflareWorkerSecret: builder.mutation<
                void,
                DeleteWorkerSecretArgs
            >({
                query: ({ secretName, ...args }) => ({
                    url: `${workerPath(args)}/secrets/${encode(secretName)}`,
                    method: "DELETE",
                }),

                invalidatesTags: (_, error, args) =>
                    error
                        ? []
                        : [
                            resourceTag(args, "secrets"),
                            resourceTag(args, "settings"),
                            resourceTag(args, "versions"),
                            resourceTag(args, "deployments"),
                        ],
            }),

            // GET VERSIONS

            getCloudflareWorkerVersions: builder.query<
                unknown,
                WorkerVersionsArgs
            >({
                query: ({
                    page = 1,
                    perPage = 20,
                    ...args
                }) => ({
                    url: `${workerPath(args)}/versions`,
                    params: { page, perPage },
                }),

                providesTags: (_, __, args) => [
                    resourceTag(args, "versions"),
                ],
            }),

            // GET VERSION DETAILS

            getCloudflareWorkerVersion: builder.query<
                JsonObject,
                WorkerVersionArgs
            >({
                query: ({ versionId, ...args }) =>
                    `${workerPath(args)}/versions/${encode(versionId)}`,

                providesTags: (_, __, args) => [
                    resourceTag(args, "versions"),
                ],
            }),

            // GET DEPLOYMENTS

            getCloudflareWorkerDeployments: builder.query<
                unknown,
                WorkerIdentifier
            >({
                query: (args) =>
                    `${workerPath(args)}/deployments`,

                providesTags: (_, __, args) => [
                    resourceTag(args, "deployments"),
                ],
            }),

            // GET CRON SCHEDULES

            getCloudflareWorkerSchedules: builder.query<
                unknown,
                WorkerIdentifier
            >({
                query: (args) =>
                    `${workerPath(args)}/schedules`,

                providesTags: (_, __, args) => [
                    resourceTag(args, "schedules"),
                ],
            }),

            // GET WORKER SUBDOMAIN

            getCloudflareWorkerSubdomain: builder.query<
                JsonObject,
                WorkerIdentifier
            >({
                query: (args) =>
                    `${workerPath(args)}/subdomain`,

                providesTags: (_, __, args) => [
                    resourceTag(args, "subdomain"),
                ],
            }),

            // GET ACCOUNT SUBDOMAIN

            getCloudflareAccountSubdomain: builder.query<
                JsonObject,
                string
            >({
                query: (accountId) =>
                    `${accountPath(accountId)}/account-subdomain`,

                providesTags: (_, __, accountId) => [
                    accountTag(accountId),
                ],
            }),

            // GET ACCOUNT WORKER DOMAINS

            getCloudflareWorkerDomains: builder.query<
                unknown,
                string
            >({
                query: (accountId) =>
                    `${accountPath(accountId)}/domains`,

                providesTags: (_, __, accountId) => [
                    accountTag(accountId),
                ],
            }),
        }),

        overrideExisting: false,
    });

export const {
    useGetCloudflareWorkersQuery,
    useGetCloudflareWorkersByAccountQuery,
    useGetCloudflareWorkerByIdQuery,
    useGetCloudflareWorkerQuery,
    useGetCloudflareWorkerDetailsQuery,

    useCreateCloudflareWorkerMutation,
    useUpdateCloudflareWorkerMutation,
    useDeleteCloudflareWorkerMutation,

    useSyncCloudflareWorkersMutation,
    useSyncCloudflareWorkerMutation,

    useGetCloudflareWorkerSourceQuery,
    useUploadCloudflareWorkerSourceMutation,

    useGetCloudflareWorkerScriptSettingsQuery,
    useGetCloudflareWorkerSettingsQuery,
    useUpdateCloudflareWorkerSettingsMutation,

    useGetCloudflareWorkerSecretsQuery,
    usePutCloudflareWorkerSecretMutation,
    useDeleteCloudflareWorkerSecretMutation,

    useGetCloudflareWorkerVersionsQuery,
    useGetCloudflareWorkerVersionQuery,
    useGetCloudflareWorkerDeploymentsQuery,

    useGetCloudflareWorkerSchedulesQuery,
    useGetCloudflareWorkerSubdomainQuery,
    useGetCloudflareAccountSubdomainQuery,
    useGetCloudflareWorkerDomainsQuery,
} = cloudflareWorkerApi;