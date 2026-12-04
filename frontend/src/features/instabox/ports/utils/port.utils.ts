import type {
    MachinePort,
    PortFilterOptions,
    PortFiltersState,
    PortSort,
} from "../types/port.types";

export const EMPTY_PORTS: MachinePort[] = [];

export const DEFAULT_PORT_FILTERS: PortFiltersState = {
    searchQuery: "",
    searchField: "ALL",
    machines: [],
    protocols: [],
    accesses: [],
    includePorts: [],
    excludePorts: [],
    urlKeyword: "",
};

export const DEFAULT_PORT_SORT: PortSort = {
    field: "portNumber",
    direction: "asc",
};

export function normalize(value: unknown): string {
    return String(value ?? "").trim().toLowerCase();
}

export function formatPortDate(
    value?: string | null
): string {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export function getSafePortUrl(
    value?: string | null
): string | null {
    if (!value) return null;

    try {
        const url = new URL(value);

        return ["http:", "https:"].includes(url.protocol)
            ? url.href
            : null;
    } catch {
        return null;
    }
}

export function getPortError(
    error: unknown,
    fallback = "Something went wrong."
): string {
    if (typeof error !== "object" || error === null) {
        return fallback;
    }

    if ("data" in error) {
        const data = error.data;

        if (typeof data === "string") return data;

        if (typeof data === "object" && data !== null) {
            if (
                "message" in data &&
                typeof data.message === "string"
            ) {
                return data.message;
            }

            if (
                "detail" in data &&
                typeof data.detail === "string"
            ) {
                return data.detail;
            }
        }
    }

    if (
        "message" in error &&
        typeof error.message === "string"
    ) {
        return error.message;
    }

    return fallback;
}

export function buildPortFilterOptions(
    ports: MachinePort[]
): PortFilterOptions {
    const machines = new Map<string, string>();
    const protocols = new Set<string>();
    const accesses = new Set<string>();
    const portNumbers = new Set<number>();

    for (const port of ports) {
        if (port.machineId) {
            machines.set(
                port.machineId,
                port.machineName
                    ? `${port.machineName} (${port.machineId})`
                    : port.machineId
            );
        }

        const protocol = normalize(port.protocol);
        const access = normalize(port.access);

        if (protocol) protocols.add(protocol);
        if (access) accesses.add(access);

        if (
            port.portNumber != null &&
            Number.isFinite(Number(port.portNumber))
        ) {
            portNumbers.add(Number(port.portNumber));
        }
    }

    return {
        machines: Array.from(machines.entries())
            .map(([value, label]) => ({ value, label }))
            .sort((a, b) => a.label.localeCompare(b.label)),

        protocols: Array.from(protocols)
            .sort()
            .map((value) => ({
                value,
                label: value.toUpperCase(),
            })),

        accesses: Array.from(accesses)
            .sort()
            .map((value) => ({
                value,
                label: value.toUpperCase(),
            })),

        portNumbers: Array.from(portNumbers)
            .sort((a, b) => a - b)
            .map((value) => ({
                value: String(value),
                label: String(value),
            })),
    };
}

export function filterPorts(
    ports: MachinePort[],
    filters: PortFiltersState
): MachinePort[] {
    const query = normalize(filters.searchQuery);
    const urlQuery = normalize(filters.urlKeyword);

    const machines = new Set(filters.machines);
    const protocols = new Set(filters.protocols);
    const accesses = new Set(filters.accesses);
    const include = new Set(filters.includePorts);
    const exclude = new Set(filters.excludePorts);

    return ports.filter((port) => {
        const number = String(port.portNumber ?? "");

        if (machines.size && !machines.has(port.machineId)) {
            return false;
        }

        if (
            protocols.size &&
            !protocols.has(normalize(port.protocol))
        ) {
            return false;
        }

        if (
            accesses.size &&
            !accesses.has(normalize(port.access))
        ) {
            return false;
        }

        if (include.size && !include.has(number)) {
            return false;
        }

        if (exclude.has(number)) return false;

        if (
            urlQuery &&
            !normalize(port.url).includes(urlQuery)
        ) {
            return false;
        }

        if (!query) return true;

        if (filters.searchField === "machine") {
            return normalize(
                `${port.machineName ?? ""} ${port.machineId}`
            ).includes(query);
        }

        if (filters.searchField !== "ALL") {
            return normalize(
                port[filters.searchField]
            ).includes(query);
        }

        return [
            port.portName,
            port.portNumber,
            port.portId,
            port.machineName,
            port.machineId,
            port.url,
            port.protocol,
            port.access,
        ].some((value) =>
            normalize(value).includes(query)
        );
    });
}

export function sortPorts(
    ports: MachinePort[],
    sort: PortSort
): MachinePort[] {
    const factor = sort.direction === "asc" ? 1 : -1;

    return [...ports].sort((a, b) => {
        const first = a[sort.field];
        const second = b[sort.field];

        // Missing values always appear last.
        if (first == null && second == null) return 0;
        if (first == null) return 1;
        if (second == null) return -1;

        if (sort.field === "portNumber") {
            return (Number(first) - Number(second)) * factor;
        }

        if (sort.field === "createdAt") {
            const firstTime = Date.parse(String(first)) || 0;
            const secondTime = Date.parse(String(second)) || 0;

            return (firstTime - secondTime) * factor;
        }

        return normalize(first).localeCompare(
            normalize(second),
            undefined,
            { numeric: true }
        ) * factor;
    });
}