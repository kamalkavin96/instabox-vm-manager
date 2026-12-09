import {

    FILE_MANAGER_STORAGE,

    DEFAULT_FILE_MANAGER_PREFERENCES,

} from "../constants/fileManager.constants";

import type {

    FileManagerPreferences,

    FileBookmark,

} from "../types/fileManager.types";

export function loadFileManagerPreferences():
    FileManagerPreferences {

    const defaults = {
        ...DEFAULT_FILE_MANAGER_PREFERENCES,
    };

    try {

        const raw = localStorage.getItem(
            FILE_MANAGER_STORAGE.PREFERENCES
        );

        if (!raw) {

            return defaults;
        }

        const saved = JSON.parse(raw);

        return {

            viewMode:
                saved.viewMode === "grid"
                    ? "grid"
                    : "list",

            sortField: [

                "name",
                "size",
                "modifiedAt",
                "type",
                "permissions",

            ].includes(saved.sortField)

                ? saved.sortField

                : defaults.sortField,

            sortDirection:
                saved.sortDirection === "desc"
                    ? "desc"
                    : "asc",

            showHiddenFiles:
                typeof saved.showHiddenFiles === "boolean"
                    ? saved.showHiddenFiles
                    : defaults.showHiddenFiles,

            foldersFirst:
                typeof saved.foldersFirst === "boolean"
                    ? saved.foldersFirst
                    : defaults.foldersFirst,

            showSidebar:
                typeof saved.showSidebar === "boolean"
                    ? saved.showSidebar
                    : defaults.showSidebar,

            showDetailsPanel:
                typeof saved.showDetailsPanel === "boolean"
                    ? saved.showDetailsPanel
                    : defaults.showDetailsPanel,
        };

    } catch {

        return defaults;
    }
}

export function loadFileBookmarks(): FileBookmark[] {

    try {

        const raw = localStorage.getItem(
            FILE_MANAGER_STORAGE.BOOKMARKS
        );

        if (!raw) {

            return [];
        }

        const parsed: unknown = JSON.parse(raw);

        if (!Array.isArray(parsed)) {

            return [];
        }

        return parsed.filter(

            (item): item is FileBookmark =>

                item !== null &&

                typeof item === "object" &&

                typeof item.id === "string" &&

                typeof item.machineId === "string" &&

                typeof item.name === "string" &&

                typeof item.path === "string" &&

                item.path.startsWith("/")
        );

    } catch {

        return [];
    }
}

export function saveFileManagerPreferences(
    preferences: FileManagerPreferences
): void {

    try {

        localStorage.setItem(

            FILE_MANAGER_STORAGE.PREFERENCES,

            JSON.stringify(preferences)
        );

    } catch {

        // Persistence is optional.
    }
}

export function saveFileBookmarks(
    bookmarks: FileBookmark[]
): void {

    try {

        localStorage.setItem(

            FILE_MANAGER_STORAGE.BOOKMARKS,

            JSON.stringify(bookmarks)
        );

    } catch {

        // Persistence is optional.
    }
}