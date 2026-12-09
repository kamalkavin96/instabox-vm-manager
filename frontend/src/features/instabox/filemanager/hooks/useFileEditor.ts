import {
    useCallback,
    useEffect,
    useState,
} from "react";

import { toast } from "sonner";

import {
    useGetFileContentQuery,
    useUpdateFileContentMutation,
} from "../services/fileManagerApi";

import {
    getFileManagerError,
} from "../utils/fileManager.utils";

import {
    FILE_MANAGER_LIMITS,
} from "../constants/fileManager.constants";

interface FileEditorOptions {
    machineId: string;
    path: string;
}

interface EditorDocument {
    content: string;
    originalContent: string;
    version: string;
    language: string;
    editable: boolean;
    modifiedAt: string | null;
}

export function useFileEditor({
    machineId,
    path,
}: FileEditorOptions) {

    const [document, setDocument] =
        useState<EditorDocument | null>(null);

    const [error, setError] =
        useState<string | null>(null);

    const [conflict, setConflict] =
        useState(false);

    const contentQuery = useGetFileContentQuery(
        {
            machineId,
            path,
        },
        {
            refetchOnMountOrArgChange: true,
            refetchOnFocus: false,
            refetchOnReconnect: false,
        }
    );

    const [
        updateFile,
        { isLoading: saving },
    ] = useUpdateFileContentMutation();

    const remoteFile = contentQuery.currentData;

    // Initialize the document only once.
    // Background API refreshes must not overwrite local edits.

    useEffect(() => {

        if (!remoteFile || document || contentQuery.isFetching) {
            return;
        }

        setDocument({
            content: remoteFile.content,
            originalContent: remoteFile.content,
            version: remoteFile.version,
            language: remoteFile.language || "plaintext",
            editable: remoteFile.editable,
            modifiedAt: remoteFile.modifiedAt,
        });

    }, [
        remoteFile,
        document,
        contentQuery.isFetching,
    ]);

    const content = document?.content ?? "";

    const originalContent =
        document?.originalContent ?? "";

    const language =
        document?.language ?? "plaintext";

    const dirty =
        Boolean(document) &&
        content !== originalContent;

    const byteSize =
        new TextEncoder().encode(content).length;

    const exceedsLimit =
        byteSize > FILE_MANAGER_LIMITS.MAX_EDITOR_BYTES;

    const readOnly =
        !document?.editable;

    const setContent = useCallback((value: string) => {

        setDocument((previous) => {

            if (!previous || !previous.editable) {
                return previous;
            }

            return {
                ...previous,
                content: value,
            };
        });

        setError(null);

    }, []);

    const setLanguage = useCallback((value: string) => {

        setDocument((previous) =>
            previous
                ? {
                    ...previous,
                    language: value,
                }
                : previous
        );

    }, []);

    // ============================================================
    // SAVE FILE
    // ============================================================

    const save = async (): Promise<boolean> => {

        if (
            !document ||
            readOnly ||
            saving ||
            conflict ||
            exceedsLimit
        ) {
            return false;
        }

        if (!dirty) {
            return true;
        }

        setError(null);

        try {

            const savedContent = document.content;

            await updateFile({
                machineId,
                path,
                content: savedContent,
                version: document.version,
            }).unwrap();

            // Retrieve the new backend version after saving.

            try {

                const updated = await contentQuery
                    .refetch()
                    .unwrap();

                setDocument((previous) => {

                    if (!previous) return previous;

                    return {
                        ...previous,
                        originalContent: savedContent,
                        version: updated.version,
                        modifiedAt: updated.modifiedAt,
                    };
                });

                // Detect another modification immediately after save.

                if (updated.content !== savedContent) {

                    setConflict(true);

                    setError(
                        "The remote file changed after saving. Reload before saving again."
                    );
                }

            } catch {

                setConflict(true);

                setDocument((previous) =>
                    previous
                        ? {
                            ...previous,
                            originalContent: savedContent,
                        }
                        : previous
                );

                setError(
                    "File saved, but the new version could not be retrieved. Reload before saving again."
                );
            }

            toast.success("File saved successfully");

            return true;

        } catch (exception) {

            const status =
                typeof exception === "object" &&
                exception !== null &&
                "status" in exception
                    ? exception.status
                    : undefined;

            if (status === 409) {

                setConflict(true);

                setError(
                    "The remote file has changed. Copy your local changes before reloading."
                );

            } else {

                setError(
                    getFileManagerError(
                        exception,
                        "Unable to save file"
                    )
                );
            }

            return false;
        }
    };

    // ============================================================
    // RELOAD REMOTE CONTENT
    // ============================================================

    const reload = async (): Promise<boolean> => {

        if (saving) return false;

        try {

            const response = await contentQuery
                .refetch()
                .unwrap();

            setDocument({
                content: response.content,
                originalContent: response.content,
                version: response.version,
                language: response.language || "plaintext",
                editable: response.editable,
                modifiedAt: response.modifiedAt,
            });

            setConflict(false);
            setError(null);

            toast.success("File reloaded");

            return true;

        } catch (exception) {

            setError(
                getFileManagerError(
                    exception,
                    "Unable to reload file"
                )
            );

            return false;
        }
    };

    // ============================================================
    // FORMAT JSON
    // ============================================================

    const formatJson = () => {

        if (readOnly || saving) return;

        try {

            const parsed = JSON.parse(content);

            setContent(
                JSON.stringify(parsed, null, 2)
            );

            toast.success("JSON formatted");

        } catch {

            toast.error("Invalid JSON content");
        }
    };

    // ============================================================
    // BROWSER NAVIGATION PROTECTION
    // ============================================================

    useEffect(() => {

        if (!dirty) return;

        const handleBeforeUnload = (
            event: BeforeUnloadEvent
        ) => {

            event.preventDefault();

            event.returnValue = "";
        };

        window.addEventListener(
            "beforeunload",
            handleBeforeUnload
        );

        return () => {

            window.removeEventListener(
                "beforeunload",
                handleBeforeUnload
            );
        };

    }, [dirty]);

    return {

        document,

        content,

        originalContent,

        language,

        dirty,

        readOnly,

        byteSize,

        exceedsLimit,

        conflict,

        saving,

        loading:
            !document && contentQuery.isFetching,

        refreshing:
            contentQuery.isFetching,

        error:
            error ||
            (
                !document && contentQuery.isError
                    ? getFileManagerError(
                        contentQuery.error
                    )
                    : null
            ),

        setContent,

        setLanguage,

        save,

        reload,

        formatJson,
    };
}