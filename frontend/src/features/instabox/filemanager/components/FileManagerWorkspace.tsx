import {
    useEffect,
    useMemo,
    useRef,
    type ReactNode,
} from "react";

import { toast } from "sonner";

import {
    useAppDispatch,
    useAppSelector,
} from "@/store/hooks";

import {
    TooltipProvider,
} from "@/components/ui/tooltip";

// ============================================================
// COMPONENTS
// ============================================================

import FileManagerBreadcrumb from "./FileManagerBreadcrumb";
import FileManagerToolbar from "./FileManagerToolbar";
import FileManagerSidebar from "./FileManagerSidebar";
import FileManagerStatusBar from "./FileManagerStatusBar";
import FileDetailsPanel from "./FileDetailsPanel";
import FileContextMenu from "./FileContextMenu";
import FileBackgroundContextMenu from "./FileBackgroundContextMenu";
import FileOperationDialogs from "./FileOperationDialogs";

import FileListView from "./views/FileListView";
import FileGridView from "./views/FileGridView";
import FileEmptyState from "./views/FileEmptyState";

import FileDropOverlay from "./upload/FileDropOverlay";

// ============================================================
// HOOKS
// ============================================================

import { useFileNavigation } from "../hooks/useFileNavigation";
import { useFileSelection } from "../hooks/useFileSelection";
import { useFileFilters } from "../hooks/useFileFilters";
import { useFileClipboard } from "../hooks/useFileClipboard";
import { useFileOperations } from "../hooks/useFileOperations";
import { useFileKeyboardShortcuts } from "../hooks/useFileKeyboardShortcuts";
import { useFileTransfers } from "../hooks/useFileTransfers";
import { useFileDropzone } from "../hooks/useFileDropzone";

// ============================================================
// API
// ============================================================

import {
    useGetDirectoryQuery,
} from "../services/fileManagerApi";

// ============================================================
// REDUX
// ============================================================

import {
    setFileViewMode,
    setFileSortField,
    setFileSortDirection,
    toggleHiddenFiles,
    toggleFoldersFirst,
    toggleFileManagerSidebar,
    toggleFileDetailsPanel,
} from "../store/fileManagerSlice";

// ============================================================
// TYPES
// ============================================================

import type {
    FileEntry,
    FileSortField,
    FileViewMode,
} from "../types/fileManager.types";

// ============================================================
// UTILITIES
// ============================================================

import {
    getFileManagerError,
} from "../utils/fileManager.utils";

import {
    getLastDirectory,
    saveLastDirectory,
} from "../utils/fileNavigationStorage";

// ============================================================
// INTERFACES
// ============================================================

interface FileManagerWorkspaceProps {
    machineId: string;
    homePath: string;
    rootPath?: string;
    initialPath?: string;
    embedded?: boolean;
}

const EMPTY_ENTRIES: FileEntry[] = [];

// ============================================================
// FILE MANAGER WORKSPACE
// ============================================================

