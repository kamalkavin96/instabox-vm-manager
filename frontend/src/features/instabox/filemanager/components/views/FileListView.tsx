import {
    useRef,
    type ReactNode,
    type MouseEvent,
} from "react";

import {
    ArrowUp,
    ArrowDown,
    MoreHorizontal,
} from "lucide-react";

import { useVirtualizer } from "@tanstack/react-virtual";

import { Checkbox } from "@/components/ui/checkbox";

import { cn } from "@/lib/utils";

import FileIcon from "../FileIcon";

import type {
    FileEntry,
    FileSortField,
    FileSortDirection,
} from "../../types/fileManager.types";

import {
    formatFileSize,
    formatFileDate,
} from "../../utils/fileManager.utils";

interface FileListViewProps {

    entries: FileEntry[];

    selectedPaths: Set<string>;

    allSelected: boolean;

    partiallySelected: boolean;

    sortField: FileSortField;

    sortDirection: FileSortDirection;

    isCut: (path: string) => boolean;

    onSelect: (
        entry: FileEntry,
        event: MouseEvent
    ) => void;

    onToggle: (path: string) => void;

    onToggleAll: () => void;

    onOpen: (entry: FileEntry) => void;

    onSort: (field: FileSortField) => void;

    onProperties: (entry: FileEntry) => void;

    renderContextMenu: (
        entry: FileEntry,
        children: ReactNode
    ) => ReactNode;
}

const GRID_COLUMNS =
    "grid-cols-[36px_minmax(180px,1fr)_100px_160px_100px_90px_36px]";

const ROW_HEIGHT = 40;

