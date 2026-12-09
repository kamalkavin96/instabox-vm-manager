import {
    FilePlus,
    FolderPlus,
    Upload,
    Download,
    Scissors,
    Copy,
    ClipboardPaste,
    Pencil,
    Trash2,
    CopyPlus,
    Info,
    Shield,
    List,
    LayoutGrid,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    Filter,
    Eye,
    PanelLeft,
    PanelRight,
    ChevronDown,
    Folder,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuCheckboxItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";

import FileManagerButton from "./FileManagerButton";

import type {
    FileEntry,
    FileManagerPreferences,
    FileViewMode,
    FileSortField,
} from "../types/fileManager.types";

import type {
    FileTypeFilter,
} from "../hooks/useFileFilters";

interface FileManagerToolbarProps {
    selectedEntries: FileEntry[];
    preferences: FileManagerPreferences;
    typeFilter: FileTypeFilter;

    canPaste: boolean;
    clipboardCount: number;
    busy?: boolean;

    onCreateFile: () => void;
    onCreateFolder: () => void;
    onUpload: () => void;
    onDownload: () => void;

    onCut: () => void;
    onCopy: () => void;
    onPaste: () => void;

    onRename: () => void;
    onDelete: () => void;
    onDuplicate: () => void;
    onProperties: () => void;
    onPermissions: () => void;

    onViewModeChange: (mode: FileViewMode) => void;
    onSortFieldChange: (field: FileSortField) => void;
    onToggleSortDirection: () => void;

    onToggleHiddenFiles: () => void;
    onToggleFoldersFirst: () => void;
    onToggleSidebar: () => void;
    onToggleDetailsPanel: () => void;

    onTypeFilterChange: (type: FileTypeFilter) => void;
}

const SORT_OPTIONS: {
    value: FileSortField;
    label: string;
}[] = [
    { value: "name", label: "Name" },
    { value: "size", label: "Size" },
    { value: "modifiedAt", label: "Date modified" },
    { value: "type", label: "Type" },
    { value: "permissions", label: "Permissions" },
];

const FILTER_OPTIONS: {
    value: FileTypeFilter;
    label: string;
}[] = [
    { value: "ALL", label: "All items" },
    { value: "FILE", label: "Files" },
    { value: "DIRECTORY", label: "Folders" },
    { value: "SYMBOLIC_LINK", label: "Symbolic links" },
    { value: "OTHER", label: "Other" },
];

export default function FileManagerToolbar({
    selectedEntries,
    preferences,
    typeFilter,
    canPaste,
    clipboardCount,
    busy = false,
    onCreateFile,
    onCreateFolder,
    onUpload,
    onDownload,
    onCut,
    onCopy,
    onPaste,
    onRename,
    onDelete,
    onDuplicate,
    onProperties,
    onPermissions,
    onViewModeChange,
    onSortFieldChange,
    onToggleSortDirection,
    onToggleHiddenFiles,
    onToggleFoldersFirst,
    onToggleSidebar,
    onToggleDetailsPanel,
    onTypeFilterChange,
}: FileManagerToolbarProps) {

    const selectionCount = selectedEntries.length;

    const hasSelection = selectionCount > 0;

    const singleEntry =
        selectionCount === 1
            ? selectedEntries[0]
            : undefined;

    const canDownload =
        hasSelection &&
        selectedEntries.every(
            (entry) => entry.type === "FILE"
        );

    const canDuplicate =
        singleEntry?.type === "FILE" ||
        singleEntry?.type === "DIRECTORY";

    const canChangePermissions =
        hasSelection &&
        selectedEntries.every(
            (entry) => entry.type !== "SYMBOLIC_LINK"
        );

    const canCopy =
        hasSelection &&
        selectedEntries.every(
            (entry) =>
                entry.type === "FILE" ||
                entry.type === "DIRECTORY"
        );

    return (
        <div className="flex min-w-0 flex-wrap items-center gap-1 border-b bg-background px-2 py-1.5">

            {/* Create operations */}

            <FileManagerButton
                icon={FilePlus}
                label="New file"
                disabled={busy}
                onClick={onCreateFile}
            />

            <FileManagerButton
                icon={FolderPlus}
                label="New folder"
                shortcut="Ctrl+Shift+N"
                disabled={busy}
                onClick={onCreateFolder}
            />

            <Separator
                orientation="vertical"
                className="mx-1 h-5"
            />

            {/* Transfer operations */}

            <FileManagerButton
                icon={Upload}
                label="Upload"
                disabled={busy}
                onClick={onUpload}
            />

            <FileManagerButton
                icon={Download}
                label={
                    selectionCount > 1
                        ? `Download (${selectionCount})`
                        : "Download"
                }
                disabled={busy || !canDownload}
                onClick={onDownload}
            />

            <Separator
                orientation="vertical"
                className="mx-1 h-5"
            />

            {/* Clipboard operations */}

            <FileManagerButton
                icon={Scissors}
                label="Cut"
                shortcut="Ctrl+X"
                iconOnly
                disabled={busy || !hasSelection}
                onClick={onCut}
            />

            <FileManagerButton
                icon={Copy}
                label="Copy"
                shortcut="Ctrl+C"
                iconOnly
                disabled={busy || !canCopy}
                onClick={onCopy}
            />

            <FileManagerButton
                icon={ClipboardPaste}
                label={
                    clipboardCount > 0
                        ? `Paste (${clipboardCount})`
                        : "Paste"
                }
                shortcut="Ctrl+V"
                disabled={busy || !canPaste}
                onClick={onPaste}
            />

            <Separator
                orientation="vertical"
                className="mx-1 h-5"
            />

            {/* File operations */}

            <FileManagerButton
                icon={Pencil}
                label="Rename"
                shortcut="F2"
                iconOnly
                disabled={busy || !singleEntry}
                onClick={onRename}
            />

            <FileManagerButton
                icon={CopyPlus}
                label="Duplicate"
                iconOnly
                disabled={busy || !canDuplicate}
                onClick={onDuplicate}
            />

            <FileManagerButton
                icon={Trash2}
                label="Delete"
                shortcut="Delete"
                iconOnly
                destructive
                disabled={busy || !hasSelection}
                onClick={onDelete}
            />

            <FileManagerButton
                icon={Shield}
                label="Permissions"
                iconOnly
                disabled={busy || !canChangePermissions}
                onClick={onPermissions}
            />

            <FileManagerButton
                icon={Info}
                label="Properties"
                iconOnly
                disabled={busy || !singleEntry}
                onClick={onProperties}
            />

            <div className="flex-1" />

            {/* Selection information */}

            {hasSelection && (
                <span className="hidden px-2 text-xs text-muted-foreground lg:inline">
                    {selectionCount} selected
                </span>
            )}

            {/* Sorting */}

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5"
                    >
                        <ArrowUpDown className="size-3.5" />
                        <span className="hidden sm:inline">
                            Sort
                        </span>
                        <ChevronDown className="size-3" />
                    </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                    align="end"
                    className="w-48"
                >
                    <DropdownMenuLabel>
                        Sort by
                    </DropdownMenuLabel>

                    <DropdownMenuRadioGroup
                        value={preferences.sortField}
                        onValueChange={(value) =>
                            onSortFieldChange(
                                value as FileSortField
                            )
                        }
                    >
                        {SORT_OPTIONS.map((option) => (
                            <DropdownMenuRadioItem
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </DropdownMenuRadioItem>
                        ))}
                    </DropdownMenuRadioGroup>

                    <DropdownMenuSeparator />

                    <DropdownMenuCheckboxItem
                        checked={
                            preferences.sortDirection === "asc"
                        }
                        onCheckedChange={(checked) => {
                            if (
                                checked &&
                                preferences.sortDirection !== "asc"
                            ) {
                                onToggleSortDirection();
                            }
                        }}
                    >
                        <ArrowUp className="mr-2 size-3.5" />
                        Ascending
                    </DropdownMenuCheckboxItem>

                    <DropdownMenuCheckboxItem
                        checked={
                            preferences.sortDirection === "desc"
                        }
                        onCheckedChange={(checked) => {
                            if (
                                checked &&
                                preferences.sortDirection !== "desc"
                            ) {
                                onToggleSortDirection();
                            }
                        }}
                    >
                        <ArrowDown className="mr-2 size-3.5" />
                        Descending
                    </DropdownMenuCheckboxItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuCheckboxItem
                        checked={preferences.foldersFirst}
                        onCheckedChange={onToggleFoldersFirst}
                    >
                        <Folder className="mr-2 size-3.5" />
                        Folders first
                    </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* File type filter */}

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant={
                            typeFilter === "ALL"
                                ? "ghost"
                                : "secondary"
                        }
                        size="sm"
                        className="h-8 gap-1.5"
                    >
                        <Filter className="size-3.5" />
                        <span className="hidden sm:inline">
                            Filter
                        </span>
                        <ChevronDown className="size-3" />
                    </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                    align="end"
                    className="w-44"
                >
                    <DropdownMenuLabel>
                        File type
                    </DropdownMenuLabel>

                    <DropdownMenuRadioGroup
                        value={typeFilter}
                        onValueChange={(value) =>
                            onTypeFilterChange(
                                value as FileTypeFilter
                            )
                        }
                    >
                        {FILTER_OPTIONS.map((option) => (
                            <DropdownMenuRadioItem
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </DropdownMenuRadioItem>
                        ))}
                    </DropdownMenuRadioGroup>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* View settings */}

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5"
                    >
                        {preferences.viewMode === "list" ? (
                            <List className="size-4" />
                        ) : (
                            <LayoutGrid className="size-4" />
                        )}

                        <span className="hidden sm:inline">
                            View
                        </span>

                        <ChevronDown className="size-3" />
                    </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                    align="end"
                    className="w-52"
                >
                    <DropdownMenuLabel>
                        Layout
                    </DropdownMenuLabel>

                    <DropdownMenuRadioGroup
                        value={preferences.viewMode}
                        onValueChange={(value) =>
                            onViewModeChange(
                                value as FileViewMode
                            )
                        }
                    >
                        <DropdownMenuRadioItem value="list">
                            <List className="mr-2 size-4" />
                            List view
                        </DropdownMenuRadioItem>

                        <DropdownMenuRadioItem value="grid">
                            <LayoutGrid className="mr-2 size-4" />
                            Grid view
                        </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>

                    <DropdownMenuSeparator />

                    <DropdownMenuCheckboxItem
                        checked={preferences.showHiddenFiles}
                        onCheckedChange={onToggleHiddenFiles}
                    >
                        <Eye className="mr-2 size-4" />
                        Hidden files
                    </DropdownMenuCheckboxItem>

                    <DropdownMenuCheckboxItem
                        checked={preferences.showSidebar}
                        onCheckedChange={onToggleSidebar}
                    >
                        <PanelLeft className="mr-2 size-4" />
                        Navigation pane
                    </DropdownMenuCheckboxItem>

                    <DropdownMenuCheckboxItem
                        checked={preferences.showDetailsPanel}
                        onCheckedChange={onToggleDetailsPanel}
                    >
                        <PanelRight className="mr-2 size-4" />
                        Details pane
                    </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <Separator
                orientation="vertical"
                className="mx-1 h-5"
            />

            {/* Quick view controls */}

            <FileManagerButton
                icon={List}
                label="List view"
                iconOnly
                active={preferences.viewMode === "list"}
                onClick={() => onViewModeChange("list")}
            />

            <FileManagerButton
                icon={LayoutGrid}
                label="Grid view"
                iconOnly
                active={preferences.viewMode === "grid"}
                onClick={() => onViewModeChange("grid")}
            />

        </div>
    );
}