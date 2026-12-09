import type { ReactNode } from "react";

import {
    PanelRightClose,
    Info,
    Folder,
    Files,
    Copy,
    Download,
    FilePenLine,
    Image,
    Shield,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import FileIcon from "./FileIcon";
import FileManagerButton from "./FileManagerButton";

import type {
    FileEntry,
} from "../types/fileManager.types";

import {
    formatFileSize,
    formatFileDate,
    canEditFile,
    canPreviewFile,
} from "../utils/fileManager.utils";

interface FileDetailsPanelProps {

    selectedEntries: FileEntry[];

    currentPath: string;

    onClose: () => void;

    onCopyPath: (entry: FileEntry) => void;

    onDownload: (entry: FileEntry) => void;

    onEdit: (entry: FileEntry) => void;

    onPreview: (entry: FileEntry) => void;

    onProperties: (entry: FileEntry) => void;

    onPermissions: (entries: FileEntry[]) => void;
}

function DetailRow({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {

    return (
        <div className="space-y-1 border-b border-border/50 py-2.5 last:border-0">

            <p className="text-[11px] text-muted-foreground">
                {label}
            </p>

            <div className="break-all text-xs font-medium">
                {children}
            </div>

        </div>
    );
}

export default function FileDetailsPanel({
    selectedEntries,
    currentPath,
    onClose,
    onCopyPath,
    onDownload,
    onEdit,
    onPreview,
    onProperties,
    onPermissions,
}: FileDetailsPanelProps) {

    const count = selectedEntries.length;

    const entry =
        count === 1
            ? selectedEntries[0]
            : undefined;

    const directoryCount = selectedEntries.filter(
        (item) => item.type === "DIRECTORY"
    ).length;

    const fileCount = selectedEntries.filter(
        (item) => item.type === "FILE"
    ).length;

    const totalSize = selectedEntries.reduce(
        (total, item) =>
            total + (
                item.type === "FILE"
                    ? item.size
                    : 0
            ),
        0
    );

    return (
        <aside className="flex w-64 shrink-0 flex-col border-l bg-background">

            {/* Header */}

            <div className="flex h-10 items-center justify-between border-b px-3">

                <div className="flex items-center gap-2">

                    <Info className="size-4 text-muted-foreground" />

                    <span className="text-xs font-semibold">
                        Details
                    </span>

                </div>

                <FileManagerButton
                    icon={PanelRightClose}
                    label="Close details pane"
                    iconOnly
                    onClick={onClose}
                />

            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">

                {/* No selection */}

                {count === 0 && (

                    <div className="flex flex-col items-center p-5 text-center">

                        <div className="mb-3 flex size-16 items-center justify-center rounded-lg bg-muted/40">

                            <Folder className="size-8 text-amber-500" />

                        </div>

                        <p className="text-sm font-medium">
                            Current directory
                        </p>

                        <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
                            {currentPath}
                        </p>

                        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                            Select a file or folder to view its details.
                        </p>

                    </div>

                )}

                {/* Single selection */}

                {entry && (

                    <>

                        <div className="flex flex-col items-center border-b p-5 text-center">

                            <FileIcon
                                entry={entry}
                                size="xl"
                                className="size-16"
                            />

                            <h3 className="mt-3 break-all text-sm font-semibold">
                                {entry.name}
                            </h3>

                            <p className="mt-1 text-xs text-muted-foreground">
                                {entry.type === "DIRECTORY"
                                    ? "Folder"
                                    : entry.type === "SYMBOLIC_LINK"
                                        ? "Symbolic link"
                                        : entry.extension
                                            ? `${entry.extension.toUpperCase()} file`
                                            : "File"}
                            </p>

                        </div>

                        {/* Quick actions */}

                        <div className="flex flex-wrap gap-1 border-b p-2">

                            {entry.type === "FILE" && (

                                <FileManagerButton
                                    icon={Download}
                                    label="Download"
                                    iconOnly
                                    onClick={() =>
                                        onDownload(entry)
                                    }
                                />

                            )}

                            {canEditFile(entry) && (

                                <FileManagerButton
                                    icon={FilePenLine}
                                    label="Edit file"
                                    iconOnly
                                    onClick={() =>
                                        onEdit(entry)
                                    }
                                />

                            )}

                            {canPreviewFile(entry) && (

                                <FileManagerButton
                                    icon={Image}
                                    label="Preview"
                                    iconOnly
                                    onClick={() =>
                                        onPreview(entry)
                                    }
                                />

                            )}

                            <FileManagerButton
                                icon={Copy}
                                label="Copy path"
                                iconOnly
                                onClick={() =>
                                    onCopyPath(entry)
                                }
                            />

                            <FileManagerButton
                                icon={Shield}
                                label="Permissions"
                                iconOnly
                                disabled={entry.type === "SYMBOLIC_LINK"}
                                onClick={() =>
                                    onPermissions([entry])
                                }
                            />

                        </div>

                        <div className="px-3">

                            <DetailRow label="Name">
                                {entry.name}
                            </DetailRow>

                            <DetailRow label="Location">
                                <span className="font-mono">
                                    {entry.path}
                                </span>
                            </DetailRow>

                            <DetailRow label="Size">
                                {entry.type === "DIRECTORY"
                                    ? "Not calculated"
                                    : formatFileSize(entry.size)}
                            </DetailRow>

                            <DetailRow label="Date modified">
                                {formatFileDate(entry.modifiedAt)}
                            </DetailRow>

                            <DetailRow label="Permissions">

                                <span className="rounded bg-muted px-2 py-1 font-mono">
                                    {entry.permissions}
                                </span>

                            </DetailRow>

                            <DetailRow label="Hidden">
                                {entry.hidden ? "Yes" : "No"}
                            </DetailRow>

                        </div>

                        <div className="p-3">

                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full text-xs"
                                onClick={() =>
                                    onProperties(entry)
                                }
                            >
                                <Info className="size-3.5" />
                                View all properties
                            </Button>

                        </div>

                    </>

                )}

                {/* Multiple selection */}

                {count > 1 && (

                    <>

                        <div className="flex flex-col items-center border-b p-5">

                            <Files className="size-12 text-primary" />

                            <p className="mt-3 text-sm font-semibold">
                                {count} items selected
                            </p>

                        </div>

                        <div className="px-3">

                            <DetailRow label="Total selected">
                                {count}
                            </DetailRow>

                            <DetailRow label="Folders">
                                {directoryCount}
                            </DetailRow>

                            <DetailRow label="Files">
                                {fileCount}
                            </DetailRow>

                            <DetailRow label="Total regular-file size">
                                {formatFileSize(totalSize)}
                            </DetailRow>

                        </div>

                        <div className="max-h-60 divide-y overflow-y-auto border-t">

                            {selectedEntries.map((item) => (

                                <div
                                    key={item.path}
                                    className="flex items-center gap-2 px-3 py-2"
                                >

                                    <FileIcon
                                        entry={item}
                                        size="sm"
                                    />

                                    <span
                                        title={item.name}
                                        className="truncate text-xs"
                                    >
                                        {item.name}
                                    </span>

                                </div>

                            ))}

                        </div>

                        <div className="p-3">

                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full text-xs"
                                disabled={
                                    selectedEntries.some(
                                        (item) =>
                                            item.type === "SYMBOLIC_LINK"
                                    )
                                }
                                onClick={() =>
                                    onPermissions(selectedEntries)
                                }
                            >
                                <Shield className="size-3.5" />
                                Change permissions
                            </Button>

                        </div>

                    </>

                )}

            </div>

        </aside>
    );
}