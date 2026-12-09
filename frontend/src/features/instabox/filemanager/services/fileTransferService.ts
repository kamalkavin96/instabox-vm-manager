import axios, {
    type AxiosProgressEvent,
} from "axios";

import {
    FILE_TRANSFER_CONFIG,
    fileManagerPath,
} from "../constants/fileManager.constants";

import type {
    FileTransferResponse,
} from "../types/fileManager.types";

// ============================================================
// INTERFACES
// ============================================================

export interface TransferProgress {

    loaded: number;

    total?: number;

    percentage?: number;

    speed?: number;

    remainingSeconds?: number;
}

interface UploadOptions {

    machineId: string;

    path: string;

    file: File;

    signal: AbortSignal;

    onProgress?: (
        progress: TransferProgress
    ) => void;
}

interface DownloadOptions {

    machineId: string;

    path: string;

    signal: AbortSignal;

    onProgress?: (
        progress: TransferProgress
    ) => void;
}

// ============================================================
// HTTP CLIENT
// ============================================================

export const fileTransferHttpClient = axios.create({

    baseURL: "/api/v1",

    timeout:
        FILE_TRANSFER_CONFIG.REQUEST_TIMEOUT_MS,

    withCredentials: true,
});

// ============================================================
// PROGRESS CONVERSION
// ============================================================

function convertProgress(
    event: AxiosProgressEvent
): TransferProgress {

    return {

        loaded: event.loaded,

        total: event.total,

        percentage:
            event.total && event.total > 0
                ? Math.min(
                    100,
                    Math.round(
                        (event.loaded / event.total) * 100
                    )
                )
                : undefined,

        speed: event.rate,

        remainingSeconds: event.estimated,
    };
}

// ============================================================
// FILE TRANSFER SERVICE
// ============================================================

export const fileTransferService = {

    // ========================================================
    // UPLOAD FILE
    // ========================================================

    async upload({

        machineId,

        path,

        file,

        signal,

        onProgress,

    }: UploadOptions): Promise<FileTransferResponse> {

        const formData = new FormData();

        formData.append("path", path);

        formData.append(
            "files",
            file,
            file.name
        );

        const response =
            await fileTransferHttpClient.post<FileTransferResponse>(

                `${fileManagerPath(machineId)}/upload`,

                formData,

                {

                    signal,

                    onUploadProgress: (
                        event: AxiosProgressEvent
                    ): void => {

                        onProgress?.(
                            convertProgress(event)
                        );
                    },
                }
            );

        return response.data;
    },

    // ========================================================
    // DOWNLOAD FILE
    // ========================================================

    async download({

        machineId,

        path,

        signal,

        onProgress,

    }: DownloadOptions): Promise<Blob> {

        const response =
            await fileTransferHttpClient.get<Blob>(

                `${fileManagerPath(machineId)}/download`,

                {

                    params: {
                        path,
                    },

                    responseType: "blob",

                    signal,

                    onDownloadProgress: (
                        event: AxiosProgressEvent
                    ): void => {

                        onProgress?.(
                            convertProgress(event)
                        );
                    },
                }
            );

        return response.data;
    },

    // ========================================================
    // PREVIEW FILE
    // ========================================================

    async preview(

        machineId: string,

        path: string,

        signal?: AbortSignal

    ): Promise<Blob> {

        const response =
            await fileTransferHttpClient.get<Blob>(

                `${fileManagerPath(machineId)}/preview`,

                {

                    params: {
                        path,
                    },

                    responseType: "blob",

                    signal,
                }
            );

        return response.data;
    },
};