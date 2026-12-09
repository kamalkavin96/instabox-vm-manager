import type {
    ReactNode,
} from "react";

import {
    FilePlus,
    FolderPlus,
    Upload,
    ClipboardPaste,
    Copy,
    RefreshCw,
    ArrowUp,
    ArrowDown,
    Home,
    List,
    LayoutGrid,
    ArrowUpDown,
    Eye,
    Folder,
    PanelLeft,
    PanelRight,
    CheckSquare,
    Square,
    FolderOpen,
} from "lucide-react";

import {
    ContextMenu,
    ContextMenuTrigger,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuSeparator,
    ContextMenuLabel,
    ContextMenuShortcut,
    ContextMenuSub,
    ContextMenuSubTrigger,
    ContextMenuSubContent,
    ContextMenuCheckboxItem,
    ContextMenuRadioGroup,
    ContextMenuRadioItem,
} from "@/components/ui/context-menu";

import type {
    FileManagerPreferences,
    FileSortField,
    FileViewMode,
} from "../types/fileManager.types";

// ============================================================
// INTERFACES
// ============================================================

interface FileBackgroundContextMenuProps {

    children: ReactNode;

    currentPath: string;

    preferences: FileManagerPreferences;

    disabled?: boolean;

    canPaste: boolean;

    clipboardCount: number;

    canGoUp: boolean;

    hasEntries: boolean;

    hasSelection: boolean;

    refreshing?: boolean;

    onCreateFile: () => void;

    onCreateFolder: () => void;

    onUpload: () => void;

    onPaste: () => void;

    onCopyCurrentPath: () => void;

    onRefresh: () => void;

    onGoUp: () => void;

    onGoHome: () => void;

    onSelectAll: () => void;

    onClearSelection: () => void;

    onViewModeChange: (
        mode: FileViewMode
    ) => void;

    onSortFieldChange: (
        field: FileSortField
    ) => void;

    onToggleSortDirection: () => void;

    onToggleHiddenFiles: () => void;

    onToggleFoldersFirst: () => void;

    onToggleSidebar: () => void;

    onToggleDetailsPanel: () => void;
}

// ============================================================
// SORT OPTIONS
// ============================================================

const SORT_OPTIONS: {

    value: FileSortField;

    label: string;

}[] = [

    {
        value: "name",
        label: "Name",
    },

    {
        value: "size",
        label: "Size",
    },

    {
        value: "modifiedAt",
        label: "Date modified",
    },

    {
        value: "type",
        label: "Type",
    },

    {
        value: "permissions",
        label: "Permissions",
    },
];

// ============================================================
// BACKGROUND CONTEXT MENU
// ============================================================

