const STORAGE_PREFIX = "filemanager:last-directory:";

export function getLastDirectory(
    machineId: string
): string | undefined {

    try {

        return localStorage.getItem(
            `${STORAGE_PREFIX}${machineId}`
        ) || undefined;

    } catch {

        return undefined;
    }
}

export function saveLastDirectory(
    machineId: string,
    path: string
): void {

    try {

        localStorage.setItem(
            `${STORAGE_PREFIX}${machineId}`,
            path
        );

    } catch {

        // Storage unavailable.
    }
}

export function clearLastDirectory(
    machineId: string
): void {

    try {

        localStorage.removeItem(
            `${STORAGE_PREFIX}${machineId}`
        );

    } catch {

        // Storage unavailable.
    }
}