import {
    createSlice,
    type PayloadAction,
} from "@reduxjs/toolkit";

import {
    DEFAULT_FILE_MANAGER_PREFERENCES,
} from "../constants/fileManager.constants";

import type {
    FileBookmark,
    FileClipboard,
    FileManagerPreferences,
    FileTransferTask,
    FileViewMode,
    FileSortField,
    FileSortDirection,
} from "../types/fileManager.types";

import {

    loadFileManagerPreferences,

    loadFileBookmarks,

} from "./fileManagerPersistence";

// ============================================================
// STATE
// ============================================================

export interface FileManagerState {

    selectedMachineId: string | null;

    preferences: FileManagerPreferences;

    clipboard: FileClipboard | null;

    bookmarks: FileBookmark[];

    transfers: FileTransferTask[];

    transferPanelOpen: boolean;
}

const initialState: FileManagerState = {

    selectedMachineId: null,

    preferences: loadFileManagerPreferences(),

    bookmarks: loadFileBookmarks(),

    clipboard: null,



    transfers: [],

    transferPanelOpen: false,
};

// ============================================================
// SLICE
// ============================================================

const fileManagerSlice = createSlice({

    name: "fileManager",

    initialState,

    reducers: {

        // ====================================================
        // MACHINE
        // ====================================================

        setSelectedFileMachine(
            state,
            action: PayloadAction<string | null>
        ) {

            state.selectedMachineId = action.payload;
        },

        // ====================================================
        // PREFERENCES
        // ====================================================

        setFileViewMode(
            state,
            action: PayloadAction<FileViewMode>
        ) {

            state.preferences.viewMode = action.payload;
        },

        setFileSortField(
            state,
            action: PayloadAction<FileSortField>
        ) {

            state.preferences.sortField = action.payload;
        },

        setFileSortDirection(
            state,
            action: PayloadAction<FileSortDirection>
        ) {

            state.preferences.sortDirection = action.payload;
        },

        toggleHiddenFiles(state) {

            state.preferences.showHiddenFiles =
                !state.preferences.showHiddenFiles;
        },

        toggleFoldersFirst(state) {

            state.preferences.foldersFirst =
                !state.preferences.foldersFirst;
        },

        toggleFileManagerSidebar(state) {

            state.preferences.showSidebar =
                !state.preferences.showSidebar;
        },

        toggleFileDetailsPanel(state) {

            state.preferences.showDetailsPanel =
                !state.preferences.showDetailsPanel;
        },

        updateFileManagerPreferences(
            state,
            action: PayloadAction<
                Partial<FileManagerPreferences>
            >
        ) {

            Object.assign(
                state.preferences,
                action.payload
            );
        },

        resetFileManagerPreferences(state) {

            state.preferences = {
                ...DEFAULT_FILE_MANAGER_PREFERENCES,
            };
        },

        // ====================================================
        // CLIPBOARD
        // ====================================================

        setFileClipboard(
            state,
            action: PayloadAction<FileClipboard>
        ) {

            state.clipboard = action.payload;
        },

        clearFileClipboard(state) {

            state.clipboard = null;
        },

        // ====================================================
        // BOOKMARKS
        // ====================================================

        addFileBookmark(
            state,
            action: PayloadAction<FileBookmark>
        ) {

            const exists = state.bookmarks.some(
                (bookmark) =>
                    bookmark.machineId ===
                    action.payload.machineId &&
                    bookmark.path === action.payload.path
            );

            if (!exists) {

                state.bookmarks.push(action.payload);
            }
        },

        removeFileBookmark(
            state,
            action: PayloadAction<string>
        ) {

            state.bookmarks = state.bookmarks.filter(
                (bookmark) =>
                    bookmark.id !== action.payload
            );
        },

        replaceFileBookmarks(
            state,
            action: PayloadAction<FileBookmark[]>
        ) {

            state.bookmarks = action.payload;
        },

        // ====================================================
        // TRANSFERS
        // ====================================================

        addFileTransfer(
            state,
            action: PayloadAction<FileTransferTask>
        ) {

            state.transfers.unshift(action.payload);

            state.transferPanelOpen = true;
        },

        updateFileTransfer(
            state,
            action: PayloadAction<{
                id: string;
                changes: Partial<Omit<FileTransferTask, "id">>;
            }>
        ) {

            const transfer = state.transfers.find(
                (item) => item.id === action.payload.id
            );

            if (transfer) {

                Object.assign(
                    transfer,
                    action.payload.changes
                );
            }
        },

        removeFileTransfer(
            state,
            action: PayloadAction<string>
        ) {

            state.transfers = state.transfers.filter(
                (transfer) =>
                    transfer.id !== action.payload
            );
        },

        clearCompletedFileTransfers(state) {

            state.transfers = state.transfers.filter(
                (transfer) =>
                    ![
                        "completed",
                        "failed",
                        "cancelled",
                    ].includes(transfer.status)
            );
        },

        setFileTransferPanelOpen(
            state,
            action: PayloadAction<boolean>
        ) {

            state.transferPanelOpen = action.payload;
        },

        // ====================================================
        // RESET
        // ====================================================

        resetFileManagerSession(state) {

            state.selectedMachineId = null;

            state.clipboard = null;

            state.transfers = [];

            state.transferPanelOpen = false;
        },
    },
});

// ============================================================
// ACTIONS
// ============================================================

export const {

    setSelectedFileMachine,

    setFileViewMode,
    setFileSortField,
    setFileSortDirection,

    toggleHiddenFiles,
    toggleFoldersFirst,
    toggleFileManagerSidebar,
    toggleFileDetailsPanel,

    updateFileManagerPreferences,
    resetFileManagerPreferences,

    setFileClipboard,
    clearFileClipboard,

    addFileBookmark,
    removeFileBookmark,
    replaceFileBookmarks,

    addFileTransfer,
    updateFileTransfer,
    removeFileTransfer,
    clearCompletedFileTransfers,
    setFileTransferPanelOpen,

    resetFileManagerSession,

} = fileManagerSlice.actions;

export default fileManagerSlice.reducer;