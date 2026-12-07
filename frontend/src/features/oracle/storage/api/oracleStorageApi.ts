import { baseApi } from "@/store/api/baseApi";

import type {
    OracleStorage,
    OracleStorageType,
    StorageIdentifier,
    StorageScope,
    StorageCreateRequest,
    StorageUpdateRequest,
    StorageRestoreRequest,
    StorageBackupRequest,
    StorageAttachRequest,
    StorageAttachment,
    StorageSyncResponse,
} from "../types/storage.types";

const BASE_URL = "/oracle/storage";

const tenancyPath = (tenancyId: string) =>
    `${BASE_URL}/tenancy/${encodeURIComponent(tenancyId)}`;

const resourcePath = ({
    tenancyId,
    resourceId,
}: StorageIdentifier) =>
    `${tenancyPath(tenancyId)}/${encodeURIComponent(resourceId)}`;

type CreateArgs<T> = StorageIdentifier & {
    body: T;
    retryToken: string;
};

export const oracleStorageApi = baseApi

    .enhanceEndpoints({
        addTagTypes: ["OracleStorage"],
    })

    .injectEndpoints({

        endpoints: builder => ({

            getOracleStorage: builder.query<
                OracleStorage[],
                OracleStorageType | void
            >({
                query: type => ({
                    url: BASE_URL,
                    params: type ? { type } : {},
                }),
                providesTags: ["OracleStorage"],
            }),

            getOracleStorageByTenancy: builder.query<
                OracleStorage[],
                {
                    tenancyId: string;
                    type?: OracleStorageType;
                }
            >({
                query: ({ tenancyId, type }) => ({
                    url: tenancyPath(tenancyId),
                    params: type ? { type } : {},
                }),
                providesTags: ["OracleStorage"],
            }),

            getOracleStorageResource: builder.query<
                OracleStorage,
                StorageIdentifier
            >({
                query: resourcePath,
                providesTags: ["OracleStorage"],
            }),

            syncAllOracleStorage: builder.mutation<
                StorageSyncResponse,
                void
            >({
                query: () => ({
                    url: `${BASE_URL}/sync-all`,
                    method: "POST",
                    timeout: 600_000,
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            syncOracleStorageTenancy: builder.mutation<
                StorageSyncResponse,
                string
            >({
                query: tenancyId => ({
                    url: `${tenancyPath(tenancyId)}/sync-all`,
                    method: "POST",
                    timeout: 600_000,
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            syncOracleStorageScope: builder.mutation<
                StorageSyncResponse,
                StorageScope
            >({
                query: ({ tenancyId, ...params }) => ({
                    url: `${tenancyPath(tenancyId)}/sync`,
                    method: "POST",
                    params,
                    timeout: 300_000,
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            syncOracleStorageResource: builder.mutation<
                OracleStorage,
                StorageIdentifier
            >({
                query: args => ({
                    url: `${resourcePath(args)}/sync`,
                    method: "POST",
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            createOracleVolume: builder.mutation<
                OracleStorage,
                {
                    tenancyId: string;
                    body: StorageCreateRequest;
                    retryToken: string;
                }
            >({
                query: ({ tenancyId, body, retryToken }) => ({
                    url: `${tenancyPath(tenancyId)}/volumes`,
                    method: "POST",
                    headers: {
                        "Idempotency-Key": retryToken,
                    },
                    body,
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            updateOracleVolume: builder.mutation<
                OracleStorage,
                StorageIdentifier & {
                    body: StorageUpdateRequest;
                }
            >({
                query: ({ body, ...args }) => ({
                    url: resourcePath(args),
                    method: "PUT",
                    body,
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            cloneOracleVolume: builder.mutation<
                OracleStorage,
                CreateArgs<StorageRestoreRequest>
            >({
                query: ({ body, retryToken, ...args }) => ({
                    url: `${resourcePath(args)}/clone`,
                    method: "POST",
                    headers: {
                        "Idempotency-Key": retryToken,
                    },
                    body,
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            getOracleVolumeBackups: builder.query<
                OracleStorage[],
                StorageIdentifier
            >({
                query: args =>
                    `${resourcePath(args)}/backups`,

                providesTags: ["OracleStorage"],
            }),

            createOracleVolumeBackup: builder.mutation<
                OracleStorage,
                CreateArgs<StorageBackupRequest>
            >({
                query: ({ body, retryToken, ...args }) => ({
                    url: `${resourcePath(args)}/backups`,
                    method: "POST",
                    headers: {
                        "Idempotency-Key": retryToken,
                    },
                    body,
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            restoreOracleVolumeBackup: builder.mutation<
                OracleStorage,
                CreateArgs<StorageRestoreRequest>
            >({
                query: ({ body, retryToken, ...args }) => ({
                    url: `${resourcePath(args)}/restore`,
                    method: "POST",
                    headers: {
                        "Idempotency-Key": retryToken,
                    },
                    body,
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            getOracleVolumeAttachments: builder.query<
                StorageAttachment[],
                StorageIdentifier & {
                    instanceCompartmentId: string;
                }
            >({
                query: ({ instanceCompartmentId, ...args }) => ({
                    url: `${resourcePath(args)}/attachments`,
                    params: { instanceCompartmentId },
                }),
                providesTags: ["OracleStorage"],
            }),

            attachOracleVolume: builder.mutation<
                StorageAttachment,
                CreateArgs<StorageAttachRequest>
            >({
                query: ({ body, retryToken, ...args }) => ({
                    url: `${resourcePath(args)}/attachments`,
                    method: "POST",
                    headers: {
                        "Idempotency-Key": retryToken,
                    },
                    body,
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            detachOracleVolume: builder.mutation<
                void,
                StorageIdentifier & {
                    attachmentId: string;
                }
            >({
                query: ({ attachmentId, ...args }) => ({
                    url: `${resourcePath(args)}/attachments/${encodeURIComponent(attachmentId)}`,
                    method: "DELETE",
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            moveOracleStorage: builder.mutation<
                void,
                StorageIdentifier & {
                    targetCompartmentId: string;
                }
            >({
                query: ({ targetCompartmentId, ...args }) => ({
                    url: `${resourcePath(args)}/move`,
                    method: "POST",
                    params: { targetCompartmentId },
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            deleteOracleStorage: builder.mutation<
                void,
                StorageIdentifier
            >({
                query: args => ({
                    url: resourcePath(args),
                    method: "DELETE",
                }),
                invalidatesTags: ["OracleStorage"],
            }),

            getStorageAvailabilityDomains: builder.query<
                string[],
                {
                    tenancyId: string;
                    region: string;
                }
            >({
                query: ({ tenancyId, region }) => ({
                    url: `${tenancyPath(tenancyId)}/catalog/availability-domains`,
                    params: { region },
                }),
            }),

        }),

        overrideExisting: false,
    });

export const {

    useGetOracleStorageQuery,

    useGetOracleStorageByTenancyQuery,

    useGetOracleStorageResourceQuery,

    useSyncAllOracleStorageMutation,

    useSyncOracleStorageTenancyMutation,

    useSyncOracleStorageScopeMutation,

    useSyncOracleStorageResourceMutation,

    useCreateOracleVolumeMutation,

    useUpdateOracleVolumeMutation,

    useCloneOracleVolumeMutation,

    useGetOracleVolumeBackupsQuery,

    useCreateOracleVolumeBackupMutation,

    useRestoreOracleVolumeBackupMutation,

    useGetOracleVolumeAttachmentsQuery,

    useAttachOracleVolumeMutation,

    useDetachOracleVolumeMutation,

    useMoveOracleStorageMutation,

    useDeleteOracleStorageMutation,

    useGetStorageAvailabilityDomainsQuery,

} = oracleStorageApi;