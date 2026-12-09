import {
    useCallback,
    useDeferredValue,
    useMemo,
    useState,
} from "react";

import type {
    FileEntry,
    FileManagerPreferences,
    FileType,
} from "../types/fileManager.types";

import {
    sortFiles,
} from "../utils/fileManager.utils";

export type FileTypeFilter = "ALL" | FileType;

export function useFileFilters(
    entries: FileEntry[],
    preferences: FileManagerPreferences
) {

    const [search, setSearch] = useState("");

    const [typeFilter, setTypeFilter] =
        useState<FileTypeFilter>("ALL");

    const deferredSearch = useDeferredValue(search);

    const {
        showHiddenFiles,
        foldersFirst,
        sortField,
        sortDirection,
    } = preferences;

    // ========================================================
    // FILTER AND SORT
    // ========================================================

    const filteredEntries = useMemo(() => {

        const query =
            deferredSearch.trim().toLowerCase();

        const filtered = entries.filter((entry) => {

            if (!showHiddenFiles && entry.hidden) {
                return false;
            }

            if (
                typeFilter !== "ALL" &&
                entry.type !== typeFilter
            ) {
                return false;
            }

            if (!query) {
                return true;
            }

            return entry.name
                .toLowerCase()
                .includes(query);
        });

        return sortFiles(
            filtered,
            sortField,
            sortDirection,
            foldersFirst
        );

    }, [
        entries,
        deferredSearch,
        showHiddenFiles,
        foldersFirst,
        sortField,
        sortDirection,
        typeFilter,
    ]);

    // ========================================================
    // HIDDEN FILE COUNT
    // ========================================================

    const hiddenCount = useMemo(
        () => entries.filter(
            (entry) => entry.hidden
        ).length,
        [entries]
    );

    // ========================================================
    // CLEAR FILTERS
    // ========================================================

    const clearFilters = useCallback(() => {

        setSearch("");

        setTypeFilter("ALL");

    }, []);

    // ========================================================
    // RETURN
    // ========================================================

    return {
        search,
        setSearch,

        typeFilter,
        setTypeFilter,

        filteredEntries,

        totalCount: entries.length,

        visibleCount: filteredEntries.length,

        hiddenCount,

        hasActiveFilters:
            Boolean(search.trim()) ||
            typeFilter !== "ALL",

        clearFilters,
    };
}