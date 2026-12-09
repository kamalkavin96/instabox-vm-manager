import type { ReactNode } from "react";

import {
    FolderOpen,
    FilePenLine,
    Image,
    Download,
    Scissors,
    Copy,
    ClipboardPaste,
    Pencil,
    Files,
    Trash2,
    Shield,
    Info,
    Link,
} from "lucide-react";

import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuSeparator,
    ContextMenuShortcut,
    ContextMenuTrigger,
} from "@/components/ui/context-menu";

import type {
    FileEntry,
} from "../types/fileManager.types";

import {
    canEditFile,
    canPreviewFile,
} from "../utils/fileManager.utils";

interface FileContextMenuProps {

    entry: FileEntry;

    children: ReactNode;

    canPaste: boolean;

    disabled?: boolean;

    onOpen: (entry: FileEntry) => void;

    onEdit: (entry: FileEntry) => void;

    onPreview: (entry: FileEntry) => void;

    onDownload: (entry: FileEntry) => void;

    onCut: (entry: FileEntry) => void;

    onCopy: (entry: FileEntry) => void;

    onPaste: (entry: FileEntry) => void;

    onRename: (entry: FileEntry) => void;

    onDuplicate: (entry: FileEntry) => void;

    onDelete: (entry: FileEntry) => void;

    onPermissions: (entry: FileEntry) => void;

    onProperties: (entry: FileEntry) => void;

    onCopyPath: (entry: FileEntry) => void;
}

export default function FileContextMenu({
    entry,
    children,
    canPaste,
    disabled = false,
    onOpen,
    onEdit,
    onPreview,
    onDownload,
    onCut,
    onCopy,
    onPaste,
    onRename,
    onDuplicate,
    onDelete,
    onPermissions,
    onProperties,
    onCopyPath,
}: FileContextMenuProps) {

    const directory = entry.type === "DIRECTORY";

    const regularFile = entry.type === "FILE";

    const editable = canEditFile(entry);

    const previewable = canPreviewFile(entry);

    return (
        <ContextMenu>

            <ContextMenuTrigger

                asChild

                disabled={disabled}

                onContextMenu={(event) => {

                    event.stopPropagation();
                }}
            >

                {children}

            </ContextMenuTrigger>

            <ContextMenuContent className="w-56">

                {directory && (
                    <ContextMenuItem
                        onSelect={() => onOpen(entry)}
                    >
                        <FolderOpen className="mr-2 size-4" />
                        Open
                        <ContextMenuShortcut>
                            Enter
                        </ContextMenuShortcut>
                    </ContextMenuItem>
                )}

                {editable && (
                    <ContextMenuItem
                        onSelect={() => onEdit(entry)}
                    >
                        <FilePenLine className="mr-2 size-4" />
                        Edit file
                    </ContextMenuItem>
                )}

                {previewable && (
                    <ContextMenuItem
                        onSelect={() => onPreview(entry)}
                    >
                        <Image className="mr-2 size-4" />
                        Preview
                    </ContextMenuItem>
                )}

                {regularFile && (
                    <ContextMenuItem
                        onSelect={() => onDownload(entry)}
                    >
                        <Download className="mr-2 size-4" />
                        Download
                    </ContextMenuItem>
                )}

                <ContextMenuSeparator />

                <ContextMenuItem
                    onSelect={() => onCut(entry)}
                >
                    <Scissors className="mr-2 size-4" />
                    Cut
                    <ContextMenuShortcut>
                        Ctrl+X
                    </ContextMenuShortcut>
                </ContextMenuItem>

                <ContextMenuItem
                    onSelect={() => onCopy(entry)}
                >
                    <Copy className="mr-2 size-4" />
                    Copy
                    <ContextMenuShortcut>
                        Ctrl+C
                    </ContextMenuShortcut>
                </ContextMenuItem>

                {directory && (
                    <ContextMenuItem
                        disabled={!canPaste}
                        onSelect={() => onPaste(entry)}
                    >
                        <ClipboardPaste className="mr-2 size-4" />
                        Paste into folder
                    </ContextMenuItem>
                )}

                <ContextMenuItem
                    onSelect={() => onCopyPath(entry)}
                >
                    <Link className="mr-2 size-4" />
                    Copy absolute path
                </ContextMenuItem>

                <ContextMenuSeparator />

                <ContextMenuItem
                    onSelect={() => onRename(entry)}
                >
                    <Pencil className="mr-2 size-4" />
                    Rename
                    <ContextMenuShortcut>
                        F2
                    </ContextMenuShortcut>
                </ContextMenuItem>

                <ContextMenuItem
                    disabled={
                        entry.type !== "FILE" &&
                        entry.type !== "DIRECTORY"
                    }
                    onSelect={() => onDuplicate(entry)}
                >
                    <Files className="mr-2 size-4" />
                    Duplicate
                </ContextMenuItem>

                <ContextMenuItem
                    disabled={entry.type === "SYMBOLIC_LINK"}
                    onSelect={() => onPermissions(entry)}
                >
                    <Shield className="mr-2 size-4" />
                    Change permissions
                </ContextMenuItem>

                <ContextMenuItem
                    onSelect={() => onProperties(entry)}
                >
                    <Info className="mr-2 size-4" />
                    Properties
                </ContextMenuItem>

                <ContextMenuSeparator />

                <ContextMenuItem
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                    onSelect={() => onDelete(entry)}
                >
                    <Trash2 className="mr-2 size-4" />
                    Delete
                    <ContextMenuShortcut>
                        Del
                    </ContextMenuShortcut>
                </ContextMenuItem>

            </ContextMenuContent>

        </ContextMenu>
    );
}