import { configureAuthenticatedAxios } from '@/features/auth/api/authTransport';
import axios, { type AxiosProgressEvent } from 'axios';

import {
  FILE_TRANSFER_CONFIG,
  fileManagerPath,
} from '../constants/fileManager.constants';

import type { FileTransferResponse, FileTransport } from '../types/fileManager.types';
import { API_BASE_URL } from '@/config/apiConfig';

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
  transport?: FileTransport;

  path: string;

  file: File;

  signal: AbortSignal;

  onProgress?: (progress: TransferProgress) => void;
}

interface DownloadOptions {
  machineId: string;
  transport?: FileTransport;

  path: string;

  signal: AbortSignal;

  onProgress?: (progress: TransferProgress) => void;
}

// ============================================================
// HTTP CLIENT
// ============================================================

export const fileTransferHttpClient = configureAuthenticatedAxios(axios.create({
  baseURL: API_BASE_URL,

  timeout: FILE_TRANSFER_CONFIG.REQUEST_TIMEOUT_MS,

  withCredentials: true,
}));

// ============================================================
// PROGRESS CONVERSION
// ============================================================

function convertProgress(event: AxiosProgressEvent): TransferProgress {
  return {
    loaded: event.loaded,

    total: event.total,

    percentage:
      event.total && event.total > 0
        ? Math.min(100, Math.round((event.loaded / event.total) * 100))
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
    transport,

    path,

    file,

    signal,

    onProgress,
  }: UploadOptions): Promise<FileTransferResponse> {
    const formData = new FormData();

    formData.append('path', path);

    formData.append('files', file, file.name);

    const response = await fileTransferHttpClient.post<FileTransferResponse>(
      `${fileManagerPath(machineId, transport)}/upload`,

      formData,

      {
        signal,

        onUploadProgress: (event: AxiosProgressEvent): void => {
          onProgress?.(convertProgress(event));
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
    transport,

    path,

    signal,

    onProgress,
  }: DownloadOptions): Promise<Blob> {
    const response = await fileTransferHttpClient.get<Blob>(
      `${fileManagerPath(machineId, transport)}/download`,

      {
        params: {
          path,
        },

        responseType: 'blob',

        signal,

        onDownloadProgress: (event: AxiosProgressEvent): void => {
          onProgress?.(convertProgress(event));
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

    signal?: AbortSignal,
    transport: FileTransport = 'api'
  ): Promise<Blob> {
    const response = await fileTransferHttpClient.get<Blob>(
      `${fileManagerPath(machineId, transport)}/preview`,

      {
        params: {
          path,
        },

        responseType: 'blob',

        signal,
      }
    );

    return response.data;
  },
};
