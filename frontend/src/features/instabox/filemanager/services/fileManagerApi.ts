import { baseApi } from "@/store/api/baseApi";

import { fileManagerPath } from "../constants/fileManager.constants";

import type {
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
} from "../types/fileManager.types";

// ============================================================
// CACHE TAGS
// ============================================================

const machineTag = (machineId: string) => ({
    type: "FileManager" as const,
    id: `MACHINE:${machineId}`,
});

const connectionTag = (machineId: string) => ({
    type: "FileManager" as const,
    id: `CONNECTION:${machineId}`,
});

const directoryTag = (
    machineId: string,
    path?: string
) => ({
    type: "FileManager" as const,
    id: `DIRECTORY:${machineId}:${path || "HOME"}`,
});

const fileTag = (
    machineId: string,
    path: string
) => ({
    type: "FileManager" as const,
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

        getFileConnection: builder.query<
            FileConnectionResponse,
            string
        >({

            query: (machineId) => ({
                url: `${fileManagerPath(machineId)}/connection`,
                method: "GET",
            }),

            providesTags: (_result, _error, machineId) => [
                connectionTag(machineId),
            ],

            keepUnusedDataFor: 15,
        }),

        // ====================================================
        // HOME
        // ====================================================

        getFileHome: builder.query<
            FileHomeResponse,
            string
        >({

            query: (machineId) => ({
                url: `${fileManagerPath(machineId)}/home`,
                method: "GET",
            }),

            providesTags: (_result, _error, machineId) => [
                connectionTag(machineId),
            ],
        }),

        // ====================================================
        // DIRECTORY LIST
        // ====================================================

        getDirectory: builder.query<
            DirectoryResponse,
            DirectoryRequest
        >({

            query: ({ machineId, path }) => ({
                url: `${fileManagerPath(machineId)}/list`,
                method: "GET",
                params: path ? { path } : undefined,
            }),

            providesTags: (result, _error, request) => [

                machineTag(request.machineId),

                directoryTag(
                    request.machineId,
                    result?.path || request.path
                ),
            ],

            keepUnusedDataFor: 30,
        }),

        // ====================================================
        // PROPERTIES
        // ====================================================

        getFileProperties: builder.query<
            FileEntry,
            FilePathRequest
        >({

            query: ({ machineId, path }) => ({
                url: `${fileManagerPath(machineId)}/properties`,
                method: "GET",
                params: { path },
            }),

            providesTags: (_result, _error, request) => [

                machineTag(request.machineId),

                fileTag(
                    request.machineId,
                    request.path
                ),
            ],
        }),

        // ====================================================
        // CREATE FILE
        // ====================================================

        createFile: builder.mutation<
            FileOperationResponse,
            CreateFileRequest
        >({
            query: ({ machineId, path, name }) => ({
                url: `/instabox/machines/${machineId}/files/file`,
                method: "POST",
                body: {
                    path,
                    name,
                },
            }),
        }),

        createFolder: builder.mutation<
            FileOperationResponse,
            CreateFolderRequest
        >({
            query: ({ machineId, path, name }) => ({
                url: `/instabox/machines/${machineId}/files/directory`,
                method: "POST",
                body: {
                    path,
                    name,
                },
            }),
        }),

        // ====================================================
        // RENAME
        // ====================================================

        renameFile: builder.mutation<
            FileOperationResponse,
            RenameFileRequest
        >({

            query: ({ machineId, ...body }) => ({
                url: `${fileManagerPath(machineId)}/rename`,
                method: "PATCH",
                body,
            }),

            invalidatesTags: (_result, error, request) =>
                error ? [] : [
                    machineTag(request.machineId),
                ],
        }),

        // ====================================================
        // DELETE
        // ====================================================

        deleteFiles: builder.mutation<
            BulkFileOperationResponse,
            DeleteFilesRequest
        >({

            query: ({ machineId, ...body }) => ({
                url: `${fileManagerPath(machineId)}/delete`,
                method: "POST",
                body,
            }),

            invalidatesTags: (_result, _error, request) => [
                machineTag(request.machineId),
            ],
        }),

        // ====================================================
        // COPY
        // ====================================================

        copyFiles: builder.mutation<
            BulkFileOperationResponse,
            CopyFilesRequest
        >({

            query: ({ machineId, ...body }) => ({
                url: `${fileManagerPath(machineId)}/copy`,
                method: "POST",
                body,
            }),

            invalidatesTags: (_result, _error, request) => [
                machineTag(request.machineId),
            ],
        }),

        // ====================================================
        // MOVE
        // ====================================================

        moveFiles: builder.mutation<
            BulkFileOperationResponse,
            MoveFilesRequest
        >({

            query: ({ machineId, ...body }) => ({
                url: `${fileManagerPath(machineId)}/move`,
                method: "POST",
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

            query: ({ machineId, ...body }) => ({
                url: `${fileManagerPath(machineId)}/duplicate`,
                method: "POST",
                body,
            }),

            invalidatesTags: (_result, _error, request) => [
                machineTag(request.machineId),
            ],
        }),

        // ====================================================
        // PERMISSIONS
        // ====================================================

        changeFilePermissions: builder.mutation<
            BulkFileOperationResponse,
            FilePermissionRequest
        >({

            query: ({ machineId, ...body }) => ({
                url: `${fileManagerPath(machineId)}/permissions`,
                method: "PATCH",
                body,
            }),

            invalidatesTags: (_result, _error, request) => [
                machineTag(request.machineId),
            ],
        }),

        // ====================================================
        // READ CONTENT
        // ====================================================

        getFileContent: builder.query<
            FileContentResponse,
            FilePathRequest
        >({

            query: ({ machineId, path }) => ({
                url: `${fileManagerPath(machineId)}/content`,
                method: "GET",
                params: { path },
            }),

            providesTags: (_result, _error, request) => [

                machineTag(request.machineId),

                fileTag(
                    request.machineId,
                    request.path
                ),
            ],

            keepUnusedDataFor: 0,
        }),

        // ====================================================
        // SAVE CONTENT
        // ====================================================

        updateFileContent: builder.mutation<
            FileContentResponse,
            UpdateFileRequest
        >({

            query: ({ machineId, ...body }) => ({
                url: `${fileManagerPath(machineId)}/content`,
                method: "PUT",
                body,
            }),

            invalidatesTags: (_result, error, request) =>
                error ? [] : [

                    machineTag(request.machineId),

                    fileTag(
                        request.machineId,
                        request.path
                    ),
                ],
        }),

        // ====================================================
        // UPLOAD
        // ====================================================

        uploadFiles: builder.mutation<
            FileTransferResponse,
            UploadFilesRequest
        >({

            query: ({ machineId, path, files }) => {

                const body = new FormData();

                body.append("path", path);

                files.forEach((file) => {

                    body.append(
                        "files",
                        file,
                        file.name
                    );
                });

                return {
                    url: `${fileManagerPath(machineId)}/upload`,
                    method: "POST",
                    body,
                };
            },

            invalidatesTags: (_result, _error, request) => [
                machineTag(request.machineId),
            ],
        }),

        // ====================================================
        // DOWNLOAD
        // ====================================================

        downloadFile: builder.mutation<
            Blob,
            FilePathRequest
        >({

            query: ({ machineId, path }) => ({
                url: `${fileManagerPath(machineId)}/download`,
                method: "GET",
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

        previewFile: builder.mutation<
            Blob,
            FilePathRequest
        >({

            query: ({ machineId, path }) => ({
                url: `${fileManagerPath(machineId)}/preview`,
                method: "GET",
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