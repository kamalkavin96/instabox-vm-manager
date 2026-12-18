import { baseApi } from '@/store/api/baseApi';

import { fileManagerPath } from '../constants/fileManager.constants';
import { getParentPath } from '../utils/fileManager.utils';

import type {
  MachineRequest,
  DirectoryRequest,
  DirectoryResponse,
  FileConnectionResponse,
  FileHomeResponse,
  FilePathRequest,
  FileEntry,
  CreateFileRequest,
  CreateFolderRequest,
  RenameFileRequest,
  DuplicateFileRequest,
  DeleteFilesRequest,
  CopyFilesRequest,
  MoveFilesRequest,
  FilePermissionRequest,
  FileOperationResponse,
  BulkFileOperationResponse,
  FileContentResponse,
  UpdateFileRequest,
  UploadFilesRequest,
  FileTransferResponse,
} from '../types/fileManager.types';

// ============================================================
// CACHE TAGS
// ============================================================

export const machineTag = (machineId: string) => ({
  type: 'FileManager' as const,
  id: `MACHINE:${machineId}`,
});

const connectionTag = (machineId: string) => ({
  type: 'FileManager' as const,
  id: `CONNECTION:${machineId}`,
});

export const directoryTag = (machineId: string, path?: string) => ({
  type: 'FileManager' as const,
  id: `DIRECTORY:${machineId}:${path || 'HOME'}`,
});

export const fileTag = (machineId: string, path: string) => ({
  type: 'FileManager' as const,
  id: `FILE:${machineId}:${path}`,
});

// ============================================================
// API
// ============================================================