export default function FileListView({
    entries,
    selectedPaths,
    allSelected,
    partiallySelected,
    sortField,
    sortDirection,
    isCut,
    onSelect,
    onToggle,
    onToggleAll,
    onOpen,
    onSort,
    onProperties,
    renderContextMenu,
}: FileListViewProps) {

    const scrollRef = useRef<HTMLDivElement>(null);

    const virtualizer = useVirtualizer({

        count: entries.length,

        getScrollElement: () => scrollRef.current,

        estimateSize: () => ROW_HEIGHT,

        getItemKey: (index) => entries[index].path,

        overscan: 12,
    });

    const renderSortHeader = (
        label: string,
        field: FileSortField
    ) => {

        const active = sortField === field;

        const Icon =
            sortDirection === "asc"
                ? ArrowUp
                : ArrowDown;

        return (
            <button
                type="button"
                onClick={() => onSort(field)}
                className="flex h-full items-center gap-1.5 px-2 text-left text-xs font-medium hover:text-foreground"
            >
                {label}

                {active && (
                    <Icon className="size-3 text-primary" />
                )}
            </button>
        );
    };

    return (
        <div
            ref={scrollRef}
            className="min-h-0 flex-1 overflow-auto"
            role="table"
            aria-label="Directory files"
            aria-rowcount={entries.length + 1}
        >
            <div className="min-w-[740px]">

                {/* Sticky header */}

                <div
                    role="row"
                    className={cn(
                        "sticky top-0 z-10 grid h-9 items-center border-b bg-muted",
                        "text-muted-foreground",
                        GRID_COLUMNS
                    )}
                >
                    <div
                        role="columnheader"
                        className="flex justify-center"
                    >
                        <Checkbox
                            aria-label="Select all files"
                            checked={
                                allSelected
                                    ? true
                                    : partiallySelected
                                        ? "indeterminate"
                                        : false
                            }
                            onCheckedChange={onToggleAll}
                        />
                    </div>

                    <div
                        role="columnheader"
                        aria-sort={
                            sortField === "name"
                                ? sortDirection === "asc"
                                    ? "ascending"
                                    : "descending"
                                : "none"
                        }
                    >
                        {renderSortHeader("Name", "name")}
                    </div>

                    <div role="columnheader">
                        {renderSortHeader("Size", "size")}
                    </div>

                    <div role="columnheader">
                        {renderSortHeader(
                            "Date modified",
                            "modifiedAt"
                        )}
                    </div>

                    <div role="columnheader">
                        {renderSortHeader("Type", "type")}
                    </div>

                    <div role="columnheader">
                        {renderSortHeader(
                            "Permissions",
                            "permissions"
                        )}
                    </div>

                    <div role="columnheader" />

                </div>

                {/* Virtualized file rows */}

                <div
                    role="rowgroup"
                    className="relative"
                    style={{
                        height: virtualizer.getTotalSize(),
                    }}
                >
                    {virtualizer.getVirtualItems().map((row) => {

                        const entry = entries[row.index];

                        const selected =
                            selectedPaths.has(entry.path);

                        const cut = isCut(entry.path);

                        return (
                            <div
                                key={entry.path}
                                className="absolute left-0 top-0 w-full"
                                style={{
                                    height: row.size,
                                    transform:
                                        `translateY(${row.start}px)`,
                                }}
                            >
                                {renderContextMenu(
                                    entry,

                                    <div
                                        role="row"
                                        aria-rowindex={row.index + 2}
                                        aria-selected={selected}
                                        tabIndex={0}
                                        onClick={(event) =>
                                            onSelect(entry, event)
                                        }
                                        onDoubleClick={() =>
                                            onOpen(entry)
                                        }
                                        onKeyDown={(event) => {

                                            if (event.target !== event.currentTarget) {
                                                return;
                                            }

                                            if (event.key === "Enter") {
                                                event.preventDefault();
                                                event.stopPropagation();
                                                onOpen(entry);
                                            }

                                            if (event.key === " ") {
                                                event.preventDefault();
                                                onToggle(entry.path);
                                            }
                                        }}
                                        className={cn(
                                            "group grid h-10 cursor-default select-none items-center",
                                            "border-b border-border/40 text-xs",
                                            "outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
                                            GRID_COLUMNS,
                                            selected
                                                ? "bg-primary/10"
                                                : "hover:bg-muted/50",
                                            cut && "opacity-40"
                                        )}
                                    >

                                        <div
                                            role="cell"
                                            className="flex justify-center"
                                            onClick={(event) =>
                                                event.stopPropagation()
                                            }
                                        >
                                            <Checkbox
                                                aria-label={`Select ${entry.name}`}
                                                checked={selected}
                                                onCheckedChange={() =>
                                                    onToggle(entry.path)
                                                }
                                            />
                                        </div>

                                        <div
                                            role="cell"
                                            className="flex min-w-0 items-center gap-2 px-2"
                                        >
                                            <FileIcon
                                                entry={entry}
                                                size="md"
                                            />

                                            <span
                                                title={entry.name}
                                                className={cn(
                                                    "truncate",
                                                    entry.type === "DIRECTORY" &&
                                                        "font-medium",
                                                    entry.hidden &&
                                                        "text-muted-foreground"
                                                )}
                                            >
                                                {entry.name}
                                            </span>
                                        </div>

                                        <div
                                            role="cell"
                                            className="px-2 tabular-nums text-muted-foreground"
                                        >
                                            {entry.type === "DIRECTORY"
                                                ? "—"
                                                : formatFileSize(entry.size)}
                                        </div>

                                        <div
                                            role="cell"
                                            className="truncate px-2 text-muted-foreground"
                                        >
                                            {formatFileDate(
                                                entry.modifiedAt
                                            )}
                                        </div>

                                        <div
                                            role="cell"
                                            className="truncate px-2 text-muted-foreground"
                                        >
                                            {entry.type === "DIRECTORY"
                                                ? "Folder"
                                                : entry.type === "SYMBOLIC_LINK"
                                                    ? "Link"
                                                    : entry.extension
                                                        ? entry.extension.toUpperCase()
                                                        : "File"}
                                        </div>

                                        <div
                                            role="cell"
                                            className="px-2"
                                        >
                                            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                                                {entry.permissions}
                                            </span>
                                        </div>

                                        <div
                                            role="cell"
                                            className="flex justify-center"
                                        >
                                            <button
                                                type="button"
                                                aria-label={`Properties of ${entry.name}`}
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    onProperties(entry);
                                                }}
                                                className="rounded p-1 text-muted-foreground opacity-0 hover:bg-background focus-visible:opacity-100 group-hover:opacity-100"
                                            >
                                                <MoreHorizontal className="size-4" />
                                            </button>
                                        </div>

                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

            </div>
        </div>
    );
}