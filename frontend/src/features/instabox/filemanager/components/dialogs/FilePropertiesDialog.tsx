import type { ReactNode } from "react";

import {
    Info,
    Copy,
    Loader2,
    RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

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
    useGetFilePropertiesQuery,
} from "../../services/fileManagerApi";

import {
    formatFileDate,
    formatFileSize,
    getFileManagerError,
} from "../../utils/fileManager.utils";

interface FilePropertiesDialogProps {
    open: boolean;
    machineId: string;
    entry: FileEntry;
    onClose: () => void;
}

function PropertyRow({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {

    return (
        <div className="grid grid-cols-[110px_minmax(0,1fr)] items-start gap-3 border-b border-border/50 py-2.5 last:border-0">

            <span className="text-xs text-muted-foreground">
                {label}
            </span>

            <div className="min-w-0 break-all text-xs font-medium">
                {children}
            </div>

        </div>
    );
}

export default function FilePropertiesDialog({
    open,
    machineId,
    entry,
    onClose,
}: FilePropertiesDialogProps) {

    const {
        currentData,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetFilePropertiesQuery(
        {
            machineId,
            path: entry.path,
        },
        {
            skip: !open,
            refetchOnMountOrArgChange: true,
        }
    );

    const file = currentData || entry;

    const copyPath = async () => {

        try {

            await navigator.clipboard.writeText(file.path);

            toast.success("Path copied");

        } catch {

            toast.error("Unable to copy path");
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!value) onClose();
            }}
        >
            <DialogContent className="sm:max-w-lg">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">
                        <Info className="size-5 text-primary" />
                        Properties
                    </DialogTitle>

                    <DialogDescription>
                        View remote file information and permissions.
                    </DialogDescription>

                </DialogHeader>

                <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-4">

                    <FileIcon entry={file} size="xl" />

                    <div className="min-w-0 flex-1">

                        <h3 className="break-all text-sm font-semibold">
                            {file.name}
                        </h3>

                        <p className="mt-1 text-xs text-muted-foreground">
                            {file.type === "DIRECTORY"
                                ? "Folder"
                                : file.type === "SYMBOLIC_LINK"
                                    ? "Symbolic link"
                                    : file.extension
                                        ? `${file.extension.toUpperCase()} file`
                                        : "File"}
                        </p>

                    </div>

                    {isFetching && (
                        <Loader2 className="size-4 animate-spin text-muted-foreground" />
                    )}

                </div>

                {isError && (
                    <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
                        Unable to refresh properties. Showing cached information.
                        <p className="mt-1 text-destructive">
                            {getFileManagerError(error)}
                        </p>
                    </div>
                )}

                <div className="rounded-md border px-3">

                    <PropertyRow label="Name">
                        {file.name}
                    </PropertyRow>

                    <PropertyRow label="Type">
                        {file.type}
                    </PropertyRow>

                    <PropertyRow label="Location">

                        <div className="flex items-start gap-2">

                            <span className="flex-1 font-mono">
                                {file.path}
                            </span>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-6 shrink-0"
                                aria-label="Copy absolute path"
                                onClick={() => void copyPath()}
                            >
                                <Copy className="size-3.5" />
                            </Button>

                        </div>

                    </PropertyRow>

                    <PropertyRow label="Size">

                        {file.type === "DIRECTORY"
                            ? "Not calculated"
                            : `${formatFileSize(file.size)} (${file.size.toLocaleString()} bytes)`}

                    </PropertyRow>

                    <PropertyRow label="Modified">
                        {formatFileDate(file.modifiedAt)}
                    </PropertyRow>

                    <PropertyRow label="Permissions">

                        <span className="rounded bg-muted px-2 py-1 font-mono">
                            {file.permissions}
                        </span>

                    </PropertyRow>

                    <PropertyRow label="Hidden">
                        {file.hidden ? "Yes" : "No"}
                    </PropertyRow>

                    <PropertyRow label="Machine ID">
                        <span className="font-mono">
                            {machineId}
                        </span>
                    </PropertyRow>

                </div>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                    >
                        <RefreshCw
                            className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                        />

                        Refresh

                    </Button>

                    <Button onClick={onClose}>
                        Close
                    </Button>

                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
}