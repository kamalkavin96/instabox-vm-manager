import type { Machine } from "../types/machine.types";

import type {
    MachineFilterKey,
    MachineFilters,
    MachineFilterOption,
    MachineFilterDefinition,
} from "../types/machineFilter.types";

import { isMachineRunning } from "./machine.utils";


export function normalizeMachineState(
    state?: string | null
): string {

    const value = state?.trim().toLowerCase() ?? "";

    if (isMachineRunning(value)) {
        return "running";
    }

    if (value === "stopped") {
        return "stopped";
    }

    if (["paused", "suspended"].includes(value)) {
        return "suspended";
    }

    return value || "unknown";
}


function booleanValue(
    value: boolean | undefined,
    trueValue: string,
    falseValue: string
): string {

    if (value === undefined) {
        return "unknown";
    }

    return value ? trueValue : falseValue;
}


export function getMachineFilterValue(
    machine: Machine,
    key: MachineFilterKey,
    now: number = Date.now()
): string {

    switch (key) {

        case "state":
            return normalizeMachineState(machine.state);

        case "desiredState":
            return normalizeMachineState(machine.desiredState);

        case "organizationId":
            return machine.organizationId || "unknown";

        case "plan":
            return booleanValue(
                machine.free,
                "free",
                "paid"
            );

        case "vcpus":
            return String(machine.vcpus ?? "unknown");

        case "memory":
            return String(machine.memMiB ?? "unknown");

        case "runtime":
            return booleanValue(
                machine.runtimeReady,
                "ready",
                "not-ready"
            );

        case "storage":
            return booleanValue(
                machine.storagePersistent,
                "persistent",
                "non-persistent"
            );

        case "storageSync":
            return booleanValue(
                machine.storageSynced,
                "synced",
                "not-synced"
            );

        case "vault":
            return booleanValue(
                machine.vault,
                "enabled",
                "disabled"
            );

        case "cooldown": {

            if (!machine.cooldownUntil) {
                return "inactive";
            }

            const cooldownUntil =
                Date.parse(machine.cooldownUntil);

            if (!Number.isFinite(cooldownUntil)) {
                return "unknown";
            }

            return cooldownUntil > now
                ? "active"
                : "inactive";
        }

        case "health":

            if (machine.oomKills === undefined) {
                return "unknown";
            }

            return machine.oomKills > 0
                ? "oom-kills"
                : "no-oom-kills";

        case "template":
            return machine.templateId || "unknown";
    }
}


export function formatMachineFilterLabel(
    key: MachineFilterKey,
    value: string
): string {

    if (value === "unknown") {
        return "Unknown";
    }

    switch (key) {

        case "vcpus":
            return `${value} vCPU`;

        case "memory": {

            const memory = Number(value);

            return memory >= 1024
                ? `${memory / 1024} GiB`
                : `${memory} MiB`;
        }

        case "organizationId":
        case "template":
            return value;

        case "health":
            return value === "oom-kills"
                ? "OOM Kills"
                : "No OOM Kills";

        default:
            return value
                .replace(/-/g, " ")
                .replace(/\b\w/g, (char) =>
                    char.toUpperCase()
                );
    }
}


function buildOptions(
    machines: Machine[],
    key: MachineFilterKey,
    now: number,
    predefinedValues: string[] = []
): MachineFilterOption[] {

    const counts = new Map<string, number>();

    predefinedValues.forEach((value) => {
        counts.set(value, 0);
    });

    machines.forEach((machine) => {

        const value = getMachineFilterValue(
            machine,
            key,
            now
        );

        counts.set(
            value,
            (counts.get(value) ?? 0) + 1
        );
    });

    return Array.from(counts.entries())
        .map(([value, count]) => ({
            value,
            count,
            label: formatMachineFilterLabel(key, value),
        }))
        .sort((first, second) =>
            first.label.localeCompare(
                second.label,
                undefined,
                { numeric: true }
            )
        );
}


export function buildMachineFilterDefinitions(
    machines: Machine[],
    now: number = Date.now()
): MachineFilterDefinition[] {

    const definitions: {
        key: MachineFilterKey;
        label: string;
        values?: string[];
    }[] = [

        {
            key: "state",
            label: "State",
            values: [
                "running",
                "stopped",
                "suspended",
            ],
        },
        {
            key: "desiredState",
            label: "Desired State",
        },
        {
            key: "organizationId",
            label: "Organization",
        },
        {
            key: "plan",
            label: "Plan",
            values: ["free", "paid"],
        },
        {
            key: "vcpus",
            label: "CPU",
        },
        {
            key: "memory",
            label: "Memory",
        },
        {
            key: "runtime",
            label: "Runtime",
        },
        {
            key: "storage",
            label: "Storage",
        },
        {
            key: "storageSync",
            label: "Storage Sync",
        },
        {
            key: "vault",
            label: "Vault",
        },
        {
            key: "cooldown",
            label: "Cooldown",
            values: ["active", "inactive"],
        },
        {
            key: "health",
            label: "Health",
        },
        {
            key: "template",
            label: "Template",
        },

    ];

    return definitions.map((definition) => ({
        key: definition.key,
        label: definition.label,
        options: buildOptions(
            machines,
            definition.key,
            now,
            definition.values
        ),
    }));
}


export function applyMachineFilters(
    machines: Machine[],
    filters: MachineFilters,
    search: string,
    now: number = Date.now()
): Machine[] {

    const query = search.trim().toLowerCase();

    const activeFilters = (
        Object.entries(filters) as [
            MachineFilterKey,
            string[]
        ][]
    ).filter(([, values]) => values.length > 0);

    return machines.filter((machine) => {

        // Search filter

        if (query) {

            const matchesSearch = [
                machine.id,
                machine.name,
                machine.machineId,
                machine.state,
                machine.desiredState,
                machine.templateId,
                machine.organizationId,
                machine.guestUser,
            ].some((value) =>
                String(value ?? "")
                    .toLowerCase()
                    .includes(query)
            );

            if (!matchesSearch) {
                return false;
            }
        }

        // AND between filter categories
        // OR within the same category

        return activeFilters.every(([key, values]) => {

            const machineValue =
                getMachineFilterValue(
                    machine,
                    key,
                    now
                );

            return values.includes(machineValue);
        });
    });
}