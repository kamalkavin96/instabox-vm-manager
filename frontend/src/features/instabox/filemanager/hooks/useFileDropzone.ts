import {
    useCallback,
} from "react";

import {
    useDropzone,
    type FileRejection,
} from "react-dropzone";

import { toast } from "sonner";

import {
    useFileTransfers,
} from "./useFileTransfers";

import {
    FILE_TRANSFER_CONFIG,
} from "../constants/fileManager.constants";

import {
    validateFileName,
} from "../utils/fileManager.utils";

// ============================================================
// INTERFACES
// ============================================================

interface UseFileDropzoneOptions {

    machineId: string;

    currentPath: string;

    existingNames: string[];

    disabled?: boolean;
}

// ============================================================
// FILE DROPZONE HOOK
// ============================================================

export function useFileDropzone({

    machineId,

    currentPath,

    existingNames,

    disabled = false,

}: UseFileDropzoneOptions) {

    const {
        uploadFiles,
        transfers,
    } = useFileTransfers();

    // ========================================================
    // HANDLE FILE DROP
    // ========================================================

    const handleDrop = useCallback((

        acceptedFiles: File[],

        rejectedFiles: FileRejection[]

    ) => {

        if (disabled) return;

        const validFiles: File[] = [];

        const errors: string[] = [];

        const occupiedNames =
            new Set(existingNames);

        // Include uploads already waiting or running
        // for this machine and directory.

        for (const transfer of transfers) {

            if (

                transfer.machineId === machineId &&

                transfer.path === currentPath &&

                transfer.direction === "upload" &&

                (
                    transfer.status === "queued" ||

                    transfer.status === "uploading" ||

                    transfer.status === "processing"
                )

            ) {

                occupiedNames.add(
                    transfer.name
                );
            }
        }

        // Handle files rejected by react-dropzone.

        for (const rejection of rejectedFiles) {

            for (const error of rejection.errors) {

                errors.push(
                    `${rejection.file.name}: ${error.message}`
                );
            }
        }

        // Validate accepted files.

        for (const file of acceptedFiles) {

            const validationError =
                validateFileName(file.name);

            if (validationError) {

                errors.push(
                    `${file.name}: ${validationError}`
                );

                continue;
            }

            if (

                file.size >
                FILE_TRANSFER_CONFIG.MAX_UPLOAD_BYTES

            ) {

                errors.push(
                    `${file.name}: File exceeds upload limit`
                );

                continue;
            }

            if (occupiedNames.has(file.name)) {

                errors.push(
                    `${file.name}: File already exists or is queued`
                );

                continue;
            }

            occupiedNames.add(file.name);

            validFiles.push(file);
        }

        // Display validation errors.

        if (errors.length > 0) {

            toast.warning(

                `${errors.length} upload validation issue(s)`,

                {

                    description:

                        errors.slice(0, 3).join("\n") +

                        (
                            errors.length > 3

                                ? `\nAnd ${errors.length - 3} more`

                                : ""
                        ),
                }
            );
        }

        if (!validFiles.length) {

            return;
        }

        // Queue validated files.

        uploadFiles(

            machineId,

            currentPath,

            validFiles
        );

    }, [

        machineId,

        currentPath,

        existingNames,

        disabled,

        transfers,

        uploadFiles,
    ]);

    // ========================================================
    // DROPZONE CONFIGURATION
    // ========================================================

    const dropzone = useDropzone({

        onDrop: handleDrop,

        disabled,

        multiple: true,

        maxFiles: 100,

        maxSize:
            FILE_TRANSFER_CONFIG.MAX_UPLOAD_BYTES,

        noClick: true,

        noKeyboard: true,

        preventDropOnDocument: true,
    });

    return {

        getRootProps:
            dropzone.getRootProps,

        getInputProps:
            dropzone.getInputProps,

        isDragActive:
            dropzone.isDragActive,

        isDragAccept:
            dropzone.isDragAccept,

        isDragReject:
            dropzone.isDragReject,
    };
}