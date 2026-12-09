import {
    Folder,
    FolderOpen,
    File,
    FileText,
    FileCode,
    FileJson,
    FileImage,
    FileArchive,
    FileSpreadsheet,
    FileVideo,
    FileAudio,
    FileTerminal,
    FileLock,
    FileCog,
    FileType,
    Database,
    Link2,
    Container,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import type {
    FileEntry,
} from "../types/fileManager.types";

interface FileIconProps {
    entry: FileEntry;
    size?: "sm" | "md" | "lg" | "xl";
    opened?: boolean;
    className?: string;
}

interface IconConfig {
    icon: LucideIcon;
    color: string;
}

const ICON_SIZE = {
    sm: "size-4",
    md: "size-5",
    lg: "size-9",
    xl: "size-12",
};

const EXTENSION_ICONS: Record<string, IconConfig> = {

    java: {
        icon: FileCode,
        color: "text-orange-600 dark:text-orange-400",
    },

    py: {
        icon: FileCode,
        color: "text-blue-600 dark:text-blue-400",
    },

    js: {
        icon: FileCode,
        color: "text-yellow-600 dark:text-yellow-400",
    },

    jsx: {
        icon: FileCode,
        color: "text-cyan-600 dark:text-cyan-400",
    },

    ts: {
        icon: FileCode,
        color: "text-blue-600 dark:text-blue-400",
    },

    tsx: {
        icon: FileCode,
        color: "text-blue-600 dark:text-blue-400",
    },

    json: {
        icon: FileJson,
        color: "text-amber-600 dark:text-amber-400",
    },

    yaml: {
        icon: FileCog,
        color: "text-violet-600 dark:text-violet-400",
    },

    yml: {
        icon: FileCog,
        color: "text-violet-600 dark:text-violet-400",
    },

    xml: {
        icon: FileCode,
        color: "text-orange-600 dark:text-orange-400",
    },

    html: {
        icon: FileCode,
        color: "text-orange-600 dark:text-orange-400",
    },

    css: {
        icon: FileCode,
        color: "text-blue-600 dark:text-blue-400",
    },

    sh: {
        icon: FileTerminal,
        color: "text-emerald-600 dark:text-emerald-400",
    },

    bash: {
        icon: FileTerminal,
        color: "text-emerald-600 dark:text-emerald-400",
    },

    sql: {
        icon: Database,
        color: "text-blue-600 dark:text-blue-400",
    },

    db: {
        icon: Database,
        color: "text-blue-600 dark:text-blue-400",
    },

    sqlite: {
        icon: Database,
        color: "text-blue-600 dark:text-blue-400",
    },

    txt: {
        icon: FileText,
        color: "text-muted-foreground",
    },

    log: {
        icon: FileText,
        color: "text-muted-foreground",
    },

    md: {
        icon: FileText,
        color: "text-blue-600 dark:text-blue-400",
    },

    pdf: {
        icon: FileType,
        color: "text-red-600 dark:text-red-400",
    },

    pem: {
        icon: FileLock,
        color: "text-amber-600 dark:text-amber-400",
    },

    key: {
        icon: FileLock,
        color: "text-amber-600 dark:text-amber-400",
    },

    conf: {
        icon: FileCog,
        color: "text-muted-foreground",
    },

    properties: {
        icon: FileCog,
        color: "text-muted-foreground",
    },
};

const IMAGE_TYPES = [
    "png", "jpg", "jpeg", "gif",
    "webp", "svg", "bmp", "ico",
];

const ARCHIVE_TYPES = [
    "zip", "tar", "gz", "tgz",
    "rar", "7z", "bz2", "xz", "jar",
];

const SPREADSHEET_TYPES = [
    "csv", "xls", "xlsx", "ods",
];

const VIDEO_TYPES = [
    "mp4", "mkv", "avi", "mov", "webm",
];

const AUDIO_TYPES = [
    "mp3", "wav", "ogg", "flac", "aac",
];

function resolveIcon(
    entry: FileEntry,
    opened: boolean
): IconConfig {

    if (entry.type === "DIRECTORY") {
        return {
            icon: opened ? FolderOpen : Folder,
            color: "text-amber-500 fill-amber-500/15",
        };
    }

    if (entry.type === "SYMBOLIC_LINK") {
        return {
            icon: Link2,
            color: "text-cyan-600 dark:text-cyan-400",
        };
    }

    const name = entry.name.toLowerCase();

    const extension =
        (entry.extension || "").toLowerCase();

    if (
        name === "dockerfile" ||
        name.startsWith("docker-compose") ||
        name === "compose.yml" ||
        name === "compose.yaml"
    ) {
        return {
            icon: Container,
            color: "text-blue-600 dark:text-blue-400",
        };
    }

    if (IMAGE_TYPES.includes(extension)) {
        return {
            icon: FileImage,
            color: "text-purple-600 dark:text-purple-400",
        };
    }

    if (ARCHIVE_TYPES.includes(extension)) {
        return {
            icon: FileArchive,
            color: "text-amber-600 dark:text-amber-400",
        };
    }

    if (SPREADSHEET_TYPES.includes(extension)) {
        return {
            icon: FileSpreadsheet,
            color: "text-emerald-600 dark:text-emerald-400",
        };
    }

    if (VIDEO_TYPES.includes(extension)) {
        return {
            icon: FileVideo,
            color: "text-pink-600 dark:text-pink-400",
        };
    }

    if (AUDIO_TYPES.includes(extension)) {
        return {
            icon: FileAudio,
            color: "text-violet-600 dark:text-violet-400",
        };
    }

    return EXTENSION_ICONS[extension] || {
        icon: File,
        color: "text-muted-foreground",
    };
}

export default function FileIcon({
    entry,
    size = "md",
    opened = false,
    className,
}: FileIconProps) {

    const config = resolveIcon(entry, opened);

    const Icon = config.icon;

    return (
        <Icon
            aria-hidden="true"
            strokeWidth={1.7}
            className={cn(
                "shrink-0",
                ICON_SIZE[size],
                config.color,
                className
            )}
        />
    );
}