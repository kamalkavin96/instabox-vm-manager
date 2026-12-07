import type {
    CloudflareDnsRecord,
    DnsFieldDefinition,
    DnsRecordType,
} from "../types/dns-record.types";

export {
    formatDate,
    getErrorMessage,
    copyToClipboard,
} from "../../accounts/utils/account.utils";

export const PROXIABLE_RECORD_TYPES = [
    "A",
    "AAAA",
    "CNAME",
];

export const STRUCTURED_RECORD_TYPES = [
    "SRV",
    "CAA",
    "HTTPS",
    "SVCB",
    "TLSA",
];

export const DNS_TTL_OPTIONS = [

    { label: "Auto", value: 1 },

    { label: "60 Seconds", value: 60 },

    { label: "2 Minutes", value: 120 },

    { label: "5 Minutes", value: 300 },

    { label: "10 Minutes", value: 600 },

    { label: "15 Minutes", value: 900 },

    { label: "30 Minutes", value: 1800 },

    { label: "1 Hour", value: 3600 },

    { label: "2 Hours", value: 7200 },

    { label: "5 Hours", value: 18000 },

    { label: "12 Hours", value: 43200 },

    { label: "1 Day", value: 86400 },

];

export const DNS_RECORD_DESCRIPTIONS:
    Record<DnsRecordType, string> = {

    A: "Maps a hostname to an IPv4 address.",

    AAAA: "Maps a hostname to an IPv6 address.",

    CNAME: "Creates an alias for another hostname.",

    MX: "Specifies a mail server.",

    TXT: "Stores text and domain verification data.",

    NS: "Delegates DNS to a nameserver.",

    PTR: "Maps a reverse DNS name to a hostname.",

    SRV: "Defines a network service location.",

    CAA: "Specifies authorized certificate authorities.",

    HTTPS: "Defines HTTPS service binding information.",

    SVCB: "Defines service binding information.",

    TLSA: "Associates a TLS certificate with a service.",

};

export const DNS_CONTENT_PLACEHOLDERS:
    Partial<Record<DnsRecordType, string>> = {

    A: "192.0.2.10",

    AAAA: "2001:db8::1",

    CNAME: "target.example.com",

    MX: "mail.example.com",

    TXT: "v=spf1 -all",

    NS: "ns1.example.com",

    PTR: "host.example.com",

};

export const DNS_STRUCTURED_FIELDS:
    Record<string, DnsFieldDefinition[]> = {

    SRV: [

        {
            name: "priority",
            label: "Priority",
            type: "number",
            min: 0,
            max: 65535,
        },

        {
            name: "weight",
            label: "Weight",
            type: "number",
            min: 0,
            max: 65535,
        },

        {
            name: "port",
            label: "Port",
            type: "number",
            min: 0,
            max: 65535,
        },

        {
            name: "target",
            label: "Target",
            type: "text",
            placeholder: "sip.example.com",
        },

    ],

    CAA: [

        {
            name: "flags",
            label: "Flags",
            type: "number",
            min: 0,
            max: 255,
        },

        {
            name: "tag",
            label: "Tag",
            type: "text",
            placeholder: "issue",
        },

        {
            name: "value",
            label: "Certificate Authority",
            type: "text",
            placeholder: "letsencrypt.org",
        },

    ],

    TLSA: [

        {
            name: "usage",
            label: "Certificate Usage",
            type: "number",
            min: 0,
            max: 3,
        },

        {
            name: "selector",
            label: "Selector",
            type: "number",
            min: 0,
            max: 1,
        },

        {
            name: "matching_type",
            label: "Matching Type",
            type: "number",
            min: 0,
            max: 2,
        },

        {
            name: "certificate",
            label: "Certificate Association Data",
            type: "text",
        },

    ],

    HTTPS: [

        {
            name: "priority",
            label: "Priority",
            type: "number",
            min: 0,
            max: 65535,
        },

        {
            name: "target",
            label: "Target",
            type: "text",
            placeholder: ".",
        },

        {
            name: "value",
            label: "Service Parameters",
            type: "text",
            placeholder: 'alpn="h2,h3"',
        },

    ],

    SVCB: [

        {
            name: "priority",
            label: "Priority",
            type: "number",
            min: 0,
            max: 65535,
        },

        {
            name: "target",
            label: "Target",
            type: "text",
            placeholder: "service.example.com",
        },

        {
            name: "value",
            label: "Service Parameters",
            type: "text",
            placeholder: "port=443",
        },

    ],

};

export function isProxiableType(
    type: string
): boolean {

    return PROXIABLE_RECORD_TYPES.includes(type);
}

export function isStructuredType(
    type: string
): boolean {

    return STRUCTURED_RECORD_TYPES.includes(type);
}

export function formatTtl(
    ttl?: number | null
): string {

    if (ttl == null) return "—";

    if (ttl === 1) return "Auto";

    if (ttl % 86400 === 0) {

        return `${ttl / 86400}d`;
    }

    if (ttl % 3600 === 0) {

        return `${ttl / 3600}h`;
    }

    if (ttl % 60 === 0) {

        return `${ttl / 60}m`;
    }

    return `${ttl}s`;
}

export function getDnsRecordKey(
    record: CloudflareDnsRecord
): string {

    return [
        record.accountId,
        record.zoneId,
        record.recordId,
    ].join(":");
}

export function getDnsRecordContent(
    record: CloudflareDnsRecord
): string {

    return record.content
        ?? (
            record.data
                ? JSON.stringify(record.data)
                : "—"
        );
}

export function isTunnelDnsRecord(
    record: CloudflareDnsRecord
): boolean {

    return record.type === "CNAME"
        && Boolean(
            record.content
                ?.toLowerCase()
                .replace(/\.$/, "")
                .endsWith(".cfargotunnel.com")
        );
}

export function normalizeDnsName(
    name: string,
    zoneName: string
): string {

    const value = name
        .trim()
        .replace(/\.$/, "")
        .toLowerCase();

    const zone = zoneName
        .replace(/\.$/, "")
        .toLowerCase();

    if (value === "@") {

        return zone;
    }

    if (
        value === zone ||
        value.endsWith(`.${zone}`)
    ) {

        return value;
    }

    return `${value}.${zone}`;
}

export function isNameInsideZone(
    name: string,
    zoneName: string
): boolean {

    const zone = zoneName
        .replace(/\.$/, "")
        .toLowerCase();

    const value = name
        .replace(/\.$/, "")
        .toLowerCase();

    return value === zone
        || value.endsWith(`.${zone}`);
}