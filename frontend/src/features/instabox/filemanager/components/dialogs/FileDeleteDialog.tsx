import { useState } from "react";

import {
    Trash2,
    AlertTriangle,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import FileIcon from "../FileIcon";

import type {
    FileEntry,
} from "../../types/fileManager.types";

import {
    useDeleteFilesMutation,
} from "../../services/fileManagerApi";

import {
    formatFileSize,
    getFileManagerError,
} from "../../utils/fileManager.utils";

interface FileDeleteDialogProps {
    open: boolean;
    machineId: string;
    entries: FileEntry[];
    onClose: () => void;
    onDeleted?: () => void;
}

export default function FileDeleteDialog({
    open,
    machineId,
    entries,
    onClose,
    onDeleted,
}: FileDeleteDialogProps) {

    const [pendingEntries, setPendingEntries] =
        useState(entries);

    const [confirmed, setConfirmed] = useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const [deleteFiles, { isLoading }] =
        useDeleteFilesMutation();

    const directoryCount = pendingEntries.filter(
        (entry) => entry.type === "DIRECTORY"
    ).length;

    const hasDirectories = directoryCount > 0;

    const handleDelete = async () => {

        if (
            isLoading ||
            !pendingEntries.length ||
            (hasDirectories && !confirmed)
        ) {
            return;
        }

        try {

            const result = await deleteFiles({
                machineId,
                paths: pendingEntries.map(
                    (entry) => entry.path
                ),
                recursive: hasDirectories,
            }).unwrap();

            if (result.failed || result.skipped) {

                const successfulPaths = new Set(
                    result.results
                        .filter((item) => item.status === "SUCCESS")
                        .map((item) => item.source)
                );

                setPendingEntries((previous) =>
                    previous.filter(
                        (entry) => !successfulPaths.has(entry.path)
                    )
                );

                setError(
                    `${result.succeeded} deleted, ` +
                    `${result.failed} failed, ` +
                    `${result.skipped} skipped.`
                );

                setConfirmed(false);

                toast.warning("Some items could not be deleted");

                if (result.succeeded > 0) {
                    onDeleted?.();
                }

                return;
            }

            toast.success(
                `${result.succeeded} item(s) deleted`
            );

            onDeleted?.();

            onClose();

        } catch (exception) {

            setError(getFileManagerError(exception));
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!value && !isLoading) onClose();
            }}
        >
            <DialogContent className="sm:max-w-lg">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2 text-destructive">
                        <Trash2 className="size-5" />
                        Delete {pendingEntries.length} item(s)
                    </DialogTitle>

                    <DialogDescription>
                        Permanently remove the selected items from the remote machine.
                    </DialogDescription>

                </DialogHeader>

                <div className="flex gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">

                    <AlertTriangle className="size-5 shrink-0 text-destructive" />

                    <div>

                        <p className="text-sm font-medium text-destructive">
                            This action cannot be undone
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                            Deleted files are not moved to a recycle bin.
                        </p>

                    </div>

                </div>

                <div className="max-h-56 divide-y overflow-y-auto rounded-md border">

                    {pendingEntries.map((entry) => (

                        <div
                            key={entry.path}
                            className="flex items-center gap-3 p-3"
                        >

                            <FileIcon entry={entry} />

                            <div className="min-w-0 flex-1">

                                <p className="truncate text-xs font-medium">
                                    {entry.name}
                                </p>

                                <p
                                    title={entry.path}
                                    className="truncate font-mono text-[11px] text-muted-foreground"
                                >
                                    {entry.path}
                                </p>

                            </div>

                            <span className="shrink-0 text-xs text-muted-foreground">
                                {entry.type === "DIRECTORY"
                                    ? "Folder"
                                    : formatFileSize(entry.size)}
                            </span>

                        </div>
                    ))}

                </div>

                {hasDirectories && (

                    <div className="flex items-start gap-2 rounded-md border bg-muted/30 p-3">

                        <Checkbox
                            id="confirm-recursive-delete"
                            checked={confirmed}
                            disabled={isLoading}
                            onCheckedChange={(value) =>
                                setConfirmed(value === true)
                            }
                        />

                        <Label
                            htmlFor="confirm-recursive-delete"
                            className="text-xs leading-relaxed"
                        >
                            I understand that the selected folders and all their contents will be permanently deleted.
                        </Label>

                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
                    >
                        {error}
                    </div>
                )}

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="destructive"
                        disabled={
                            isLoading ||
                            !pendingEntries.length ||
                            (hasDirectories && !confirmed)
                        }
                        onClick={() => void handleDelete()}
                    >
                        {isLoading ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <Trash2 className="size-4" />
                        )}

                        Delete permanently

                    </Button>

                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
}