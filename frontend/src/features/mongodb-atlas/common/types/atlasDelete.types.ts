import type {
    AtlasDeleteResponse,
} from "./atlas.common.types";

export type AtlasDeleteLevel =
    | "ACCOUNT"
    | "ORGANIZATION"
    | "PROJECT"
    | "CLUSTER";

export interface AtlasDeleteImpact {

    accounts: number;

    organizations: number;

    projects: number;

    clusters: number;

    connections: number;
}

export interface AtlasDeleteTarget {

    id: string;

    name: string;

    level: AtlasDeleteLevel;
}

export interface AtlasDeleteResultEntry {

    id: string;

    level: AtlasDeleteLevel;

    response: AtlasDeleteResponse;
}