export default function FileManagerWorkspace({
    machineId,
    homePath,
    rootPath = "/",
    initialPath,
    embedded = false,
}: FileManagerWorkspaceProps) {

    // ========================================================
    // REDUX
    // ========================================================

    const dispatch = useAppDispatch();

    const preferences = useAppSelector(
        (state) => state.fileManager.preferences
    );

    // ========================================================
    // REFERENCES
    // ========================================================

    const containerRef = useRef<HTMLDivElement>(null);

    const searchRef = useRef<HTMLInputElement>(null);

    // ========================================================
    // NAVIGATION
    // ========================================================

    const navigation = useFileNavigation({

        initialPath:
            initialPath ||
            getLastDirectory(machineId) ||
            homePath,

        homePath,

        rootPath,
    });

    const currentPath = navigation.currentPath;

    // ========================================================
    // DIRECTORY API
    // ========================================================

    const directoryQuery = useGetDirectoryQuery(
        {
            machineId,
            path: currentPath,
        },
        {
            refetchOnMountOrArgChange: true,
            refetchOnFocus: false,
            refetchOnReconnect: true,
        }
    );

    const directory = directoryQuery.currentData;

    const entries = directory?.entries ?? EMPTY_ENTRIES;

    const existingNames = useMemo(
        () => entries.map((entry) => entry.name),
        [entries]
    );

    const directoryReady =
        Boolean(directory) &&
        !directoryQuery.isError;

    // ========================================================
    // REMEMBER LAST OPENED DIRECTORY
    // ========================================================

    useEffect(() => {

        if (
            directoryReady &&
            !directoryQuery.isFetching
        ) {

            saveLastDirectory(
                machineId,
                currentPath
            );
        }

    }, [
        machineId,
        currentPath,
        directoryReady,
        directoryQuery.isFetching,
    ]);

    // ========================================================
    // FILTERING
    // ========================================================

    const filters = useFileFilters(
        entries,
        preferences
    );

    // ========================================================
    // SELECTION
    // ========================================================

    const selection = useFileSelection(
        filters.filteredEntries
    );

    const selectedEntries = selection.selectedEntries;

    const singleEntry =
        selectedEntries.length === 1
            ? selectedEntries[0]
            : undefined;

    const { clearSelection } = selection;

    const { clearFilters } = filters;

    // Reset selection and filters on directory changes.

    useEffect(() => {

        clearSelection();

        clearFilters();

    }, [
        machineId,
        currentPath,
        clearSelection,
        clearFilters,
    ]);

    // Reset selection on filter changes.

    useEffect(() => {

        clearSelection();

    }, [
        filters.search,
        filters.typeFilter,
        preferences.showHiddenFiles,
        clearSelection,
    ]);

    // ========================================================
    // CLIPBOARD
    // ========================================================

    const clipboard = useFileClipboard(machineId);

    // ========================================================
    // TRANSFER MANAGER
    // ========================================================

    const transfers = useFileTransfers();

    // ========================================================
    // DOWNLOAD
    // ========================================================

    const downloadEntries = (
        items: FileEntry[]
    ): void => {

        const regularFiles = items.filter(
            (entry) => entry.type === "FILE"
        );

        if (!regularFiles.length) {

            toast.warning(
                "Only regular files can be downloaded"
            );

            return;
        }

        if (regularFiles.length !== items.length) {

            toast.warning(
                "Non-regular files will be skipped"
            );
        }

        transfers.downloadFiles(
            machineId,
            regularFiles
        );
    };

    const handleDownload = (
        entry: FileEntry
    ): void => {

        downloadEntries([entry]);
    };

    // ========================================================
    // FILE OPERATIONS
    // ========================================================

    const operations = useFileOperations({

        onNavigate: navigation.navigate,

        onDownload: handleDownload,
    });

    const busy =
        !directoryReady ||
        clipboard.isPasting ||
        Boolean(operations.dialog);

    // ========================================================
    // DRAG AND DROP
    // ========================================================

    const dropzone = useFileDropzone({

        machineId,

        currentPath,

        existingNames,

        disabled: busy,
    });

    // ========================================================
    // CREATE FILE
    // ========================================================

    const handleCreateFile = () => {

        if (busy) return;

        operations.createFile();
    };

    // ========================================================
    // CREATE FOLDER
    // ========================================================

    const handleCreateFolder = () => {

        if (busy) return;

        operations.createFolder();
    };

    // ========================================================
    // UPLOAD
    // ========================================================

    const handleUpload = () => {

        if (busy) return;

        operations.upload();
    };

    // ========================================================
    // DOWNLOAD SELECTED
    // ========================================================

    const handleDownloadSelected = () => {

        if (busy || !selectedEntries.length) return;

        downloadEntries(selectedEntries);
    };

    // ========================================================
    // OPEN
    // ========================================================

    const handleOpen = (entry: FileEntry) => {

        if (busy) return;

        operations.open(entry);
    };

    // ========================================================
    // EDIT
    // ========================================================

    const handleEdit = (entry: FileEntry) => {

        if (busy) return;

        operations.edit(entry);
    };

    // ========================================================
    // PREVIEW
    // ========================================================

    const handlePreview = (entry: FileEntry) => {

        if (busy) return;

        operations.preview(entry);
    };

    // ========================================================
    // REFRESH
    // ========================================================

    const handleRefresh = () => {

        if (directoryQuery.isFetching) return;

        void directoryQuery.refetch();
    };

    // ========================================================
    // COPY CURRENT PATH
    // ========================================================

    const handleCopyCurrentPath = async () => {

        try {

            await navigator.clipboard.writeText(
                currentPath
            );

            toast.success("Directory path copied");

        } catch {

            toast.error("Unable to copy directory path");
        }
    };

    // ========================================================
    // VIEW MODE
    // ========================================================

    const handleViewModeChange = (
        mode: FileViewMode
    ) => {

        dispatch(setFileViewMode(mode));
    };

    // ========================================================
    // SORTING
    // ========================================================

    const handleSortFieldChange = (
        field: FileSortField
    ) => {

        dispatch(setFileSortField(field));
    };

    const toggleSortDirection = () => {

        dispatch(
            setFileSortDirection(
                preferences.sortDirection === "asc"
                    ? "desc"
                    : "asc"
            )
        );
    };

    const handleSort = (
        field: FileSortField
    ) => {

        if (preferences.sortField === field) {

            toggleSortDirection();

            return;
        }

        dispatch(setFileSortField(field));

        dispatch(setFileSortDirection("asc"));
    };

    // ========================================================
    // VIEW PREFERENCES
    // ========================================================

    const handleToggleHiddenFiles = () => {

        dispatch(toggleHiddenFiles());
    };

    const handleToggleFoldersFirst = () => {

        dispatch(toggleFoldersFirst());
    };

    const handleToggleSidebar = () => {

        dispatch(toggleFileManagerSidebar());
    };

    const handleToggleDetailsPanel = () => {

        dispatch(toggleFileDetailsPanel());
    };

    // ========================================================
    // COPY
    // ========================================================

    const handleCopy = () => {

        if (busy || !selectedEntries.length) return;

        clipboard.copy(selectedEntries);
    };

    // ========================================================
    // CUT
    // ========================================================

    const handleCut = () => {

        if (busy || !selectedEntries.length) return;

        clipboard.cut(selectedEntries);
    };

    // ========================================================
    // PASTE
    // ========================================================

    const handlePaste = async () => {

        if (busy || !clipboard.canPaste) return;

        await clipboard.paste(currentPath);
    };

    // ========================================================
    // RENAME
    // ========================================================

    const handleRename = () => {

        if (busy || !singleEntry) return;

        operations.rename(singleEntry);
    };

    // ========================================================
    // DELETE
    // ========================================================

    const handleDelete = () => {

        if (busy || !selectedEntries.length) return;

        operations.remove(selectedEntries);
    };

    // ========================================================
    // DUPLICATE
    // ========================================================

    const handleDuplicate = () => {

        if (busy || !singleEntry) return;

        operations.duplicate(singleEntry);
    };

    // ========================================================
    // PROPERTIES
    // ========================================================

    const handleProperties = () => {

        if (busy || !singleEntry) return;

        operations.properties(singleEntry);
    };

    // ========================================================
    // PERMISSIONS
    // ========================================================

    const handlePermissions = () => {

        if (busy || !selectedEntries.length) return;

        operations.permissions(selectedEntries);
    };

    // ========================================================
    // KEYBOARD SHORTCUTS
    // ========================================================

    useFileKeyboardShortcuts({

        containerRef,

        enabled: !busy,

        onCopy: handleCopy,

        onCut: handleCut,

        onPaste: () => {
            void handlePaste();
        },

        onDelete: handleDelete,

        onRename: handleRename,

        onSelectAll: selection.selectAll,

        onClearSelection: selection.clearSelection,

        onRefresh: handleRefresh,

        onOpen: () => {

            if (singleEntry) {
                handleOpen(singleEntry);
            }
        },

        onGoBack: navigation.goBack,

        onGoForward: navigation.goForward,

        onGoUp: navigation.goUp,

        onSearch: () => {
            searchRef.current?.focus();
        },

        onNewFolder: handleCreateFolder,
    });

    // ========================================================
    // CONTEXT MENU SELECTION
    // ========================================================

    const getContextEntries = (
        entry: FileEntry
    ): FileEntry[] => {

        if (
            selection.selectedPaths.has(entry.path) &&
            selectedEntries.length > 1
        ) {

            return selectedEntries;
        }

        return [entry];
    };

    // ========================================================
    // FILE CONTEXT MENU
    // ========================================================

    const renderContextMenu = (
        entry: FileEntry,
        children: ReactNode
    ) => {

        return (

            <FileContextMenu

                entry={entry}

                canPaste={clipboard.canPaste}

                disabled={busy}

                onOpen={() => {
                    handleOpen(entry);
                }}

                onEdit={() => {
                    handleEdit(entry);
                }}

                onPreview={() => {
                    handlePreview(entry);
                }}

                onDownload={() => {

                    if (busy) return;

                    downloadEntries(
                        getContextEntries(entry)
                    );
                }}

                onCut={() => {

                    if (busy) return;

                    clipboard.cut(
                        getContextEntries(entry)
                    );
                }}

                onCopy={() => {

                    if (busy) return;

                    clipboard.copy(
                        getContextEntries(entry)
                    );
                }}

                onPaste={() => {

                    if (
                        busy ||
                        !clipboard.canPaste ||
                        entry.type !== "DIRECTORY"
                    ) return;

                    void clipboard.paste(entry.path);
                }}

                onRename={() => {

                    if (busy) return;

                    operations.rename(entry);
                }}

                onDuplicate={() => {

                    if (busy) return;

                    operations.duplicate(entry);
                }}

                onDelete={() => {

                    if (busy) return;

                    operations.remove(
                        getContextEntries(entry)
                    );
                }}

                onPermissions={() => {

                    if (busy) return;

                    operations.permissions(
                        getContextEntries(entry)
                    );
                }}

                onProperties={() => {

                    if (busy) return;

                    operations.properties(entry);
                }}

                onCopyPath={() => {

                    void operations.copyPath(entry);
                }}
            >

                {children}

            </FileContextMenu>
        );
    };

    // ========================================================
    // DIRECTORY CONTENT
    // ========================================================

    const renderDirectoryContent = () => {

        // Loading state.

        if (
            !directory &&
            directoryQuery.isFetching
        ) {

            return (
                <FileEmptyState type="loading" />
            );
        }

        // Error state.

        if (directoryQuery.isError) {

            return (

                <FileEmptyState

                    type="error"

                    message={getFileManagerError(
                        directoryQuery.error,
                        "Unable to load directory"
                    )}

                    onRetry={handleRefresh}
                />
            );
        }

        // Initial state.

        if (!directory) {

            return (
                <FileEmptyState type="loading" />
            );
        }

        // Empty directory.

        if (!entries.length) {

            return (

                <FileEmptyState

                    type="empty"

                    onCreateFolder={handleCreateFolder}

                    onUpload={handleUpload}
                />
            );
        }

        // No matching files.

        if (!filters.filteredEntries.length) {

            return (

                <FileEmptyState

                    type="search"

                    onClearSearch={() => {

                        filters.clearFilters();

                        if (
                            !preferences.showHiddenFiles &&
                            entries.every(
                                (entry) => entry.hidden
                            )
                        ) {

                            handleToggleHiddenFiles();
                        }
                    }}
                />
            );
        }

        // Grid view.

        if (preferences.viewMode === "grid") {

            return (

                <FileGridView

                    entries={filters.filteredEntries}

                    selectedPaths={selection.selectedPaths}

                    isCut={clipboard.isCut}

                    onSelect={selection.select}

                    onToggle={selection.toggle}

                    onOpen={handleOpen}

                    renderContextMenu={renderContextMenu}
                />
            );
        }

        // List view.

        return (

            <FileListView

                entries={filters.filteredEntries}

                selectedPaths={selection.selectedPaths}

                allSelected={selection.allSelected}

                partiallySelected={
                    selection.partiallySelected
                }

                sortField={preferences.sortField}

                sortDirection={preferences.sortDirection}

                isCut={clipboard.isCut}

                onSelect={selection.select}

                onToggle={selection.toggle}

                onToggleAll={selection.toggleAll}

                onOpen={handleOpen}

                onSort={handleSort}

                onProperties={(entry) => {

                    if (busy) return;

                    operations.properties(entry);
                }}

                renderContextMenu={renderContextMenu}
            />
        );
    };

    // ========================================================
    // WORKSPACE UI
    // ========================================================

    return (

        <TooltipProvider delayDuration={300}>

            <div

                ref={containerRef}

                tabIndex={0}

                aria-label="File manager workspace"

                className={[

                    "flex min-h-0 min-w-0 flex-1 flex-col",

                    "overflow-hidden bg-background outline-none",

                    embedded ? "" : "rounded-b-lg",

                ].join(" ")}
            >

                {/* =========================================
                    BREADCRUMB NAVIGATION
                ========================================= */}

                <FileManagerBreadcrumb

                    currentPath={currentPath}

                    breadcrumbs={navigation.breadcrumbs}

                    canGoBack={navigation.canGoBack}

                    canGoForward={navigation.canGoForward}

                    canGoUp={navigation.canGoUp}

                    refreshing={directoryQuery.isFetching}

                    search={filters.search}

                    searchRef={searchRef}

                    onSearchChange={filters.setSearch}

                    onNavigate={navigation.navigate}

                    onBack={navigation.goBack}

                    onForward={navigation.goForward}

                    onUp={navigation.goUp}

                    onHome={navigation.goHome}

                    onRefresh={handleRefresh}
                />

                {/* =========================================
                    TOOLBAR
                ========================================= */}

                <FileManagerToolbar

                    selectedEntries={selectedEntries}

                    preferences={preferences}

                    typeFilter={filters.typeFilter}

                    canPaste={clipboard.canPaste}

                    clipboardCount={clipboard.clipboardCount}

                    busy={busy}

                    onCreateFile={handleCreateFile}

                    onCreateFolder={handleCreateFolder}

                    onUpload={handleUpload}

                    onDownload={handleDownloadSelected}

                    onCut={handleCut}

                    onCopy={handleCopy}

                    onPaste={() => {
                        void handlePaste();
                    }}

                    onRename={handleRename}

                    onDelete={handleDelete}

                    onDuplicate={handleDuplicate}

                    onProperties={handleProperties}

                    onPermissions={handlePermissions}

                    onViewModeChange={handleViewModeChange}

                    onSortFieldChange={handleSortFieldChange}

                    onToggleSortDirection={toggleSortDirection}

                    onToggleHiddenFiles={handleToggleHiddenFiles}

                    onToggleFoldersFirst={handleToggleFoldersFirst}

                    onToggleSidebar={handleToggleSidebar}

                    onToggleDetailsPanel={handleToggleDetailsPanel}

                    onTypeFilterChange={filters.setTypeFilter}
                />

                {/* =========================================
                    MAIN WORKSPACE
                ========================================= */}

                <div className="
                    flex min-h-0 min-w-0
                    flex-1 overflow-hidden
                ">

                    {/* =====================================
                        NAVIGATION SIDEBAR
                    ===================================== */}

                    {preferences.showSidebar && (

                        <div className="
                            hidden min-h-0
                            shrink-0 md:flex
                        ">

                            <FileManagerSidebar

                                machineId={machineId}

                                currentPath={currentPath}

                                homePath={homePath}

                                rootPath={rootPath}

                                onNavigate={navigation.navigate}

                                onCollapse={handleToggleSidebar}
                            />

                        </div>
                    )}

                    {/* =====================================
                        BACKGROUND CONTEXT MENU
                    ===================================== */}

                    <FileBackgroundContextMenu

                        currentPath={currentPath}

                        preferences={preferences}

                        disabled={busy}

                        canPaste={clipboard.canPaste}

                        clipboardCount={clipboard.clipboardCount}

                        canGoUp={navigation.canGoUp}

                        hasEntries={
                            filters.filteredEntries.length > 0
                        }

                        hasSelection={
                            selectedEntries.length > 0
                        }

                        refreshing={directoryQuery.isFetching}

                        onCreateFile={handleCreateFile}

                        onCreateFolder={handleCreateFolder}

                        onUpload={handleUpload}

                        onPaste={() => {
                            void handlePaste();
                        }}

                        onCopyCurrentPath={() => {
                            void handleCopyCurrentPath();
                        }}

                        onRefresh={handleRefresh}

                        onGoUp={navigation.goUp}

                        onGoHome={navigation.goHome}

                        onSelectAll={selection.selectAll}

                        onClearSelection={selection.clearSelection}

                        onViewModeChange={handleViewModeChange}

                        onSortFieldChange={handleSortFieldChange}

                        onToggleSortDirection={toggleSortDirection}

                        onToggleHiddenFiles={handleToggleHiddenFiles}

                        onToggleFoldersFirst={handleToggleFoldersFirst}

                        onToggleSidebar={handleToggleSidebar}

                        onToggleDetailsPanel={handleToggleDetailsPanel}
                    >

                        {/* =================================
                            DIRECTORY DROPZONE
                        ================================= */}

                        <main

                            {...dropzone.getRootProps({

                                className: [

                                    "relative flex min-h-0",

                                    "min-w-0 flex-1 flex-col",

                                    "overflow-hidden",

                                ].join(" "),
                            })}
                        >

                            <input
                                {...dropzone.getInputProps()}
                            />

                            {renderDirectoryContent()}

                            <FileDropOverlay

                                active={dropzone.isDragActive}

                                rejected={dropzone.isDragReject}

                                currentPath={currentPath}
                            />

                        </main>

                    </FileBackgroundContextMenu>

                    {/* =====================================
                        DETAILS PANEL
                    ===================================== */}

                    {preferences.showDetailsPanel && (

                        <div className="
                            hidden min-h-0
                            shrink-0 xl:flex
                        ">

                            <FileDetailsPanel

                                selectedEntries={selectedEntries}

                                currentPath={currentPath}

                                onClose={handleToggleDetailsPanel}

                                onCopyPath={(entry) => {

                                    void operations.copyPath(entry);
                                }}

                                onDownload={(entry) => {

                                    if (busy) return;

                                    handleDownload(entry);
                                }}

                                onEdit={handleEdit}

                                onPreview={handlePreview}

                                onProperties={(entry) => {

                                    if (busy) return;

                                    operations.properties(entry);
                                }}

                                onPermissions={(items) => {

                                    if (busy) return;

                                    operations.permissions(items);
                                }}
                            />

                        </div>
                    )}

                </div>

                {/* =========================================
                    STATUS BAR
                ========================================= */}

                <FileManagerStatusBar

                    totalEntries={
                        directory?.totalEntries ?? 0
                    }

                    visibleEntries={
                        filters.filteredEntries.length
                    }

                    directoryCount={
                        directory?.directoryCount ?? 0
                    }

                    fileCount={
                        directory?.fileCount ?? 0
                    }

                    selectedEntries={selectedEntries}

                    clipboardCount={clipboard.clipboardCount}

                    connected={directoryReady}

                    refreshing={directoryQuery.isFetching}
                />

                {/* =========================================
                    OPERATION DIALOGS
                ========================================= */}

                <FileOperationDialogs

                    dialog={operations.dialog}

                    machineId={machineId}

                    currentPath={currentPath}

                    existingNames={existingNames}

                    onClose={operations.closeDialog}

                    onDeleted={selection.clearSelection}
                />

            </div>

        </TooltipProvider>
    );
}