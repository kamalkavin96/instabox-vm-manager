import {
    FILE_TRANSFER_CONFIG,
} from "../constants/fileManager.constants";

import type {
    FileTransferTask,
} from "../types/fileManager.types";

import {
    fileTransferService,
    type TransferProgress,
} from "./fileTransferService";

import {
    saveFileBlob,
    getFileManagerError,
} from "../utils/fileManager.utils";

interface TransferJob {

    task: FileTransferTask;

    file?: File;

    controller?: AbortController;

    onUpdate: (
        id: string,
        changes: Partial<FileTransferTask>
    ) => void;

    onDirectoryChanged: (
        machineId: string
    ) => void;
}

type EnqueueJob = Omit<
    TransferJob,
    "controller"
>;

class FileTransferQueue {

    private readonly jobs =
        new Map<string, TransferJob>();

    private readonly pending: string[] = [];

    private readonly active =
        new Set<string>();

    // ========================================================
    // ADD TRANSFER
    // ========================================================

    enqueue(job: EnqueueJob): void {

        if (this.jobs.has(job.task.id)) {

            throw new Error(
                "Transfer already exists"
            );
        }

        if (
            this.pending.length +
            this.active.size >=
            FILE_TRANSFER_CONFIG.MAX_QUEUED_TRANSFERS
        ) {

            throw new Error(
                "Transfer queue is full"
            );
        }

        this.jobs.set(
            job.task.id,
            job
        );

        this.pending.push(
            job.task.id
        );

        this.processQueue();
    }

    // ========================================================
    // PROCESS QUEUE
    // ========================================================

    private processQueue(): void {

        while (

            this.active.size <
                FILE_TRANSFER_CONFIG.MAX_CONCURRENT_TRANSFERS &&

            this.pending.length > 0

        ) {

            const id = this.pending.shift();

            if (!id) continue;

            const job = this.jobs.get(id);

            if (!job) continue;

            if (job.task.status !== "queued") {
                continue;
            }

            this.active.add(id);

            void this.execute(job);
        }
    }

    // ========================================================
    // UPDATE TRANSFER
    // ========================================================

    private update(

        job: TransferJob,

        changes: Partial<FileTransferTask>

    ): void {

        job.task = {

            ...job.task,

            ...changes,
        };

        job.onUpdate(
            job.task.id,
            changes
        );
    }

    // ========================================================
    // EXECUTE TRANSFER
    // ========================================================

