import type {
    DockerContainer,
    DockerContainerResponse,
    DockerContainerPort,
    DockerFleet,
    DockerFleetResponse,
    DockerMachineOption,
    DockerMachineResource,
    DockerStateFilter,
} from "../types/docker.types";

export function normalizeDockerValue(
    value: unknown
): string {
    return String(value ?? "")
        .trim()
        .toLowerCase();
}

export function asArray<T>(
    value?: T[] | null
): T[] {
    return Array.isArray(value) ? value : [];
}

// Format individual Docker port mapping

export function formatDockerPort(
    port: DockerContainerPort
): string {

    const protocol = port.portType || "tcp";

    const privatePort = port.privatePort;

    if (privatePort == null) {
        return "-";
    }

    if (port.publicPort == null) {
        return `${privatePort}/${protocol}`;
    }

    const ipAddress = port.ipAddress;

    const formattedIp = ipAddress?.includes(":")
        ? `[${ipAddress}]`
        : ipAddress;

    const host = formattedIp
        ? `${formattedIp}:`
        : "";

    return `${host}${port.publicPort} → ${privatePort}/${protocol}`;
}

// Format all container port mappings

export function formatDockerPorts(
    ports: DockerContainerPort[]
): string {

    if (!ports.length) {
        return "-";
    }

    return Array.from(
        new Set(ports.map(formatDockerPort))
    ).join(", ");
}

// Normalize nested container response

export function normalizeContainer(
    entry: DockerContainerResponse
): DockerContainer {

    const container = entry.container;

    const portMappings = asArray(entry.ports);

    return {
        ...container,

        name: container.containerName,

        ports: formatDockerPorts(portMappings),

        portMappings,

        mounts: asArray(entry.mounts),

        networks: asArray(entry.networks),

        imageDescription:
            entry.imageDescription ?? null,
    };
}

// Normalize complete fleet response

export function normalizeDockerFleet(
    response: DockerFleetResponse
): DockerFleet {

    if (
        !response ||
        typeof response !== "object" ||
        Array.isArray(response)
    ) {
        throw new Error(
            "Invalid Docker fleet response"
        );
    }

    return {
        containers: asArray(response.containers)
            .map(normalizeContainer),

        images: asArray(response.images),

        volumes: asArray(response.volumes),

        networks: asArray(response.networks),

        ports: asArray(response.ports),
    };
}

// Scope all resource types to a particular machine

export function scopeDockerFleet(
    fleet: DockerFleet,
    machineId?: string
): DockerFleet {

    if (!machineId) {
        return fleet;
    }

    return {
        containers: fleet.containers.filter(
            (item) => item.machineId === machineId
        ),

        images: fleet.images.filter(
            (item) => item.machineId === machineId
        ),

        volumes: fleet.volumes.filter(
            (item) => item.machineId === machineId
        ),

        networks: fleet.networks.filter(
            (item) => item.machineId === machineId
        ),

        ports: fleet.ports.filter(
            (item) => item.machineId === machineId
        ),
    };
}

// Format bytes

export function formatDockerBytes(
    value?: number | null
): string {

    if (value == null) {
        return "-";
    }

    const bytes = Number(value);

    if (!Number.isFinite(bytes) || bytes < 0) {
        return "-";
    }

    if (bytes === 0) {
        return "0 B";
    }

    const units = [
        "B",
        "KiB",
        "MiB",
        "GiB",
        "TiB",
    ];

    const index = Math.min(
        Math.max(
            Math.floor(
                Math.log(bytes) / Math.log(1024)
            ),
            0
        ),
        units.length - 1
    );

    return `${(
        bytes / 1024 ** index
    ).toFixed(1)} ${units[index]}`;
}

// Format timestamps

export function formatDockerTimestamp(
    value?: string | number | null
): string {

    if (value == null || value === "") {
        return "-";
    }

    const timestamp =
        typeof value === "number" && value < 1e12
            ? value * 1000
            : value;

    const date = new Date(timestamp);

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

// Normalize container state

export function getContainerState(
    container: DockerContainer
): string {

    const state = normalizeDockerValue(
        container.state || container.status
    );

    if (state.includes("paused")) {
        return "paused";
    }

    if (state.startsWith("restarting")) {
        return "restarting";
    }

    if (
        state.startsWith("running") ||
        state.startsWith("up")
    ) {
        return "running";
    }

    if (
        state.startsWith("exited") ||
        state.startsWith("stopped")
    ) {
        return "stopped";
    }

    if (state.startsWith("dead")) {
        return "dead";
    }

    if (state.startsWith("created")) {
        return "created";
    }

    if (state.startsWith("removing")) {
        return "removing";
    }

    return state || "unknown";
}

// Container state filter

export function matchesContainerState(
    container: DockerContainer,
    filter: DockerStateFilter
): boolean {

    if (filter === "ALL") {
        return true;
    }

    return getContainerState(container) === filter;
}

// Build machine filter options

export function buildDockerMachineOptions(
    fleet: DockerFleet
): DockerMachineOption[] {

    const resources = [
        ...fleet.containers,
        ...fleet.images,
        ...fleet.volumes,
        ...fleet.networks,
        ...fleet.ports,
    ];

    const machines = new Map<string, string>();

    for (const resource of resources) {

        const id = resource.machineId?.trim();

        if (!id) continue;

        const name = resource.machineName?.trim();

        if (name) {
            machines.set(id, `${name} (${id})`);

        } else if (!machines.has(id)) {
            machines.set(id, id);
        }
    }

    return Array.from(machines.entries())
        .map(([value, label]) => ({
            value,
            label,
        }))
        .sort((a, b) =>
            a.label.localeCompare(b.label)
        );
}

// Resource search and machine filter

export function filterDockerResources<
    T extends DockerMachineResource
>(
    resources: T[],
    searchQuery: string,
    machineId?: string
): T[] {

    const query = normalizeDockerValue(searchQuery);

    return resources.filter((resource) => {

        if (
            machineId &&
            resource.machineId !== machineId
        ) {
            return false;
        }

        if (!query) {
            return true;
        }

        return JSON.stringify(resource)
            .toLowerCase()
            .includes(query);
    });
}

// API error handling

export function getDockerError(
    error: unknown,
    fallback = "Docker operation failed."
): string {

    if (
        typeof error !== "object" ||
        error === null
    ) {
        return fallback;
    }

    if ("data" in error) {

        const data = error.data;

        if (typeof data === "string") {
            return data;
        }

        if (
            typeof data === "object" &&
            data !== null
        ) {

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

    if (
        "error" in error &&
        typeof error.error === "string"
    ) {
        return error.error;
    }

    return fallback;
}