import {
    FILE_MANAGER_LIMITS,
    IMAGE_EXTENSIONS,
    TEXT_EXTENSIONS,
    TEXT_FILE_NAMES,
    ARCHIVE_EXTENSIONS,
} from "../constants/fileManager.constants";

import type {
    FileEntry,
    FileBreadcrumbItem,
    FileSortField,
    FileSortDirection,
} from "../types/fileManager.types";



// ============================================================
// PATH UTILITIES
// ============================================================

export function normalizePath(path: string): string {

    if (!path.startsWith("/") || path.includes("\0")) {

        throw new Error("Invalid absolute path");
    }

    const segments: string[] = [];

    for (const segment of path.split("/")) {

        if (!segment || segment === ".") {

            continue;
        }

        if (segment === "..") {

            segments.pop();

            continue;
        }

        segments.push(segment);
    }

    return `/${segments.join("/")}`;
}

export function joinPath(
    directory: string,
    name: string
): string {

    const error = validateFileName(name);

    if (error) {

        throw new Error(error);
    }

    return normalizePath(`${directory}/${name}`);
}

export function getParentPath(path: string): string {

    const normalized = normalizePath(path);

    if (normalized === "/") {

        return "/";
    }

    const index = normalized.lastIndexOf("/");

    return index <= 0
        ? "/"
        : normalized.substring(0, index);
}

export function getFileName(path: string): string {

    const normalized = normalizePath(path);

    return normalized === "/"
        ? "/"
        : normalized.substring(
            normalized.lastIndexOf("/") + 1
        );
}

export function getExtension(name: string): string {

    const index = name.lastIndexOf(".");

    return index <= 0
        ? ""
        : name.substring(index + 1).toLowerCase();
}

// ============================================================
// BREADCRUMBS
// ============================================================

export function getBreadcrumbs(
    path: string
): FileBreadcrumbItem[] {

    const normalized = normalizePath(path);

    const items: FileBreadcrumbItem[] = [
        { name: "Root", path: "/" },
    ];

    let currentPath = "";

    normalized.split("/")

        .filter(Boolean)

        .forEach((segment) => {

            currentPath += `/${segment}`;

            items.push({
                name: segment,
                path: currentPath,
            });
        });

    return items;
}

// ============================================================
// FILE SIZE
// ============================================================

export function formatFileSize(
    bytes: number,
    decimals = 1
): string {

    if (!Number.isFinite(bytes) || bytes < 0) {

        return "—";
    }

    if (bytes === 0) {

        return "0 B";
    }

    const units = [
        "B", "KB", "MB", "GB", "TB", "PB",
    ];

    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );

    const value = bytes / Math.pow(1024, index);

    return `${Number(value.toFixed(decimals))} ${units[index]}`;
}

// ============================================================
// DATE FORMAT
// ============================================================

export function formatFileDate(
    value?: string | null
): string {

    if (!value) {

        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "—";
    }

    return new Intl.DateTimeFormat("en-IN", {

        day: "2-digit",

        month: "short",

        year: "numeric",

        hour: "2-digit",

        minute: "2-digit",

    }).format(date);
}

// ============================================================
// FILE TYPE DETECTION
// ============================================================

export function isDirectory(entry: FileEntry): boolean {

    return entry.type === "DIRECTORY";
}

export function isImageFile(entry: FileEntry): boolean {

    if (entry.type !== "FILE") {
        return false;
    }

    const extension = entry.extension
        ?.toLowerCase()
        .replace(/^\./, "");

    return IMAGE_EXTENSIONS.has(extension ?? "");
}

export function isTextFile(entry: FileEntry): boolean {

    if (entry.type !== "FILE") {

        return false;
    }

    return TEXT_EXTENSIONS.has(
        entry.extension.toLowerCase()
    ) || TEXT_FILE_NAMES.has(
        entry.name.toLowerCase()
    );
}

export function isArchiveFile(entry: FileEntry): boolean {

    return entry.type === "FILE" &&
        ARCHIVE_EXTENSIONS.has(
            entry.extension.toLowerCase()
        );
}

export function canEditFile(entry: FileEntry): boolean {

    return isTextFile(entry) &&
        entry.size <= FILE_MANAGER_LIMITS.MAX_EDITOR_BYTES;
}

export function canPreviewFile(entry: FileEntry): boolean {

    return isImageFile(entry) &&
        entry.size <= FILE_MANAGER_LIMITS.MAX_PREVIEW_BYTES;
}

// ============================================================
// VALIDATION
// ============================================================

