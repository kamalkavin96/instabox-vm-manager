import {

    Upload,

    Download,

    CheckCircle2,

    AlertCircle,

    Clock,

    Loader2,

    RotateCcw,

    X,

    Ban,

} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {
    Progress,
} from "@/components/ui/progress";

import {
    cn,
} from "@/lib/utils";

import type {
    FileTransferTask,
} from "../../types/fileManager.types";

import {
    formatFileSize,
} from "../../utils/fileManager.utils";

interface FileTransferItemProps {

    transfer: FileTransferTask;

    onCancel: (id: string) => void;

    onRetry: (id: string) => void;

    onRemove: (id: string) => void;
}

export default function FileTransferItem({

    transfer,

    onCancel,

    onRetry,

    onRemove,

}: FileTransferItemProps) {

    const active =

        transfer.status === "uploading" ||

        transfer.status === "processing" ||

        transfer.status === "downloading";

    const cancellable =

        active ||

        transfer.status === "queued";

    const retryable =

        transfer.status === "failed" ||

        transfer.status === "cancelled";

    const DirectionIcon =

        transfer.direction === "upload"

            ? Upload

            : Download;

    const StatusIcon = {

        queued: Clock,

        uploading: Loader2,

        processing: Loader2,

        downloading: Loader2,

        completed: CheckCircle2,

        failed: AlertCircle,

        cancelled: Ban,

    }[transfer.status];

    const statusLabel = {

        queued: "Waiting",

        uploading: "Uploading",

        processing: "Saving to remote machine",

        downloading: "Downloading",

        completed: "Completed",

        failed: "Failed",

        cancelled: "Cancelled",

    }[transfer.status];

    return (

        <div className="space-y-2.5 border-b p-3 last:border-b-0">

            <div className="flex items-start gap-2.5">

                <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/30">

                    <DirectionIcon className="size-4 text-muted-foreground" />

                </div>

                <div className="min-w-0 flex-1">

                    <p

                        title={transfer.name}

                        className="truncate text-xs font-medium"
                    >

                        {transfer.name}

                    </p>

                    <p

                        title={transfer.path}

                        className="truncate font-mono text-[10px] text-muted-foreground"
                    >

                        {transfer.path}

                    </p>

                </div>

                <div className="flex items-center gap-1">

                    {retryable && (

                        <Button

                            variant="ghost"

                            size="icon"

                            className="size-7"

                            title="Retry transfer"

                            aria-label="Retry transfer"

                            onClick={() =>
                                onRetry(transfer.id)
                            }
                        >

                            <RotateCcw className="size-3.5" />

                        </Button>

                    )}

                    <Button

                        variant="ghost"

                        size="icon"

                        className="size-7"

                        title={
                            cancellable
                                ? "Cancel transfer"
                                : "Remove transfer"
                        }

                        aria-label={
                            cancellable
                                ? "Cancel transfer"
                                : "Remove transfer"
                        }

                        onClick={() => {

                            if (cancellable) {

                                onCancel(transfer.id);

                            } else {

                                onRemove(transfer.id);
                            }
                        }}
                    >

                        <X className="size-3.5" />

                    </Button>

                </div>

            </div>

            {/* Progress */}

            <Progress

                value={transfer.progress}

                className="h-1.5"
            />

            {/* Transfer information */}

            <div className="flex items-center justify-between gap-2 text-[11px]">

                <span className={cn(

                    "flex items-center gap-1.5",

                    transfer.status === "completed"
                        ? "text-emerald-600 dark:text-emerald-400"

                        : transfer.status === "failed"

                            ? "text-destructive"

                            : "text-muted-foreground"
                )}>

                    <StatusIcon className={cn(

                        "size-3",

                        active && "animate-spin"
                    )} />

                    {statusLabel}

                </span>

                <span className="text-muted-foreground">

                    {transfer.progress}%

                </span>

            </div>

            <div className="flex items-center justify-between text-[10px] text-muted-foreground">

                <span>

                    {formatFileSize(
                        transfer.transferredBytes
                    )}

                    {" / "}

                    {formatFileSize(
                        transfer.size
                    )}

                </span>

                {active &&
                    Boolean(transfer.speed) && (

                        <span>

                            {formatFileSize(
                                transfer.speed ?? 0
                            )}/s

                        </span>

                    )}

            </div>

            {active &&
                transfer.remainingSeconds !== undefined && (

                    <p className="text-[10px] text-muted-foreground">

                        Approximately {Math.ceil(
                            transfer.remainingSeconds
                        )} seconds remaining

                    </p>

                )}

            {transfer.error && (

                <p className="break-words rounded-md bg-muted/50 p-2 text-[11px] text-muted-foreground">

                    {transfer.error}

                </p>

            )}

        </div>
    );
}