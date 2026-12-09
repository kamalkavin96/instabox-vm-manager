import FileCreateDialog from "./dialogs/FileCreateDialog";
import FileRenameDialog from "./dialogs/FileRenameDialog";
import FileDuplicateDialog from "./dialogs/FileDuplicateDialog";
import FileDeleteDialog from "./dialogs/FileDeleteDialog";
import FilePermissionsDialog from "./dialogs/FilePermissionsDialog";
import FilePropertiesDialog from "./dialogs/FilePropertiesDialog";
import FileEditorDialog from "./dialogs/FileEditorDialog";
import FilePreviewDialog from "./dialogs/FilePreviewDialog";
import FileUploadDialog from "./dialogs/FileUploadDialog";

import type {
    FileManagerDialog,
} from "../hooks/useFileOperations";

interface FileOperationDialogsProps {

    dialog: FileManagerDialog | null;

    machineId: string;

    currentPath: string;

    existingNames: string[];

    onClose: () => void;

    onDeleted?: () => void;
}

export default function FileOperationDialogs({
    dialog,
    machineId,
    currentPath,
    existingNames,
    onClose,
    onDeleted,
}: FileOperationDialogsProps) {

    if (!dialog) {

        return null;
    }

    switch (dialog.type) {

        // ====================================================
        // CREATE FILE
        // ====================================================

        case "create-file":

            return (
                <FileCreateDialog
                    key={`create-file:${machineId}:${currentPath}`}
                    open
                    machineId={machineId}
                    currentPath={currentPath}
                    type="file"
                    existingNames={existingNames}
                    onClose={onClose}
                />
            );

        // ====================================================
        // CREATE FOLDER
        // ====================================================

        case "create-folder":

            return (
                <FileCreateDialog
                    key={`create-folder:${machineId}:${currentPath}`}
                    open
                    machineId={machineId}
                    currentPath={currentPath}
                    type="folder"
                    existingNames={existingNames}
                    onClose={onClose}
                />
            );

        // ====================================================
        // RENAME
        // ====================================================

        case "rename":

            return (
                <FileRenameDialog
                    key={`rename:${machineId}:${dialog.entry.path}`}
                    open
                    machineId={machineId}
                    entry={dialog.entry}
                    existingNames={existingNames}
                    onClose={onClose}
                />
            );

        // ====================================================
        // DUPLICATE
        // ====================================================

        case "duplicate":

            return (
                <FileDuplicateDialog
                    key={`duplicate:${machineId}:${dialog.entry.path}`}
                    open
                    machineId={machineId}
                    entry={dialog.entry}
                    existingNames={existingNames}
                    onClose={onClose}
                />
            );

        // ====================================================
        // DELETE
        // ====================================================

        case "delete":

            return (
                <FileDeleteDialog
                    open
                    machineId={machineId}
                    entries={dialog.entries}
                    onClose={onClose}
                    onDeleted={onDeleted}
                />
            );

        // ====================================================
        // PERMISSIONS
        // ====================================================

        case "permissions":

            return (
                <FilePermissionsDialog
                    open
                    machineId={machineId}
                    entries={dialog.entries}
                    onClose={onClose}
                />
            );

        // ====================================================
        // PROPERTIES
        // ====================================================

        case "properties":

            return (
                <FilePropertiesDialog
                    key={`properties:${machineId}:${dialog.entry.path}`}
                    open
                    machineId={machineId}
                    entry={dialog.entry}
                    onClose={onClose}
                />
            );

        // ====================================================
        // TEXT EDITOR
        // ====================================================

        case "editor":

            return (
                <FileEditorDialog
                    key={`editor:${machineId}:${dialog.entry.path}`}
                    open
                    machineId={machineId}
                    entry={dialog.entry}
                    onClose={onClose}
                />
            );

        // ====================================================
        // IMAGE PREVIEW
        // ====================================================

        case "preview":

            return (
                <FilePreviewDialog
                    key={`preview:${machineId}:${dialog.entry.path}`}
                    open
                    machineId={machineId}
                    entry={dialog.entry}
                    onClose={onClose}
                />
            );

        // ====================================================
        // FILE UPLOAD
        // ====================================================

        case "upload":

            return (
                <FileUploadDialog
                    key={`upload:${machineId}:${currentPath}`}
                    open
                    machineId={machineId}
                    currentPath={currentPath}
                    existingNames={existingNames}
                    onClose={onClose}
                />
            );

        default:

            return null;
    }
}