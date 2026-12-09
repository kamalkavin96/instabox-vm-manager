import {
    useCallback,
} from "react";

import {
    useDispatch,
    useSelector,
} from "react-redux";

import {
    toast,
} from "sonner";

import type {
    FileEntry,
    FileClipboardOperation,
} from "../types/fileManager.types";

import type {
    FileManagerState,
} from "../store/fileManagerSlice";

import {

    setFileClipboard,

    clearFileClipboard,

} from "../store/fileManagerSlice";

import {

    useCopyFilesMutation,

    useMoveFilesMutation,

} from "../services/fileManagerApi";

import {

    getFileManagerError,

} from "../utils/fileManager.utils";

interface FileManagerRootState {

    fileManager: FileManagerState;
}

export function useFileClipboard(
    machineId: string
) {

    const dispatch = useDispatch();

    const clipboard = useSelector(

        (state: FileManagerRootState) =>
            state.fileManager.clipboard
    );

    const [
        copyFiles,
        { isLoading: isCopying },
    ] = useCopyFilesMutation();

    const [
        moveFiles,
        { isLoading: isMoving },
    ] = useMoveFilesMutation();

    // ========================================================
    // COPY / CUT
    // ========================================================

    const setClipboard = useCallback((

        entries: FileEntry[],

        operation: FileClipboardOperation

    ) => {

        if (!entries.length) {

            return;
        }

        dispatch(
            setFileClipboard({

                machineId,

                operation,

                entries,
            })
        );

        toast.success(

            `${entries.length} item(s) ${
                operation === "copy"
                    ? "copied"
                    : "cut"
            }`
        );

    }, [dispatch, machineId]);

    const copy = useCallback(

        (entries: FileEntry[]) =>
            setClipboard(entries, "copy"),

        [setClipboard]
    );

    const cut = useCallback(

        (entries: FileEntry[]) =>
            setClipboard(entries, "cut"),

        [setClipboard]
    );

    // ========================================================
    // CLEAR
    // ========================================================

    const clear = useCallback(() => {

        dispatch(clearFileClipboard());

    }, [dispatch]);

    // ========================================================
    // PASTE
    // ========================================================

    const paste = useCallback(async (
        destination: string
    ) => {

        if (!clipboard?.entries.length) {

            return;
        }

        if (clipboard.machineId !== machineId) {

            toast.warning(
                "Cross-machine transfers are not yet supported"
            );

            return;
        }

        try {

            const request = {

                machineId,

                paths: clipboard.entries.map(
                    (entry) => entry.path
                ),

                destination,

                conflictPolicy: "FAIL" as const,
            };

            const result = clipboard.operation === "cut"

                ? await moveFiles(request).unwrap()

                : await copyFiles(request).unwrap();

            if (result.failed || result.skipped) {

                toast.warning(
                    `${result.succeeded} completed, ` +
                    `${result.failed} failed, ` +
                    `${result.skipped} skipped`
                );

            } else {

                toast.success(
                    `${result.succeeded} item(s) transferred`
                );
            }

            // Keep failed cut entries available for retry.

            if (clipboard.operation === "cut") {

                const successfulPaths = new Set(

                    result.results

                        .filter(
                            (item) =>
                                item.status === "SUCCESS"
                        )

                        .map(
                            (item) => item.source
                        )
                );

                const remaining = clipboard.entries.filter(

                    (entry) =>
                        !successfulPaths.has(entry.path)
                );

                if (remaining.length) {

                    dispatch(
                        setFileClipboard({

                            ...clipboard,

                            entries: remaining,
                        })
                    );

                } else {

                    clear();
                }
            }

            return result;

        } catch (error) {

            toast.error(
                getFileManagerError(error)
            );

            return undefined;
        }

    }, [

        clipboard,

        machineId,

        copyFiles,

        moveFiles,

        dispatch,

        clear,
    ]);

    // ========================================================
    // CUT STATE
    // ========================================================

    const isCut = useCallback((path: string) => {

        return clipboard?.machineId === machineId &&

            clipboard.operation === "cut" &&

            clipboard.entries.some(
                (entry) => entry.path === path
            );

    }, [clipboard, machineId]);

    return {

        clipboard,

        copy,

        cut,

        paste,

        clear,

        isCut,

        canPaste:
            Boolean(clipboard?.entries.length) &&
            clipboard?.machineId === machineId,

        clipboardCount:
            clipboard?.entries.length || 0,

        isPasting:
            isCopying || isMoving,
    };
}