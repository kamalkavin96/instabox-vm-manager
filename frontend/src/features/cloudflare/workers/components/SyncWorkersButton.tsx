import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncCloudflareWorkersMutation,
    useSyncCloudflareWorkerMutation,
} from "../api/cloudflareWorkerApi";

import type {
    WorkerIdentifier,
} from "../types/worker.types";

import { getErrorMessage } from "../utils/worker.utils";

interface SyncWorkersButtonProps {
    accountId: string;
    className?: string;
    disabled?: boolean;
}

export function SyncWorkersButton({
    accountId,
    className,
    disabled,
}: SyncWorkersButtonProps) {

    const [syncWorkers, { isLoading }] =
        useSyncCloudflareWorkersMutation({
            fixedCacheKey: `cf-workers-sync-${accountId}`,
        });

    const handleSync = async () => {
        try {
            await syncWorkers({
                accountId,
                removeMissing: false,
            }).unwrap();

            toast.success("Workers synchronized");

        } catch (error) {
            toast.error(
                getErrorMessage(error, "Synchronization failed")
            );
        }
    };

    return (
        <Button
            variant="outline"
            disabled={!accountId || disabled || isLoading}
            onClick={handleSync}
            className={className}
            size="sm"
        >
            <RefreshCw
                className={`size-4 ${
                    isLoading ? "animate-spin" : ""
                }`}
            />

            {isLoading ? "Syncing..." : "Sync Workers"}
        </Button>
    );
}

interface SyncWorkerButtonProps extends WorkerIdentifier {
    iconOnly?: boolean;
    disabled?: boolean;
}

export function SyncWorkerButton({
    accountId,
    workerId,
    iconOnly = false,
    disabled,
}: SyncWorkerButtonProps) {

    const [syncWorker, { isLoading }] =
        useSyncCloudflareWorkerMutation({
            fixedCacheKey: `cf-worker-sync-${accountId}-${workerId}`,
        });

    const handleSync = async () => {
        try {
            await syncWorker({
                accountId,
                workerId,
            }).unwrap();

            toast.success("Worker synchronized");

        } catch (error) {
            toast.error(
                getErrorMessage(error, "Worker synchronization failed")
            );
        }
    };

    return (
        <Button
            variant="outline"
            size={iconOnly ? "icon" : "sm"}
            disabled={disabled || isLoading}
            onClick={handleSync}
            aria-label="Synchronize Worker"
        >
            <RefreshCw
                className={`size-4 ${
                    isLoading ? "animate-spin" : ""
                }`}
            />

            {!iconOnly && (
                isLoading ? "Syncing..." : "Sync"
            )}

        </Button>
    );
}