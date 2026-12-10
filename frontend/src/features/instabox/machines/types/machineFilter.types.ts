export type MachineFilterKey =
    | "state"
    | "desiredState"
    | "organizationId"
    | "plan"
    | "vcpus"
    | "memory"
    | "runtime"
    | "storage"
    | "storageSync"
    | "vault"
    | "cooldown"
    | "health"
    | "template";

export type MachineFilters = Record<
    MachineFilterKey,
    string[]
>;

export interface MachineFilterOption {
    label: string;
    value: string;
    count?: number;
}

export interface MachineFilterDefinition {
    key: MachineFilterKey;
    label: string;
    options: MachineFilterOption[];
}

export interface MachineActiveFilter {
    key: MachineFilterKey;
    category: string;
    label: string;
    value: string;
}

export const DEFAULT_MACHINE_FILTERS: MachineFilters = {
    state: [],
    desiredState: [],
    organizationId: [],
    plan: [],
    vcpus: [],
    memory: [],
    runtime: [],
    storage: [],
    storageSync: [],
    vault: [],
    cooldown: [],
    health: [],
    template: [],
};