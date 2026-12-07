import type {
    ZoneSettingsCategory,
    ZoneSettingDefinition,
} from "../types/zone.types";

export {
    formatDate,
    getErrorMessage,
    copyToClipboard,
} from "../../accounts/utils/account.utils";

export function formatZoneStatus(
    status?: string | null
): string {

    if (!status) {
        return "Unknown";
    }

    return status.charAt(0).toUpperCase()
        + status.slice(1);
}

export function formatZoneType(
    type?: string | null
): string {

    switch (type) {

        case "full":
            return "Full DNS Setup";

        case "partial":
            return "Partial / CNAME Setup";

        case "secondary":
            return "Secondary DNS";

        case "internal":
            return "Internal DNS";

        default:
            return type ?? "Unknown";
    }
}

export function formatDevelopmentMode(
    seconds?: number | null
): string {

    if (seconds == null) {
        return "Unknown";
    }

    if (seconds <= 0) {
        return "Disabled";
    }

    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor(
        (seconds % 3600) / 60
    );

    return `${hours}h ${minutes}m remaining`;
}

export const ZONE_TYPE_OPTIONS = [

    {
        value: "full",
        label: "Full DNS Setup",
        description: "Cloudflare manages authoritative DNS.",
    },

    {
        value: "partial",
        label: "Partial / CNAME Setup",
        description: "Keep an external authoritative DNS provider.",
    },

    {
        value: "secondary",
        label: "Secondary DNS",
        description: "Use Cloudflare as a secondary DNS provider.",
    },

    {
        value: "internal",
        label: "Internal DNS",
        description: "Manage internal DNS zones.",
    },

] as const;

export const ZONE_SETTINGS: Record<
    ZoneSettingsCategory,
    ZoneSettingDefinition[]
> = {

    ssl: [

        {
            id: "ssl",
            title: "SSL/TLS Encryption Mode",
            description:
                "Controls encryption between visitors, Cloudflare and the origin.",
            type: "select",

            options: [
                { label: "Off", value: "off" },
                { label: "Flexible", value: "flexible" },
                { label: "Full", value: "full" },
                { label: "Full (Strict)", value: "strict" },
            ],
        },

        {
            id: "always_use_https",
            title: "Always Use HTTPS",
            description:
                "Redirect incoming HTTP requests to HTTPS.",
            type: "switch",
        },

        {
            id: "automatic_https_rewrites",
            title: "Automatic HTTPS Rewrites",
            description:
                "Rewrite eligible HTTP resource references to HTTPS.",
            type: "switch",
        },

        {
            id: "min_tls_version",
            title: "Minimum TLS Version",
            description:
                "Minimum TLS protocol version accepted from visitors.",
            type: "select",

            options: [
                { label: "TLS 1.0", value: "1.0" },
                { label: "TLS 1.1", value: "1.1" },
                { label: "TLS 1.2", value: "1.2" },
                { label: "TLS 1.3", value: "1.3" },
            ],
        },

        {
            id: "tls_1_3",
            title: "TLS 1.3",
            description:
                "Configure TLS 1.3 support.",
            type: "select",

            options: [
                { label: "Disabled", value: "off" },
                { label: "Enabled", value: "on" },
                { label: "Enabled with 0-RTT", value: "zrt" },
            ],
        },

    ],

    network: [

        {
            id: "http2",
            title: "HTTP/2",
            description: "Enable HTTP/2 support.",
            type: "switch",
        },

        {
            id: "http3",
            title: "HTTP/3 (QUIC)",
            description: "Enable HTTP/3 support.",
            type: "switch",
        },

        {
            id: "websockets",
            title: "WebSockets",
            description:
                "Allow WebSocket connections through Cloudflare.",
            type: "switch",
        },

        {
            id: "ipv6",
            title: "IPv6 Compatibility",
            description:
                "Enable IPv6 connectivity for visitors.",
            type: "switch",
        },

        {
            id: "0rtt",
            title: "0-RTT Connection Resumption",
            description:
                "Reduce connection latency for returning clients.",
            type: "switch",
        },

        {
            id: "grpc",
            title: "gRPC",
            description:
                "Allow supported gRPC connections.",
            type: "switch",
        },

    ],

    caching: [

        {
            id: "cache_level",
            title: "Caching Level",
            description:
                "Configure Cloudflare's default caching behavior.",
            type: "select",

            options: [
                {
                    label: "Standard",
                    value: "aggressive",
                },
                {
                    label: "Ignore Query String",
                    value: "basic",
                },
                {
                    label: "No Query String",
                    value: "simplified",
                },
            ],
        },

        {
            id: "browser_cache_ttl",
            title: "Browser Cache TTL",
            description:
                "Control how long eligible resources remain cached in browsers.",
            type: "select",

            options: [
                { label: "Respect Existing Headers", value: 0 },
                { label: "30 Minutes", value: 1800 },
                { label: "1 Hour", value: 3600 },
                { label: "2 Hours", value: 7200 },
                { label: "4 Hours", value: 14400 },
                { label: "1 Day", value: 86400 },
                { label: "1 Week", value: 604800 },
                { label: "1 Month", value: 2678400 },
                { label: "1 Year", value: 31536000 },
            ],
        },

        {
            id: "development_mode",
            title: "Development Mode",
            description:
                "Temporarily bypass Cloudflare edge caching.",
            type: "switch",
        },

    ],

};