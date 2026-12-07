export const DNS_RECORD_TYPES = [
    "A",
    "AAAA",
    "CNAME",
    "MX",
    "TXT",
    "NS",
    "PTR",
    "SRV",
    "CAA",
    "HTTPS",
    "SVCB",
    "TLSA",
] as const;

export type DnsRecordType =
    typeof DNS_RECORD_TYPES[number];

export interface CloudflareDnsRecord {

    id: number;

    accountId: string;

    zoneId: string;
    zoneName: string | null;

    recordId: string;

    name: string;
    type: string;

    content: string | null;

    ttl: number | null;

    proxied: boolean | null;
    proxiable: boolean | null;

    priority: number | null;

    comment: string | null;

    tags: string[] | null;

    data: Record<string, unknown> | null;

    settings: Record<string, unknown> | null;

    recordCreatedAt: string | null;

    recordUpdatedAt: string | null;

    syncedAt: string | null;
}

export interface DnsZoneIdentifier {

    accountId: string;

    zoneId: string;
}

export interface DnsRecordIdentifier
    extends DnsZoneIdentifier {

    recordId: string;
}

export interface DnsRecordRequest {

    type?: string;

    name?: string;

    content?: string;

    ttl?: number;

    proxied?: boolean;

    priority?: number;

    comment?: string;

    tags?: string[];

    data?: Record<string, unknown>;

    settings?: Record<string, unknown>;
}

export interface CreateDnsRecordParams
    extends DnsZoneIdentifier {

    body: DnsRecordRequest;
}

export interface UpdateDnsRecordParams
    extends DnsRecordIdentifier {

    body: DnsRecordRequest;
}

export interface DnsRecordTypeParams
    extends DnsZoneIdentifier {

    type: string;
}

export interface SyncDnsRecordsParams
    extends DnsZoneIdentifier {

    removeMissing?: boolean;
}

export interface UpdateDnsProxyParams
    extends DnsRecordIdentifier {

    proxied: boolean;
}

export interface CreateTunnelDnsRequest {

    hostname: string;

    tunnelId: string;

    comment?: string;
}

export interface CreateTunnelDnsParams
    extends DnsZoneIdentifier {

    body: CreateTunnelDnsRequest;
}

export interface DnsBatchRequest {

    deletes?: {
        id: string;
    }[];

    patches?: (
        DnsRecordRequest & { id: string }
    )[];

    puts?: (
        DnsRecordRequest & { id: string }
    )[];

    posts?: DnsRecordRequest[];
}

export interface DnsBatchParams
    extends DnsZoneIdentifier {

    body: DnsBatchRequest;
}

export type DnsRecordRawDetails =
    Record<string, unknown>;

export type DnsProxyFilter =
    "all" | "proxied" | "dns-only";

export interface DnsFieldDefinition {

    name: string;

    label: string;

    type: "text" | "number";

    placeholder?: string;

    min?: number;

    max?: number;
}