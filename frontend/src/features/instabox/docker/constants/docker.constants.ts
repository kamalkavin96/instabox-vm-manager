import {
    Container,
    Layers,
    HardDrive,
    Network,
} from "lucide-react";

import type {
    DockerFleet,
    DockerFiltersState,
    DockerResourceType,
} from "../types/docker.types";

export const DOCKER_API_BASE = "/instabox/docker";

export const ALL_MACHINES = "ALL";

export const EMPTY_DOCKER_FLEET: DockerFleet = {
    containers: [],
    images: [],
    volumes: [],
    networks: [],
    ports: [],
};

export const DEFAULT_DOCKER_FILTERS: DockerFiltersState = {
    searchQuery: "",
    selectedMachine: ALL_MACHINES,
    stateFilter: "ALL",
};

export const DOCKER_TABS = [
    {
        value: "containers",
        label: "Containers",
        icon: Container,
    },
    {
        value: "images",
        label: "Images",
        icon: Layers,
    },
    {
        value: "volumes",
        label: "Volumes",
        icon: HardDrive,
    },
    {
        value: "networks",
        label: "Networks",
        icon: Network,
    },
] as const;

export const DOCKER_RESOURCE_LABELS: Record<
    DockerResourceType,
    string
> = {
    containers: "Containers",
    images: "Images",
    volumes: "Volumes",
    networks: "Networks",
};

