import {
    useEffect,
    useRef,
    useState,
    type RefObject,
} from "react";

import {
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    Home,
    RefreshCw,
    ChevronRight,
    Folder,
    Search,
    X,
    Pencil,
    Check,
} from "lucide-react";

import { Input } from "@/components/ui/input";

import { Separator } from "@/components/ui/separator";

import { cn } from "@/lib/utils";

import FileManagerButton from "./FileManagerButton";

import type {
    FileBreadcrumbItem,
} from "../types/fileManager.types";

import {
    validateRemotePath,
} from "../utils/fileManager.utils";

interface FileManagerBreadcrumbProps {

    currentPath: string;

    breadcrumbs: FileBreadcrumbItem[];

    canGoBack: boolean;

    canGoForward: boolean;

    canGoUp: boolean;

    refreshing?: boolean;

    search: string;

    searchRef?: RefObject<HTMLInputElement | null>;

    onSearchChange: (value: string) => void;

    onNavigate: (path: string) => void;

    onBack: () => void;

    onForward: () => void;

    onUp: () => void;

    onHome: () => void;

    onRefresh: () => void;
}

export default function FileManagerBreadcrumb({
    currentPath,
    breadcrumbs,
    canGoBack,
    canGoForward,
    canGoUp,
    refreshing = false,
    search,
    searchRef,
    onSearchChange,
    onNavigate,
    onBack,
    onForward,
    onUp,
    onHome,
    onRefresh,
}: FileManagerBreadcrumbProps) {

    const [editing, setEditing] = useState(false);

    const [draftPath, setDraftPath] =
        useState(currentPath);

    const [error, setError] =
        useState<string | null>(null);

    const pathInputRef =
        useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (editing) {
            pathInputRef.current?.focus();
            pathInputRef.current?.select();
        }
    }, [editing]);

    const startEditing = () => {
        setDraftPath(currentPath);
        setError(null);
        setEditing(true);
    };

    const cancelEditing = () => {
        setEditing(false);
        setError(null);
    };

    const submitPath = () => {

        const validationError =
            validateRemotePath(draftPath);

        if (validationError) {
            setError(validationError);
            return;
        }

        try {
            onNavigate(draftPath);
            setEditing(false);
            setError(null);
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Invalid directory path"
            );
        }
    };

    return (
        <div className="border-b bg-background">

            <div className="flex flex-wrap items-center gap-2 px-3 py-2">

                {/* Navigation buttons */}

                <div className="flex shrink-0 items-center gap-0.5">

                    <FileManagerButton
                        icon={ArrowLeft}
                        label="Back"
                        shortcut="Alt + ←"
                        iconOnly
                        disabled={!canGoBack}
                        onClick={onBack}
                    />

                    <FileManagerButton
                        icon={ArrowRight}
                        label="Forward"
                        shortcut="Alt + →"
                        iconOnly
                        disabled={!canGoForward}
                        onClick={onForward}
                    />

                    <FileManagerButton
                        icon={ArrowUp}
                        label="Parent directory"
                        shortcut="Alt + ↑"
                        iconOnly
                        disabled={!canGoUp}
                        onClick={onUp}
                    />

                    <FileManagerButton
                        icon={Home}
                        label="Home directory"
                        iconOnly
                        onClick={onHome}
                    />

                    <FileManagerButton
                        icon={RefreshCw}
                        label="Refresh"
                        shortcut="F5"
                        iconOnly
                        loading={refreshing}
                        onClick={onRefresh}
                    />

                </div>

                <Separator
                    orientation="vertical"
                    className="hidden h-6 sm:block"
                />

                {/* Address bar */}

                <div
                    className={cn(
                        "flex min-w-0 flex-1 items-center",
                        "rounded-md border bg-muted/20",
                        "min-h-9",
                        error && "border-destructive"
                    )}
                >
                    {editing ? (

                        <div className="flex w-full items-center">

                            <Input
                                ref={pathInputRef}
                                value={draftPath}
                                onChange={(event) => {
                                    setDraftPath(event.target.value);
                                    setError(null);
                                }}
                                onKeyDown={(event) => {

                                    if (event.key === "Enter") {
                                        event.preventDefault();
                                        submitPath();
                                    }

                                    if (event.key === "Escape") {
                                        cancelEditing();
                                    }
                                }}
                                aria-label="Directory path"
                                aria-invalid={Boolean(error)}
                                className="h-8 border-0 bg-transparent font-mono text-xs shadow-none focus-visible:ring-0"
                            />

                            <FileManagerButton
                                icon={Check}
                                label="Go to path"
                                iconOnly
                                onClick={submitPath}
                            />

                            <FileManagerButton
                                icon={X}
                                label="Cancel"
                                iconOnly
                                onClick={cancelEditing}
                            />

                        </div>

                    ) : (

                        <>
                            <Folder className="ml-2 size-4 shrink-0 text-muted-foreground" />

                            <nav
                                aria-label="Directory breadcrumb"
                                className="flex min-w-0 flex-1 items-center overflow-x-auto px-1"
                            >
                                {breadcrumbs.map((item, index) => {

                                    const last =
                                        index === breadcrumbs.length - 1;

                                    return (
                                        <div
                                            key={item.path}
                                            className="flex shrink-0 items-center"
                                        >
                                            {index > 0 && (
                                                <ChevronRight className="size-3 text-muted-foreground/60" />
                                            )}

                                            <button
                                                type="button"
                                                title={item.path}
                                                aria-current={
                                                    last ? "page" : undefined
                                                }
                                                onClick={() =>
                                                    onNavigate(item.path)
                                                }
                                                className={cn(
                                                    "rounded px-2 py-1.5 text-xs",
                                                    "hover:bg-muted",
                                                    last
                                                        ? "font-semibold text-foreground"
                                                        : "text-muted-foreground"
                                                )}
                                            >
                                                {item.name}
                                            </button>

                                        </div>
                                    );
                                })}
                            </nav>

                            <FileManagerButton
                                icon={Pencil}
                                label="Edit directory path"
                                iconOnly
                                onClick={startEditing}
                            />

                        </>
                    )}
                </div>

                {/* Search */}

                <div className="relative w-full sm:w-52">

                    <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        ref={searchRef}
                        value={search}
                        onChange={(event) =>
                            onSearchChange(event.target.value)
                        }
                        placeholder="Search files..."
                        aria-label="Search current directory"
                        className="h-9 pl-8 pr-8 text-xs"
                    />

                    {search && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => onSearchChange("")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}

                </div>

            </div>

            {error && (
                <p
                    role="alert"
                    className="px-3 pb-2 text-xs text-destructive"
                >
                    {error}
                </p>
            )}

        </div>
    );
}