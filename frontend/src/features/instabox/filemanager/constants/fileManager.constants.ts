import type {
    FileManagerPreferences,
} from "../types/fileManager.types";

// ============================================================
// API
// ============================================================

export const FILE_MANAGER_API_BASE =
    "/instabox/machines";

export const fileManagerPath = (machineId: string) =>
    `${FILE_MANAGER_API_BASE}/${encodeURIComponent(machineId)}/files`;

// ============================================================
// LIMITS
// ============================================================

export const FILE_MANAGER_LIMITS = {
    MAX_UPLOAD_BYTES: 1024 * 1024 * 1024,
    MAX_EDITOR_BYTES: 2 * 1024 * 1024,
    MAX_PREVIEW_BYTES: 10 * 1024 * 1024,
    MAX_UPLOAD_FILES: 100,
    MAX_BULK_ITEMS: 100,
    MAX_NAME_BYTES: 255,
    MAX_PATH_LENGTH: 4096,
} as const;

// ============================================================
// DEFAULT PREFERENCES
// ============================================================

export const DEFAULT_FILE_MANAGER_PREFERENCES:
    FileManagerPreferences = {

        viewMode: "list",

        sortField: "name",

        sortDirection: "asc",

        showHiddenFiles: false,

        foldersFirst: true,

        showSidebar: true,

        showDetailsPanel: false,
    };

// ============================================================
// LOCAL STORAGE
// ============================================================

export const FILE_MANAGER_STORAGE = {
    PREFERENCES: "instabox.filemanager.preferences.v1",
    BOOKMARKS: "instabox.filemanager.bookmarks.v1",
} as const;

// ============================================================
// QUICK ACCESS
// ============================================================

export const FILE_MANAGER_QUICK_ACCESS = [
    { name: "Root", path: "/" },
    { name: "Data", path: "/data" },
    { name: "Temporary", path: "/tmp" },
    { name: "Logs", path: "/var/log" },
    { name: "Configuration", path: "/etc" },
    { name: "Applications", path: "/opt" },
    { name: "User Home", path: "/home" },
] as const;

// ============================================================
// IMAGE PREVIEW
// ============================================================

export const IMAGE_EXTENSIONS = new Set([
    "png",
    "jpg",
    "jpeg",
    "gif",
    "webp",
]);

// ============================================================
// ARCHIVES
// ============================================================

export const ARCHIVE_EXTENSIONS = new Set([
    "zip",
    "tar",
    "gz",
    "tgz",
    "rar",
    "7z",
    "bz2",
    "xz",
]);

// ============================================================
// TEXT AND SOURCE FILES
// ============================================================

export const TEXT_EXTENSIONS = new Set([
    "txt", "log", "md", "csv",
    "json", "yaml", "yml", "xml",
    "html", "htm", "css", "scss",
    "js", "jsx", "ts", "tsx",
    "java", "kt", "kts",
    "py", "go", "rs",
    "c", "cpp", "h", "hpp",
    "cs", "php", "rb",
    "sh", "bash", "sql",
    "ini", "conf", "properties",
    "toml", "env", "gradle",
    "svg", "vue",
]);

export const TEXT_FILE_NAMES = new Set([
    "dockerfile",
    "makefile",
    "jenkinsfile",
    "readme",
    "license",
    ".env",
    ".gitignore",
    ".dockerignore",
    ".bashrc",
    ".profile",
    "hosts",
    "crontab",
]);

// ============================================================
// PERMISSION PRESETS
// ============================================================

export const FILE_PERMISSION_PRESETS = [
    { value: "644", label: "Standard file" },
    { value: "755", label: "Executable / Directory" },
    { value: "600", label: "Private file" },
    { value: "700", label: "Private directory" },
    { value: "664", label: "Group writable file" },
    { value: "775", label: "Group writable directory" },
    { value: "444", label: "Read only" },
] as const;


export const FILE_TRANSFER_CONFIG = {

    MAX_CONCURRENT_TRANSFERS: 3,

    MAX_QUEUED_TRANSFERS: 100,

    REQUEST_TIMEOUT_MS: 600_000,

    PROGRESS_UPDATE_INTERVAL_MS: 200,

    MAX_UPLOAD_BYTES: 1024 * 1024 * 1024,

} as const;