export const fileManagerApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ====================================================
    // CONNECTION
    // ====================================================

    getFileConnection: builder.query<FileConnectionResponse, MachineRequest | string>({
      query: (request) => ({
        url: `${fileManagerPath(typeof request === 'string' ? request : request.machineId, typeof request === 'string' ? 'api' : request.transport)}/connection`,
        method: 'GET',
      }),

      providesTags: (_result, _error, request) => [connectionTag(typeof request === 'string' ? request : request.machineId)],

      keepUnusedDataFor: 15,
    }),

    // ====================================================
    // HOME
    // ====================================================

    getFileHome: builder.query<FileHomeResponse, MachineRequest | string>({
      query: (request) => ({
        url: `${fileManagerPath(typeof request === 'string' ? request : request.machineId, typeof request === 'string' ? 'api' : request.transport)}/home`,
        method: 'GET',
      }),

      providesTags: (_result, _error, request) => [connectionTag(typeof request === 'string' ? request : request.machineId)],
    }),

    // ====================================================
    // DIRECTORY LIST
    // ====================================================

    getDirectory: builder.query<DirectoryResponse, DirectoryRequest>({
      query: ({ machineId, transport, path }) => ({
        url: `${fileManagerPath(machineId, transport)}/list`,
        method: 'GET',
        params: path ? { path } : undefined,
      }),

      providesTags: (result, _error, request) => [
        machineTag(request.machineId),

        directoryTag(request.machineId, request.path),
        directoryTag(request.machineId, result?.path || request.path),
      ],

      keepUnusedDataFor: 300,
    }),

    // ====================================================
    // PROPERTIES
    // ====================================================

    getFileProperties: builder.query<FileEntry, FilePathRequest>({
      query: ({ machineId, transport, path }) => ({
        url: `${fileManagerPath(machineId, transport)}/properties`,
        method: 'GET',
        params: { path },
      }),

      providesTags: (result, _error, request) => [
        machineTag(request.machineId),
        fileTag(request.machineId, request.path),
        fileTag(request.machineId, result?.path || request.path),
      ],
    }),

    // ====================================================
    // CREATE FILE
    // ====================================================

    createFile: builder.mutation<FileOperationResponse, CreateFileRequest>({
      query: ({ machineId, transport, path, name }) => ({
        url: `${fileManagerPath(machineId, transport)}/file`,
        method: 'POST',
        body: {
          path,
          name,
        },
      }),
      invalidatesTags: (result, error, request) => error
        ? [machineTag(request.machineId)]
        : [
            directoryTag(request.machineId, request.path),
            directoryTag(request.machineId, result?.path ? getParentPath(result.path) : request.path),
          ],
    }),

    createFolder: builder.mutation<FileOperationResponse, CreateFolderRequest>({
      query: ({ machineId, transport, path, name }) => ({
        url: `${fileManagerPath(machineId, transport)}/directory`,
        method: 'POST',
        body: {
          path,
          name,
        },
      }),
      invalidatesTags: (result, error, request) => error
        ? [machineTag(request.machineId)]
        : [
            directoryTag(request.machineId, request.path),
            directoryTag(request.machineId, result?.path ? getParentPath(result.path) : request.path),
          ],
    }),

    // ====================================================
    // RENAME
    // ====================================================

    renameFile: builder.mutation<FileOperationResponse, RenameFileRequest>({
      query: ({ machineId, transport, ...body }) => ({
        url: `${fileManagerPath(machineId, transport)}/rename`,
        method: 'PATCH',
        body,
      }),

      // Rename can invalidate an entire subtree, including on an uncertain HTTP error.
      invalidatesTags: (_result, _error, request) => [machineTag(request.machineId)],
    }),

    // ====================================================
    // DELETE
    // ====================================================

    deleteFiles: builder.mutation<
      BulkFileOperationResponse,
      DeleteFilesRequest
    >({
      query: ({ machineId, transport, ...body }) => ({
        url: `${fileManagerPath(machineId, transport)}/delete`,
        method: 'POST',
        body,
      }),

      invalidatesTags: (_result, _error, request) => [
        machineTag(request.machineId),
      ],
    }),

    // ====================================================
    // COPY
    // ====================================================

    copyFiles: builder.mutation<BulkFileOperationResponse, CopyFilesRequest>({
      query: ({ machineId, transport, ...body }) => ({
        url: `${fileManagerPath(machineId, transport)}/copy`,
        method: 'POST',
        body,
      }),

      invalidatesTags: (result, error, request) => error
        ? [machineTag(request.machineId)]
        : [
            directoryTag(request.machineId, request.destination),
            ...(result?.results ?? []).flatMap(item => item.destination
              ? [directoryTag(request.machineId, getParentPath(item.destination))]
              : []),
          ],
    }),

    // ====================================================
    // MOVE
    // ====================================================

    moveFiles: builder.mutation<BulkFileOperationResponse, MoveFilesRequest>({
      query: ({ machineId, transport, ...body }) => ({
        url: `${fileManagerPath(machineId, transport)}/move`,
        method: 'POST',
        body,
      }),

      invalidatesTags: (_result, _error, request) => [
        machineTag(request.machineId),
      ],
    }),

    // ====================================================
    // DUPLICATE
    // ====================================================

    duplicateFile: builder.mutation<
      FileOperationResponse,
      DuplicateFileRequest
    >({
      query: ({ machineId, transport, ...body }) => ({
        url: `${fileManagerPath(machineId, transport)}/duplicate`,
        method: 'POST',
        body,
      }),

      invalidatesTags: (result, error, request) => error
        ? [machineTag(request.machineId)]
        : [
            directoryTag(request.machineId, getParentPath(request.path)),
            directoryTag(request.machineId, result?.path ? getParentPath(result.path) : getParentPath(request.path)),
          ],
    }),

    // ====================================================
    // PERMISSIONS
    // ====================================================

    changeFilePermissions: builder.mutation<
      BulkFileOperationResponse,
      FilePermissionRequest
    >({
      query: ({ machineId, transport, ...body }) => ({
        url: `${fileManagerPath(machineId, transport)}/permissions`,
        method: 'PATCH',
        body,
      }),

      invalidatesTags: (_result, _error, request) => [
        machineTag(request.machineId),
      ],
    }),

    // ====================================================
    // READ CONTENT
    // ====================================================

    getFileContent: builder.query<FileContentResponse, FilePathRequest>({
      query: ({ machineId, transport, path }) => ({
        url: `${fileManagerPath(machineId, transport)}/content`,
        method: 'GET',
        params: { path },
      }),

      providesTags: (result, _error, request) => [
        machineTag(request.machineId),
        fileTag(request.machineId, request.path),
        fileTag(request.machineId, result?.path || request.path),
      ],

      keepUnusedDataFor: 0,
    }),

    // ====================================================
    // SAVE CONTENT
    // ====================================================

    updateFileContent: builder.mutation<FileContentResponse, UpdateFileRequest>(
      {
        query: ({ machineId, transport, ...body }) => ({
          url: `${fileManagerPath(machineId, transport)}/content`,
          method: 'PUT',
          body,
        }),

        invalidatesTags: (result, error, request) => error
          ? [machineTag(request.machineId)]
          : [
              fileTag(request.machineId, request.path),
              fileTag(request.machineId, result?.path || request.path),
              directoryTag(request.machineId, getParentPath(request.path)),
              directoryTag(request.machineId, getParentPath(result?.path || request.path)),
            ],
      }
    ),

    // ====================================================
    // UPLOAD
    // ====================================================

    uploadFiles: builder.mutation<FileTransferResponse, UploadFilesRequest>({
      query: ({ machineId, transport, path, files }) => {
        const body = new FormData();

        body.append('path', path);

        files.forEach((file) => {
          body.append('files', file, file.name);
        });

        return {
          url: `${fileManagerPath(machineId, transport)}/upload`,
          method: 'POST',
          body,
        };
      },

      invalidatesTags: (result, error, request) => error
        ? [machineTag(request.machineId)]
        : [
            directoryTag(request.machineId, request.path),
            ...(result?.files ?? []).flatMap(item => item.path
              ? [directoryTag(request.machineId, getParentPath(item.path))]
              : []),
          ],
    }),

    // ====================================================
    // DOWNLOAD
    // ====================================================

    downloadFile: builder.mutation<Blob, FilePathRequest>({
      query: ({ machineId, transport, path }) => ({
        url: `${fileManagerPath(machineId, transport)}/download`,
        method: 'GET',
        params: { path },

        responseHandler: async (response) => {
          if (!response.ok) {
            return response.text();
          }

          return response.blob();
        },
      }),
    }),

    // ====================================================
    // IMAGE PREVIEW
    // ====================================================

    previewFile: builder.mutation<Blob, FilePathRequest>({
      query: ({ machineId, transport, path }) => ({
        url: `${fileManagerPath(machineId, transport)}/preview`,
        method: 'GET',
        params: { path },

        responseHandler: async (response) => {
          if (!response.ok) {
            return response.text();
          }

          return response.blob();
        },
      }),
    }),
  }),

  overrideExisting: false,
});

// ============================================================
// GENERATED HOOKS
// ============================================================

export const {
  useGetFileConnectionQuery,
  useLazyGetFileConnectionQuery,

  useGetFileHomeQuery,
  useLazyGetFileHomeQuery,

  useGetDirectoryQuery,
  useLazyGetDirectoryQuery,

  useGetFilePropertiesQuery,
  useLazyGetFilePropertiesQuery,

  useCreateFileMutation,
  useCreateFolderMutation,
  useRenameFileMutation,
  useDeleteFilesMutation,
  useCopyFilesMutation,
  useMoveFilesMutation,
  useDuplicateFileMutation,
  useChangeFilePermissionsMutation,

  useGetFileContentQuery,
  useLazyGetFileContentQuery,
  useUpdateFileContentMutation,

  useUploadFilesMutation,
  useDownloadFileMutation,
  usePreviewFileMutation,
} = fileManagerApi;
