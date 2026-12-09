import {
    useCallback,
    useMemo,
    useRef,
    useState,
} from "react";

import type {
    FileEntry,
} from "../types/fileManager.types";

interface SelectionOptions {
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
}

export function useFileSelection(
    entries: FileEntry[]
) {

    const [selectedPaths, setSelectedPaths] =
        useState<Set<string>>(
            () => new Set()
        );

    const anchorPath = useRef<string | null>(null);

    // ========================================================
    // SELECTED ENTRIES
    // ========================================================

    const selectedEntries = useMemo(
        () => entries.filter(
            (entry) =>
                selectedPaths.has(entry.path)
        ),
        [entries, selectedPaths]
    );

    const selectedCount = selectedEntries.length;

    const allSelected =
        entries.length > 0 &&
        selectedCount === entries.length;

    const partiallySelected =
        selectedCount > 0 && !allSelected;

    // ========================================================
    // SINGLE / MULTI / RANGE SELECTION
    // ========================================================

    const select = useCallback((
        entry: FileEntry,
        options: SelectionOptions = {}
    ) => {

        const multiSelect =
            options.ctrlKey || options.metaKey;

        if (options.shiftKey && anchorPath.current) {

            const start = entries.findIndex(
                (item) =>
                    item.path === anchorPath.current
            );

            const end = entries.findIndex(
                (item) =>
                    item.path === entry.path
            );

            if (start >= 0 && end >= 0) {

                const range = entries.slice(
                    Math.min(start, end),
                    Math.max(start, end) + 1
                );

                setSelectedPaths((previous) => {

                    const next = multiSelect
                        ? new Set(previous)
                        : new Set<string>();

                    range.forEach(
                        (item) => next.add(item.path)
                    );

                    return next;
                });

                return;
            }
        }

        setSelectedPaths((previous) => {

            if (!multiSelect) {

                return new Set([entry.path]);
            }

            const next = new Set(previous);

            if (next.has(entry.path)) {

                next.delete(entry.path);

            } else {

                next.add(entry.path);
            }

            return next;
        });

        anchorPath.current = entry.path;

    }, [entries]);

    // ========================================================
    // TOGGLE CHECKBOX
    // ========================================================

    const toggle = useCallback((path: string) => {

        setSelectedPaths((previous) => {

            const next = new Set(previous);

            if (next.has(path)) {

                next.delete(path);

            } else {

                next.add(path);
            }

            return next;
        });

        anchorPath.current = path;

    }, []);

    // ========================================================
    // SELECT ALL
    // ========================================================

    const selectAll = useCallback(() => {

        setSelectedPaths(
            new Set(
                entries.map(
                    (entry) => entry.path
                )
            )
        );

    }, [entries]);

    // ========================================================
    // CLEAR SELECTION
    // ========================================================

    const clearSelection = useCallback(() => {

        setSelectedPaths((previous) =>
            previous.size === 0
                ? previous
                : new Set<string>()
        );

        anchorPath.current = null;

    }, []);

    // ========================================================
    // SELECT ALL TOGGLE
    // ========================================================

    const toggleAll = useCallback(() => {

        if (allSelected) {

            clearSelection();

        } else {

            selectAll();
        }

    }, [
        allSelected,
        clearSelection,
        selectAll,
    ]);

    // ========================================================
    // CHECK SELECTION
    // ========================================================

    const isSelected = useCallback(
        (path: string) => selectedPaths.has(path),
        [selectedPaths]
    );

    // ========================================================
    // RETURN
    // ========================================================

    return {
        selectedPaths,

        selectedEntries,

        selectedCount,

        allSelected,

        partiallySelected,

        select,

        toggle,

        selectAll,

        toggleAll,

        clearSelection,

        isSelected,
    };
}