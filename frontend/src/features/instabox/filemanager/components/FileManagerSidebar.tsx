import {
    Home,
    HardDrive,
    Folder,
    FolderOpen,
    Database,
    Clock,
    FileText,
    Settings,
    Boxes,
    Users,
    Star,
    Plus,
    X,
    PanelLeftClose,
    type LucideIcon,
} from "lucide-react";

import {
    useDispatch,
    useSelector,
} from "react-redux";

import { toast } from "sonner";

import { cn } from "@/lib/utils";

import FileManagerButton from "./FileManagerButton";

import {
    addFileBookmark,
    removeFileBookmark,
} from "../store/fileManagerSlice";

import type {
    FileManagerState,
} from "../store/fileManagerSlice";

import {
    getFileName,
} from "../utils/fileManager.utils";

interface FileManagerSidebarProps {
    machineId: string;
    currentPath: string;
    homePath: string;
    rootPath?: string;
    onNavigate: (path: string) => void;
    onCollapse: () => void;
}

interface NavigationItem {
    name: string;
    path: string;
    icon: LucideIcon;
}

interface FileManagerRootState {
    fileManager: FileManagerState;
}

export default function FileManagerSidebar({
    machineId,
    currentPath,
    homePath,
    rootPath = "/",
    onNavigate,
    onCollapse,
}: FileManagerSidebarProps) {

    const dispatch = useDispatch();

    const bookmarks = useSelector(
        (state: FileManagerRootState) =>
            state.fileManager.bookmarks
    );

    const machineBookmarks = bookmarks.filter(
        (bookmark) =>
            bookmark.machineId === machineId
    );

    const quickAccess: NavigationItem[] = [
        {
            name: "Home",
            path: homePath,
            icon: Home,
        },
        {
            name: "Root",
            path: rootPath,
            icon: HardDrive,
        },
        {
            name: "Data",
            path: "/data",
            icon: Database,
        },
        {
            name: "Temporary",
            path: "/tmp",
            icon: Clock,
        },
        {
            name: "Logs",
            path: "/var/log",
            icon: FileText,
        },
        {
            name: "Configuration",
            path: "/etc",
            icon: Settings,
        },
        {
            name: "Applications",
            path: "/opt",
            icon: Boxes,
        },
        {
            name: "Users",
            path: "/home",
            icon: Users,
        },
    ].filter(
        (item) =>
            rootPath === "/" ||
            item.path === rootPath ||
            item.path.startsWith(`${rootPath}/`)
    );

    const bookmarked = machineBookmarks.some(
        (bookmark) =>
            bookmark.path === currentPath
    );

    const bookmarkCurrentDirectory = () => {

        if (bookmarked) {
            toast.info("Directory is already bookmarked");
            return;
        }

        dispatch(
            addFileBookmark({
                id: crypto.randomUUID(),
                machineId,
                name:
                    currentPath === "/"
                        ? "Root"
                        : getFileName(currentPath),
                path: currentPath,
            })
        );

        toast.success("Bookmark added");
    };

    return (
        <aside className="flex w-48 shrink-0 flex-col border-r bg-muted/15">

            {/* Header */}

            <div className="flex h-10 items-center justify-between border-b px-3">

                <span className="text-xs font-semibold">
                    Explorer
                </span>

                <FileManagerButton
                    icon={PanelLeftClose}
                    label="Hide sidebar"
                    iconOnly
                    onClick={onCollapse}
                />

            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2">

                {/* Quick access */}

                <div className="mb-2 px-2 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Quick access
                </div>

                <div className="space-y-0.5">

                    {quickAccess.map((item) => {

                        const Icon = item.icon;

                        const active =
                            currentPath === item.path;

                        return (
                            <button
                                type="button"
                                key={`${item.name}:${item.path}`}
                                title={item.path}
                                onClick={() =>
                                    onNavigate(item.path)
                                }
                                className={cn(
                                    "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs",
                                    "transition-colors hover:bg-muted",
                                    active
                                        ? "bg-primary/10 font-medium text-primary"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <Icon className="size-4 shrink-0" />

                                <span className="truncate">
                                    {item.name}
                                </span>
                            </button>
                        );
                    })}

                </div>

                {/* Bookmarks */}

                <div className="mt-5 flex items-center justify-between px-2">

                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Bookmarks
                    </span>

                    <FileManagerButton
                        icon={Plus}
                        label="Bookmark current directory"
                        iconOnly
                        disabled={bookmarked}
                        onClick={bookmarkCurrentDirectory}
                        className="size-6"
                    />

                </div>

                {machineBookmarks.length === 0 ? (

                    <div className="px-2 py-3 text-xs leading-relaxed text-muted-foreground">
                        Bookmark frequently used directories for quick access.
                    </div>

                ) : (

                    <div className="mt-1 space-y-0.5">

                        {machineBookmarks.map((bookmark) => {

                            const active =
                                bookmark.path === currentPath;

                            return (
                                <div
                                    key={bookmark.id}
                                    className={cn(
                                        "group flex items-center rounded-md",
                                        "hover:bg-muted",
                                        active && "bg-primary/10"
                                    )}
                                >
                                    <button
                                        type="button"
                                        title={bookmark.path}
                                        onClick={() =>
                                            onNavigate(bookmark.path)
                                        }
                                        className={cn(
                                            "flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-left text-xs",
                                            active
                                                ? "font-medium text-primary"
                                                : "text-muted-foreground"
                                        )}
                                    >
                                        <Star className="size-3.5 shrink-0 text-amber-500" />

                                        <span className="truncate">
                                            {bookmark.name}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        aria-label={`Remove ${bookmark.name} bookmark`}
                                        onClick={() =>
                                            dispatch(
                                                removeFileBookmark(
                                                    bookmark.id
                                                )
                                            )
                                        }
                                        className="mr-1 rounded p-1 text-muted-foreground opacity-0 hover:bg-background hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                                    >
                                        <X className="size-3" />
                                    </button>

                                </div>
                            );
                        })}

                    </div>
                )}

            </div>

            {/* Current directory */}

            <div className="border-t p-3">

                <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
                    <FolderOpen className="size-3.5" />
                    Current directory
                </div>

                <div
                    title={currentPath}
                    className="truncate font-mono text-[11px]"
                >
                    {currentPath}
                </div>

            </div>

        </aside>
    );
}