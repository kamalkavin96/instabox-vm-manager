import type {
    MouseEvent,
    ReactNode,
} from "react";

import { Checkbox } from "@/components/ui/checkbox";

import { cn } from "@/lib/utils";

import FileIcon from "../FileIcon";

import type {
    FileEntry,
} from "../../types/fileManager.types";

import {
    formatFileSize,
} from "../../utils/fileManager.utils";

interface FileGridViewProps {

    entries: FileEntry[];

    selectedPaths: Set<string>;

    isCut: (path: string) => boolean;

    onSelect: (
        entry: FileEntry,
        event: MouseEvent
    ) => void;

    onToggle: (path: string) => void;

    onOpen: (entry: FileEntry) => void;

    renderContextMenu: (
        entry: FileEntry,
        children: ReactNode
    ) => ReactNode;
}

export default function FileGridView({
    entries,
    selectedPaths,
    isCut,
    onSelect,
    onToggle,
    onOpen,
    renderContextMenu,
}: FileGridViewProps) {

    return (
        <div className="min-h-0 flex-1 overflow-y-auto p-3">

            <div
                role="group"
                aria-label="Directory files"
                className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2"
            >
                {entries.map((entry) => {

                    const selected =
                        selectedPaths.has(entry.path);

                    return (
                        <div key={entry.path}>

                            {renderContextMenu(

                                entry,

                                <div
                                    tabIndex={0}
                                    role="group"
                                    aria-label={`${entry.name}${selected ? ", selected" : ""}`}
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
                                        "group relative flex min-h-28 cursor-default select-none flex-col items-center justify-center gap-2",
                                        "rounded-lg border p-3 outline-none",
                                        "transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                                        selected
                                            ? "border-primary/40 bg-primary/10"
                                            : "border-transparent hover:border-border hover:bg-muted/40",
                                        isCut(entry.path) &&
                                            "opacity-40"
                                    )}
                                >

                                    <div
                                        onClick={(event) =>
                                            event.stopPropagation()
                                        }
                                        className={cn(
                                            "absolute left-2 top-2",
                                            selected
                                                ? "opacity-100"
                                                : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                                        )}
                                    >
                                        <Checkbox
                                            aria-label={`Select ${entry.name}`}
                                            checked={selected}
                                            onCheckedChange={() =>
                                                onToggle(entry.path)
                                            }
                                        />
                                    </div>

                                    <FileIcon
                                        entry={entry}
                                        size="xl"
                                    />

                                    <div className="w-full min-w-0 text-center">

                                        <p
                                            title={entry.name}
                                            className="truncate text-xs font-medium"
                                        >
                                            {entry.name}
                                        </p>

                                        <p className="mt-1 text-[11px] text-muted-foreground">
                                            {entry.type === "DIRECTORY"
                                                ? "Folder"
                                                : formatFileSize(entry.size)}
                                        </p>

                                    </div>

                                </div>
                            )}

                        </div>
                    );
                })}
            </div>

        </div>
    );
}