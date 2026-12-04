const MACHINE_RUNNING_STATES = new Set([
    "running",
    "ready",
    "active",
]);

export function formatDateTime(
    value?: string | null
): string {

    if (!value) {
        return "-";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export function formatMemory(
    memMiB?: number | null
): string {

    if (
        memMiB == null ||
        !Number.isFinite(memMiB) ||
        memMiB < 0
    ) {
        return "-";
    }

    if (memMiB >= 1024) {

        const memoryGiB = (memMiB / 1024)
            .toFixed(1)
            .replace(/\.0$/, "");

        return `${memoryGiB} GiB`;
    }

    return `${memMiB} MiB`;
}

export function formatDisk(
    rootDisk?: number | null,
    persistentDisk?: number | null
): string {

    if (
        rootDisk == null &&
        persistentDisk == null
    ) {
        return "-";
    }

    return `${rootDisk ?? "-"}/${persistentDisk ?? "-"} GiB`;
}

export function normalizeMachineState(
    state?: string | null
): string {

    return state?.trim().toLowerCase() ?? "";
}

export function isMachineRunning(
    state?: string | null
): boolean {

    return MACHINE_RUNNING_STATES.has(
        normalizeMachineState(state)
    );
}

export function isMachineStopped(
    state?: string | null
): boolean {

    return normalizeMachineState(state) === "stopped";
}

export function isMachineSuspended(
    state?: string | null
): boolean {

    const normalizedState = normalizeMachineState(state);

    return (
        normalizedState === "suspended" ||
        normalizedState === "paused"
    );
}