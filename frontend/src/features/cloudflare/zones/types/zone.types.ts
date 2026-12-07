export type ZoneStatus =
    | "active"
    | "pending"
    | "initializing"
    | "moved"
    | "deleted"
    | "deactivated";

export type ZoneType =
    | "full"
    | "partial"
    | "secondary"
    | "internal";

export interface CloudflareZone {

    id: number;

    accountId: string;
    accountName: string | null;

    zoneId: string;
    name: string;

    status: string | null;
    type: ZoneType | null;

    paused: boolean | null;
    developmentMode: number | null;

    nameServers: string[] | null;
    originalNameServers: string[] | null;
    vanityNameServers: string[] | null;

    originalRegistrar: string | null;
    originalDnsHost: string | null;

    planId: string | null;
    planName: string | null;
    planLegacyId: string | null;

    zoneCreatedAt: string | null;
    zoneUpdatedAt: string | null;
    zoneActivatedAt: string | null;

    syncedAt: string | null;
}

export interface ZoneIdentifier {
    accountId: string;
    zoneId: string;
}

export interface CreateZoneRequest {
    name: string;
    type?: ZoneType;
}

// Backend allows exactly one property per update.

export type UpdateZoneRequest =
    | {
        paused: boolean;
        type?: never;
        vanityNameServers?: never;
    }
    | {
        type: ZoneType;
        paused?: never;
        vanityNameServers?: never;
    }
    | {
        vanityNameServers: string[];
        paused?: never;
        type?: never;
    };

export interface CreateZoneParams {
    accountId: string;
    body: CreateZoneRequest;
}

export interface UpdateZoneParams
    extends ZoneIdentifier {

    body: UpdateZoneRequest;
}

export interface SyncZonesParams {
    accountId: string;
    removeMissing?: boolean;
}

export interface ZoneNameParams {
    accountId: string;
    name: string;
}

export interface ZoneStatusParams {
    accountId: string;
    status: string;
}

export interface ZoneSettingParams
    extends ZoneIdentifier {

    settingId: string;
}

export type ZoneSettingValue =
    | string
    | number
    | boolean
    | Record<string, unknown>
    | unknown[]
    | null;

export interface CloudflareZoneSetting {

    id: string;
    value: ZoneSettingValue;

    editable?: boolean;

    modified_on?: string | null;

    time_remaining?: number;

    [key: string]: unknown;
}

export interface UpdateZoneSettingParams
    extends ZoneSettingParams {

    body: {
        value: ZoneSettingValue;
    };
}

export type ZoneRawDetails =
    Record<string, unknown>;

export interface ZoneSettingOption {
    label: string;
    value: string | number;
}

export interface ZoneSettingDefinition {

    id: string;
    title: string;
    description: string;

    type: "switch" | "select";

    options?: ZoneSettingOption[];
}

export type ZoneSettingsCategory =
    | "ssl"
    | "network"
    | "caching";