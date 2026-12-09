import {
    useCallback,
    useState,
} from "react";

import { toast } from "sonner";

import type {
    FileEntry,
} from "../types/fileManager.types";

import {
    canEditFile,
    canPreviewFile,
    isImageFile,
} from "../utils/fileManager.utils";

export type FileManagerDialog =
    | {
        type: "create-file";
    }
    | {
        type: "create-folder";
    }
    | {
        type: "rename";
        entry: FileEntry;
    }
    | {
        type: "duplicate";
        entry: FileEntry;
    }
    | {
        type: "delete";
        entries: FileEntry[];
    }
    | {
        type: "permissions";
        entries: FileEntry[];
    }
    | {
        type: "properties";
        entry: FileEntry;
    }
    | {
        type: "editor";
        entry: FileEntry;
    }
    | {
        type: "preview";
        entry: FileEntry;
    }
    | {
        type: "upload";
    };

interface FileOperationOptions {

    onNavigate: (path: string) => void;

    onDownload: (entry: FileEntry) => void | Promise<void>;
}

export function useFileOperations({
    onNavigate,
    onDownload,
}: FileOperationOptions) {

    const [dialog, setDialog] =
        useState<FileManagerDialog | null>(null);

    const closeDialog = useCallback(() => {

        setDialog(null);

    }, []);

    const createFile = useCallback(() => {

        setDialog({
            type: "create-file",
        });

    }, []);

    const createFolder = useCallback(() => {

        setDialog({
            type: "create-folder",
        });

    }, []);

    const rename = useCallback((entry: FileEntry) => {

        setDialog({
            type: "rename",
            entry,
        });

    }, []);

    const duplicate = useCallback((entry: FileEntry) => {

        if (
            entry.type !== "FILE" &&
            entry.type !== "DIRECTORY"
        ) {

            toast.warning(
                "This item cannot be duplicated"
            );

            return;
        }

        setDialog({
            type: "duplicate",
            entry,
        });

    }, []);

    const remove = useCallback((entries: FileEntry[]) => {

        if (!entries.length) return;

        setDialog({
            type: "delete",
            entries: [...entries],
        });

    }, []);

    const permissions = useCallback((entries: FileEntry[]) => {

        if (!entries.length) return;

        if (
            entries.some(
                (entry) => entry.type === "SYMBOLIC_LINK"
            )
        ) {

            toast.warning(
                "Symbolic link permissions are not supported"
            );

            return;
        }

        setDialog({
            type: "permissions",
            entries: [...entries],
        });

    }, []);

    const properties = useCallback((entry: FileEntry) => {

        setDialog({
            type: "properties",
            entry,
        });

    }, []);

    const edit = useCallback((entry: FileEntry) => {

        if (!canEditFile(entry)) {

            toast.warning(
                "This file cannot be opened in the text editor"
            );

            return;
        }

        setDialog({
            type: "editor",
            entry,
        });

    }, []);

    const preview = useCallback((entry: FileEntry) => {

        if (
            !isImageFile(entry) ||
            !canPreviewFile(entry)
        ) {

            toast.warning(
                "Image preview is not available for this file"
            );

            return;
        }

        setDialog({
            type: "preview",
            entry,
        });

    }, []);

    const upload = useCallback(() => {

        setDialog({
            type: "upload",
        });

    }, []);

    const download = useCallback((entry: FileEntry) => {

        if (entry.type !== "FILE") {

            toast.warning(
                "Only regular files can be downloaded"
            );

            return;
        }

        return onDownload(entry);

    }, [onDownload]);

    const open = useCallback((entry: FileEntry) => {

        if (entry.type === "DIRECTORY") {

            onNavigate(entry.path);

            return;
        }

        if (isImageFile(entry) && canPreviewFile(entry)) {

            preview(entry);

            return;
        }

        if (canEditFile(entry)) {

            edit(entry);

            return;
        }

        properties(entry);

    }, [
        onNavigate,
        preview,
        edit,
        properties,
    ]);

    const copyPath = useCallback(async (entry: FileEntry) => {

        try {

            await navigator.clipboard.writeText(entry.path);

            toast.success("Absolute path copied");

        } catch {

            toast.error("Unable to copy path");
        }

    }, []);

    return {

        dialog,

        closeDialog,

        createFile,

        createFolder,

        rename,

        duplicate,

        remove,

        permissions,

        properties,

        edit,

        preview,

        upload,

        download,

        open,

        copyPath,
    };
}