export function validateFileName(
    name: string
): string | null {

    if (!name.trim()) {

        return "Name is required";
    }

    if (name === "." || name === "..") {

        return "Invalid file name";
    }

    if (name.includes("/") || name.includes("\0")) {

        return "Name contains invalid characters";
    }

    const size = new TextEncoder().encode(name).length;

    if (size > FILE_MANAGER_LIMITS.MAX_NAME_BYTES) {

        return "File name exceeds 255 bytes";
    }

    return null;
}

export function validateRemotePath(
    path: string
): string | null {

    if (!path.startsWith("/")) {

        return "An absolute path is required";
    }

    if (path.includes("\0")) {

        return "Invalid remote path";
    }

    if (path.length > FILE_MANAGER_LIMITS.MAX_PATH_LENGTH) {

        return "Path is too long";
    }

    return null;
}

export function validatePermissions(
    permissions: string
): string | null {

    return /^[0-7]{3}$/.test(permissions)
        ? null
        : "Enter a valid permission value, such as 755";
}

// ============================================================
// DUPLICATE FILE NAME
// ============================================================

export function getDuplicateName(
    entry: FileEntry,
    existingNames: string[]
): string {

    const names = new Set(existingNames);

    const extension = entry.type === "FILE"
        ? getExtension(entry.name)
        : "";

    const baseName = extension

        ? entry.name.slice(0, -(extension.length + 1))

        : entry.name;

    const suffix = extension
        ? `.${extension}`
        : "";

    let index = 1;

    let candidate = `${baseName} (copy)${suffix}`;

    while (names.has(candidate)) {

        index++;

        candidate =
            `${baseName} (copy ${index})${suffix}`;
    }

    return candidate;
}

// ============================================================
// SORTING
// ============================================================

const collator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: "base",
});

export function sortFiles(
    entries: FileEntry[],
    field: FileSortField,
    direction: FileSortDirection,
    foldersFirst = true
): FileEntry[] {

    const multiplier = direction === "asc" ? 1 : -1;

    return [...entries].sort((a, b) => {

        if (foldersFirst) {

            const folderOrder =
                Number(isDirectory(b)) -
                Number(isDirectory(a));

            if (folderOrder !== 0) {

                return folderOrder;
            }
        }

        let comparison = 0;

        switch (field) {

            case "name":

                comparison = collator.compare(
                    a.name,
                    b.name
                );

                break;

            case "size":

                comparison = a.size - b.size;

                break;

            case "modifiedAt":

                comparison =
                    (Date.parse(a.modifiedAt || "") || 0) -
                    (Date.parse(b.modifiedAt || "") || 0);

                break;

            case "type":

                comparison = collator.compare(
                    a.extension || a.type,
                    b.extension || b.type
                );

                break;

            case "permissions":

                comparison = collator.compare(
                    a.permissions,
                    b.permissions
                );

                break;
        }

        return multiplier * (
            comparison ||
            collator.compare(a.name, b.name)
        );
    });
}

// ============================================================
// ERROR HANDLING
// ============================================================

export function getFileManagerError(
    error: unknown,
    fallback = "File operation failed"
): string {

    if (typeof error === "string") {

        return error;
    }

    if (error instanceof Error) {

        return error.message;
    }

    if (!error || typeof error !== "object") {

        return fallback;
    }

    const value = error as {

        status?: number | string;

        error?: string;

        message?: string;

        data?: unknown;
    };

    if (typeof value.data === "string") {

        try {

            return getFileManagerError(
                JSON.parse(value.data),
                fallback
            );

        } catch {

            return fallback;
        }
    }

    if (
        value.data &&
        typeof value.data === "object"
    ) {

        const data = value.data as {

            message?: string;

            detail?: string;

            error?: string;
        };

        if (data.detail || data.message) {

            return data.detail || data.message || fallback;
        }
    }

    switch (value.status) {

        case 401:
            return "Authentication required";

        case 403:
            return "Permission denied";

        case 404:
            return "File or directory not found";

        case 409:
            return "File conflict or SFTP configuration unavailable";

        case 413:
            return "File exceeds the allowed size";

        case 415:
            return "Unsupported file type";

        case 429:
            return "Too many file operations. Please retry.";

        case 503:
            return "SFTP connection unavailable";

        case "FETCH_ERROR":
            return "Unable to connect to the backend";

        case "TIMEOUT_ERROR":
            return "File operation timed out";
    }

    return value.message || value.error || fallback;
}

// ============================================================
// BROWSER DOWNLOAD
// ============================================================

export function saveFileBlob(
    blob: Blob,
    fileName: string
): void {

    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");

    anchor.href = url;

    anchor.download = fileName;

    document.body.appendChild(anchor);

    anchor.click();

    anchor.remove();

    window.setTimeout(() => {

        URL.revokeObjectURL(url);

    }, 1000);
}