export default function FileBackgroundContextMenu({

    children,

    currentPath,

    preferences,

    disabled = false,

    canPaste,

    clipboardCount,

    canGoUp,

    hasEntries,

    hasSelection,

    refreshing = false,

    onCreateFile,

    onCreateFolder,

    onUpload,

    onPaste,

    onCopyCurrentPath,

    onRefresh,

    onGoUp,

    onGoHome,

    onSelectAll,

    onClearSelection,

    onViewModeChange,

    onSortFieldChange,

    onToggleSortDirection,

    onToggleHiddenFiles,

    onToggleFoldersFirst,

    onToggleSidebar,

    onToggleDetailsPanel,

}: FileBackgroundContextMenuProps) {

    return (

        <ContextMenu>

            <ContextMenuTrigger
                asChild
                disabled={disabled}
            >

                {children}

            </ContextMenuTrigger>

            <ContextMenuContent
                className="w-64"
            >

                {/* =========================================
                    CURRENT DIRECTORY
                ========================================= */}

                <ContextMenuLabel
                    className="font-normal"
                >

                    <div className="flex items-center gap-2">

                        <FolderOpen className="
                            size-4 shrink-0
                            text-muted-foreground
                        " />

                        <div className="min-w-0">

                            <p className="text-xs font-medium">

                                Current directory

                            </p>

                            <p
                                title={currentPath}
                                className="
                                    truncate font-mono
                                    text-[10px]
                                    text-muted-foreground
                                "
                            >

                                {currentPath}

                            </p>

                        </div>

                    </div>

                </ContextMenuLabel>

                <ContextMenuSeparator />

                {/* =========================================
                    CREATE OPERATIONS
                ========================================= */}

                <ContextMenuSub>

                    <ContextMenuSubTrigger>

                        <FilePlus className="mr-2 size-4" />

                        New

                    </ContextMenuSubTrigger>

                    <ContextMenuSubContent className="w-52">

                        <ContextMenuItem
                            disabled={disabled}
                            onSelect={onCreateFile}
                        >

                            <FilePlus className="mr-2 size-4" />

                            File

                        </ContextMenuItem>

                        <ContextMenuItem
                            disabled={disabled}
                            onSelect={onCreateFolder}
                        >

                            <FolderPlus className="mr-2 size-4" />

                            Folder

                            <ContextMenuShortcut>

                                Ctrl+Shift+N

                            </ContextMenuShortcut>

                        </ContextMenuItem>

                    </ContextMenuSubContent>

                </ContextMenuSub>

                {/* =========================================
                    UPLOAD
                ========================================= */}

                <ContextMenuItem
                    disabled={disabled}
                    onSelect={onUpload}
                >

                    <Upload className="mr-2 size-4" />

                    Upload files

                </ContextMenuItem>

                <ContextMenuSeparator />

                {/* =========================================
                    CLIPBOARD
                ========================================= */}

                <ContextMenuItem
                    disabled={disabled || !canPaste}
                    onSelect={onPaste}
                >

                    <ClipboardPaste className="mr-2 size-4" />

                    {clipboardCount > 0

                        ? `Paste (${clipboardCount})`

                        : "Paste"}

                    <ContextMenuShortcut>

                        Ctrl+V

                    </ContextMenuShortcut>

                </ContextMenuItem>

                <ContextMenuItem
                    onSelect={onCopyCurrentPath}
                >

                    <Copy className="mr-2 size-4" />

                    Copy current path

                </ContextMenuItem>

                <ContextMenuSeparator />

                {/* =========================================
                    SELECTION
                ========================================= */}

                <ContextMenuItem
                    disabled={disabled || !hasEntries}
                    onSelect={onSelectAll}
                >

                    <CheckSquare className="mr-2 size-4" />

                    Select all

                    <ContextMenuShortcut>

                        Ctrl+A

                    </ContextMenuShortcut>

                </ContextMenuItem>

                <ContextMenuItem
                    disabled={!hasSelection}
                    onSelect={onClearSelection}
                >

                    <Square className="mr-2 size-4" />

                    Clear selection

                    <ContextMenuShortcut>

                        Esc

                    </ContextMenuShortcut>

                </ContextMenuItem>

                <ContextMenuSeparator />

                {/* =========================================
                    NAVIGATION
                ========================================= */}

                <ContextMenuItem
                    disabled={refreshing}
                    onSelect={onRefresh}
                >

                    <RefreshCw className="mr-2 size-4" />

                    Refresh

                    <ContextMenuShortcut>

                        F5

                    </ContextMenuShortcut>

                </ContextMenuItem>

                <ContextMenuItem
                    disabled={disabled || !canGoUp}
                    onSelect={onGoUp}
                >

                    <ArrowUp className="mr-2 size-4" />

                    Parent directory

                    <ContextMenuShortcut>

                        Alt+↑

                    </ContextMenuShortcut>

                </ContextMenuItem>

                <ContextMenuItem
                    disabled={disabled}
                    onSelect={onGoHome}
                >

                    <Home className="mr-2 size-4" />

                    Home directory

                </ContextMenuItem>

                <ContextMenuSeparator />

                {/* =========================================
                    SORTING
                ========================================= */}

                <ContextMenuSub>

                    <ContextMenuSubTrigger>

                        <ArrowUpDown className="mr-2 size-4" />

                        Sort by

                    </ContextMenuSubTrigger>

                    <ContextMenuSubContent className="w-52">

                        <ContextMenuRadioGroup
                            value={preferences.sortField}
                            onValueChange={(value) =>

                                onSortFieldChange(
                                    value as FileSortField
                                )
                            }
                        >

                            {SORT_OPTIONS.map((option) => (

                                <ContextMenuRadioItem
                                    key={option.value}
                                    value={option.value}
                                >

                                    {option.label}

                                </ContextMenuRadioItem>

                            ))}

                        </ContextMenuRadioGroup>

                        <ContextMenuSeparator />

                        <ContextMenuRadioGroup

                            value={
                                preferences.sortDirection
                            }

                            onValueChange={(value) => {

                                if (
                                    value !==
                                    preferences.sortDirection
                                ) {

                                    onToggleSortDirection();
                                }
                            }}
                        >

                            <ContextMenuRadioItem value="asc">

                                <ArrowUp className="mr-2 size-4" />

                                Ascending

                            </ContextMenuRadioItem>

                            <ContextMenuRadioItem value="desc">

                                <ArrowDown className="mr-2 size-4" />

                                Descending

                            </ContextMenuRadioItem>

                        </ContextMenuRadioGroup>

                        <ContextMenuSeparator />

                        <ContextMenuCheckboxItem
                            checked={preferences.foldersFirst}
                            onCheckedChange={
                                onToggleFoldersFirst
                            }
                        >

                            <Folder className="mr-2 size-4" />

                            Folders first

                        </ContextMenuCheckboxItem>

                    </ContextMenuSubContent>

                </ContextMenuSub>

                {/* =========================================
                    VIEW SETTINGS
                ========================================= */}

                <ContextMenuSub>

                    <ContextMenuSubTrigger>

                        {preferences.viewMode === "list" ? (

                            <List className="mr-2 size-4" />

                        ) : (

                            <LayoutGrid className="mr-2 size-4" />

                        )}

                        View

                    </ContextMenuSubTrigger>

                    <ContextMenuSubContent className="w-52">

                        <ContextMenuRadioGroup

                            value={
                                preferences.viewMode
                            }

                            onValueChange={(value) =>

                                onViewModeChange(
                                    value as FileViewMode
                                )
                            }
                        >

                            <ContextMenuRadioItem value="list">

                                <List className="mr-2 size-4" />

                                List view

                            </ContextMenuRadioItem>

                            <ContextMenuRadioItem value="grid">

                                <LayoutGrid className="mr-2 size-4" />

                                Grid view

                            </ContextMenuRadioItem>

                        </ContextMenuRadioGroup>

                        <ContextMenuSeparator />

                        <ContextMenuCheckboxItem
                            checked={
                                preferences.showHiddenFiles
                            }
                            onCheckedChange={
                                onToggleHiddenFiles
                            }
                        >

                            <Eye className="mr-2 size-4" />

                            Hidden files

                        </ContextMenuCheckboxItem>

                        <ContextMenuSeparator />

                        <ContextMenuCheckboxItem
                            checked={
                                preferences.showSidebar
                            }
                            onCheckedChange={
                                onToggleSidebar
                            }
                        >

                            <PanelLeft className="mr-2 size-4" />

                            Navigation pane

                        </ContextMenuCheckboxItem>

                        <ContextMenuCheckboxItem
                            checked={
                                preferences.showDetailsPanel
                            }
                            onCheckedChange={
                                onToggleDetailsPanel
                            }
                        >

                            <PanelRight className="mr-2 size-4" />

                            Details pane

                        </ContextMenuCheckboxItem>

                    </ContextMenuSubContent>

                </ContextMenuSub>

            </ContextMenuContent>

        </ContextMenu>
    );
}