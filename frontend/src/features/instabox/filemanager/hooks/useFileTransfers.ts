import {
    useCallback,
    useMemo,
} from "react";

import {
    useDispatch,
    useSelector,
} from "react-redux";

import { toast } from "sonner";

import {
    fileTransferQueue,
} from "../services/fileTransferQueue";

import {
    fileManagerApi,
} from "../services/fileManagerApi";

import {

    addFileTransfer,

    updateFileTransfer,

    removeFileTransfer,

    setFileTransferPanelOpen,

} from "../store/fileManagerSlice";

import type {
    FileManagerState,
} from "../store/fileManagerSlice";

import type {

    FileEntry,

    FileTransferTask,

} from "../types/fileManager.types";

import {
    FILE_TRANSFER_CONFIG,
} from "../constants/fileManager.constants";

import {
    validateFileName,
} from "../utils/fileManager.utils";

interface FileTransferRootState {

    fileManager: FileManagerState;
}

export function useFileTransfers() {

    const dispatch = useDispatch();

    const transfers = useSelector(
        (state: FileTransferRootState) =>
            state.fileManager.transfers
    );

    const panelOpen = useSelector(
        (state: FileTransferRootState) =>
            state.fileManager.transferPanelOpen
    );

    const updateTransfer = useCallback((

        id: string,

        changes: Partial<FileTransferTask>

    ) => {

        dispatch(
            updateFileTransfer({
                id,
                changes,
            })
        );

    }, [dispatch]);

    const refreshDirectory = useCallback((
        machineId: string
    ) => {

        dispatch(
            fileManagerApi.util.invalidateTags([
                {

                    type: "FileManager",

                    id: `MACHINE:${machineId}`,
                },
            ])
        );

    }, [dispatch]);

    // ========================================================
    // ENQUEUE TRANSFER
    // ========================================================

    const enqueue = useCallback((

        task: FileTransferTask,

        file?: File

    ): boolean => {

        dispatch(
            addFileTransfer(task)
        );

        try {

            fileTransferQueue.enqueue({

                task,

                file,

                onUpdate: updateTransfer,

                onDirectoryChanged:
                    refreshDirectory,
            });

            return true;

        } catch (exception) {

            dispatch(
                removeFileTransfer(task.id)
            );

            toast.error(

                exception instanceof Error
                    ? exception.message
                    : "Unable to queue transfer"
            );

            return false;
        }

    }, [
        dispatch,
        updateTransfer,
        refreshDirectory,
    ]);

    // ========================================================
    // UPLOAD FILES
    // ========================================================

    const uploadFiles = useCallback((

        machineId: string,

        path: string,

        files: File[]

    ): number => {

        let accepted = 0;

        for (const file of files) {

            const validationError =
                validateFileName(file.name);

            if (validationError) {

                toast.error(
                    `${file.name}: ${validationError}`
                );

                continue;
            }

            if (

                file.size >
                FILE_TRANSFER_CONFIG.MAX_UPLOAD_BYTES

            ) {

                toast.error(
                    `${file.name} exceeds the upload limit`
                );

                continue;
            }

            const task: FileTransferTask = {

                id: crypto.randomUUID(),

                machineId,

                name: file.name,

                path,

                size: file.size,

                transferredBytes: 0,

                progress: 0,

                direction: "upload",

                status: "queued",

                createdAt:
                    new Date().toISOString(),
            };

            if (enqueue(task, file)) {

                accepted++;
            }
        }

        if (accepted > 0) {

            dispatch(
                setFileTransferPanelOpen(true)
            );

            toast.success(
                `${accepted} file(s) queued for upload`
            );
        }

        return accepted;

    }, [
        dispatch,
        enqueue,
    ]);

    // ========================================================
    // DOWNLOAD FILES
    // ========================================================

    const downloadFiles = useCallback((

        machineId: string,

        entries: FileEntry[]

    ) => {

        let accepted = 0;

        for (const entry of entries) {

            if (entry.type !== "FILE") {

                toast.warning(
                    `${entry.name} is not a regular file`
                );

                continue;
            }

            const task: FileTransferTask = {

                id: crypto.randomUUID(),

                machineId,

                name: entry.name,

                path: entry.path,

                size: entry.size,

                transferredBytes: 0,

                progress: 0,

                direction: "download",

                status: "queued",

                createdAt:
                    new Date().toISOString(),
            };

            if (enqueue(task)) {

                accepted++;
            }
        }

        if (accepted > 0) {

            dispatch(
                setFileTransferPanelOpen(true)
            );
        }

        return accepted;

    }, [
        dispatch,
        enqueue,
    ]);

    // ========================================================
    // TRANSFER ACTIONS
    // ========================================================

    const cancel = useCallback((id: string) => {

        fileTransferQueue.cancel(id);

    }, []);

    const retry = useCallback((id: string) => {

        if (!fileTransferQueue.retry(id)) {

            toast.error(
                "Unable to retry transfer"
            );
        }

    }, []);

    const remove = useCallback((id: string) => {

        if (fileTransferQueue.remove(id)) {

            dispatch(
                removeFileTransfer(id)
            );
        }

    }, [dispatch]);

    const cancelAll = useCallback(() => {

        fileTransferQueue.cancelAll();

    }, []);

    const clearFinished = useCallback(() => {

        transfers
            .filter((transfer) =>

                transfer.status === "completed" ||

                transfer.status === "failed" ||

                transfer.status === "cancelled"

            )
            .forEach((transfer) => {

                if (
                    fileTransferQueue.remove(
                        transfer.id
                    )
                ) {

                    dispatch(
                        removeFileTransfer(
                            transfer.id
                        )
                    );
                }
            });

    }, [
        transfers,
        dispatch,
    ]);

    const setPanelOpen = useCallback((
        open: boolean
    ) => {

        dispatch(
            setFileTransferPanelOpen(open)
        );

    }, [dispatch]);

    // ========================================================
    // TRANSFER STATISTICS
    // ========================================================

    const statistics = useMemo(() => {

        const active = transfers.filter(
            (transfer) =>

                transfer.status === "uploading" ||

                transfer.status === "processing" ||

                transfer.status === "downloading"
        );

        const queued = transfers.filter(
            (transfer) =>
                transfer.status === "queued"
        );

        const completed = transfers.filter(
            (transfer) =>
                transfer.status === "completed"
        );

        const failed = transfers.filter(
            (transfer) =>
                transfer.status === "failed"
        );

        const cancelled = transfers.filter(
            (transfer) =>
                transfer.status === "cancelled"
        );

        const totalBytes = transfers.reduce(
            (total, transfer) =>
                total + transfer.size,
            0
        );

        const transferredBytes = transfers.reduce(
            (total, transfer) =>
                total + transfer.transferredBytes,
            0
        );

        const speed = active.reduce(
            (total, transfer) =>
                total + (transfer.speed ?? 0),
            0
        );

        return {

            total: transfers.length,

            active: active.length,

            queued: queued.length,

            completed: completed.length,

            failed: failed.length,

            cancelled: cancelled.length,

            totalBytes,

            transferredBytes,

            speed,

            progress:
                totalBytes > 0

                    ? Math.min(
                        100,
                        Math.round(
                            transferredBytes /
                            totalBytes * 100
                        )
                    )

                    : 0,
        };

    }, [transfers]);

    return {

        transfers,

        panelOpen,

        statistics,

        uploadFiles,

        downloadFiles,

        cancel,

        retry,

        remove,

        cancelAll,

        clearFinished,

        setPanelOpen,
    };
}