    private async execute(
        job: TransferJob
    ): Promise<void> {

        const {
            id,
            machineId,
            path,
            direction,
        } = job.task;

        const controller =
            new AbortController();

        job.controller = controller;

        this.update(job, {

            status:
                direction === "upload"
                    ? "uploading"
                    : "downloading",

            startedAt:
                new Date().toISOString(),

            error: undefined,

            progress: 0,

            transferredBytes: 0,
        });

        let lastProgressUpdate = 0;

        const onProgress = (
            progress: TransferProgress
        ) => {

            if (controller.signal.aborted) {
                return;
            }

            const now = Date.now();

            const finished =
                progress.percentage === 100;

            if (

                !finished &&

                now - lastProgressUpdate <
                    FILE_TRANSFER_CONFIG
                        .PROGRESS_UPDATE_INTERVAL_MS

            ) {

                return;
            }

            lastProgressUpdate = now;

            const transferredBytes =
                direction === "upload"
                    ? Math.min(
                        job.task.size,
                        progress.loaded
                    )
                    : progress.loaded;

            const percentage =
                progress.percentage ??
                (
                    job.task.size > 0
                        ? Math.round(
                            transferredBytes /
                            job.task.size * 100
                        )
                        : 0
                );

            this.update(job, {

                transferredBytes,

                progress:
                    Math.min(99, percentage),

                speed: progress.speed,

                remainingSeconds:
                    progress.remainingSeconds,

                status:

                    direction === "upload" &&
                    finished

                        ? "processing"

                        : direction === "upload"

                            ? "uploading"

                            : "downloading",
            });
        };

        try {

            if (direction === "upload") {

                if (!job.file) {

                    throw new Error(
                        "Original upload file is unavailable"
                    );
                }

                const response =
                    await fileTransferService.upload({

                        machineId,

                        path,

                        file: job.file,

                        signal: controller.signal,

                        onProgress,
                    });

                if (
                    response.failed > 0 ||
                    response.succeeded !== 1
                ) {

                    throw new Error(

                        response.files.find(
                            (item) => !item.success
                        )?.message ||

                        "Remote upload failed"
                    );
                }

                job.onDirectoryChanged(
                    machineId
                );

            } else {

                const blob =
                    await fileTransferService.download({

                        machineId,

                        path,

                        signal: controller.signal,

                        onProgress,
                    });

                if (controller.signal.aborted) {

                    throw new Error(
                        "Transfer cancelled"
                    );
                }

                saveFileBlob(
                    blob,
                    job.task.name
                );

                this.update(job, {
                    size: blob.size,
                });
            }

            this.update(job, {

                status: "completed",

                progress: 100,

                transferredBytes:
                    job.task.size,

                speed: 0,

                remainingSeconds: 0,

                completedAt:
                    new Date().toISOString(),
            });

            // Release the original browser File reference.

            job.file = undefined;

        } catch (exception) {

            const cancelled =
                controller.signal.aborted;

            const error =
                exception instanceof Error
                    ? exception.message
                    : getFileManagerError(
                        exception,
                        "Transfer failed"
                    );

            this.update(job, {

                status:
                    cancelled
                        ? "cancelled"
                        : "failed",

                speed: 0,

                remainingSeconds: undefined,

                error:
                    cancelled
                        ? "Transfer cancelled"
                        : error,

                completedAt:
                    new Date().toISOString(),
            });

            // A cancelled or failed HTTP upload may have
            // changed the remote directory.

            if (direction === "upload") {

                job.onDirectoryChanged(
                    machineId
                );
            }

        } finally {

            job.controller = undefined;

            this.active.delete(id);

            if (job.task.status === "completed") {

                this.jobs.delete(id);
            }

            this.processQueue();
        }
    }

    // ========================================================
    // CANCEL TRANSFER
    // ========================================================

    cancel(id: string): void {

        const job = this.jobs.get(id);

        if (!job) return;

        if (job.task.status === "queued") {

            const index =
                this.pending.indexOf(id);

            if (index !== -1) {

                this.pending.splice(
                    index,
                    1
                );
            }

            this.update(job, {

                status: "cancelled",

                completedAt:
                    new Date().toISOString(),

                error: "Transfer cancelled",
            });

            return;
        }

        if (this.active.has(id)) {

            job.controller?.abort();
        }
    }

    // ========================================================
    // RETRY TRANSFER
    // ========================================================

    retry(id: string): boolean {

        const job = this.jobs.get(id);

        if (!job || this.active.has(id)) {

            return false;
        }

        if (

            job.task.status !== "failed" &&

            job.task.status !== "cancelled"

        ) {

            return false;
        }

        if (
            job.task.direction === "upload" &&
            !job.file
        ) {

            return false;
        }

        if (

            this.pending.length +
            this.active.size >=
            FILE_TRANSFER_CONFIG.MAX_QUEUED_TRANSFERS

        ) {

            return false;
        }

        this.update(job, {

            status: "queued",

            progress: 0,

            transferredBytes: 0,

            speed: 0,

            error: undefined,

            remainingSeconds: undefined,

            startedAt: undefined,

            completedAt: undefined,
        });

        this.pending.push(id);

        this.processQueue();

        return true;
    }

    // ========================================================
    // REMOVE TRANSFER
    // ========================================================

    remove(id: string): boolean {

        if (this.active.has(id)) {

            return false;
        }

        const index =
            this.pending.indexOf(id);

        if (index !== -1) {

            this.pending.splice(index, 1);
        }

        this.jobs.delete(id);

        return true;
    }

    // ========================================================
    // CANCEL ALL
    // ========================================================

    cancelAll(): void {

        for (const id of [...this.pending]) {

            this.cancel(id);
        }

        for (const id of this.active) {

            this.cancel(id);
        }
    }
}

// Singleton shared across all File Manager instances.

export const fileTransferQueue =
    new FileTransferQueue();