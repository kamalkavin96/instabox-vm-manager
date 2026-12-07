import { z } from "zod";

import {
    DNS_RECORD_TYPES,
} from "../types/dns-record.types";

import {
    DNS_STRUCTURED_FIELDS,
    isStructuredType,
    isProxiableType,
} from "../utils/dns-record.utils";

export const dnsRecordSchema = z.object({

    type: z.enum(DNS_RECORD_TYPES),

    name: z
        .string()
        .trim()
        .min(1, "Record name is required")
        .max(253)
        .refine(
            (value) =>
                value === "@" ||
                /^[a-zA-Z0-9_.*-]+$/.test(value),

            "Enter a valid DNS name"
        ),

    content: z.string(),

    ttl: z
        .number()
        .int()
        .refine(
            (value) =>
                value === 1 ||
                (value >= 30 && value <= 86400),

            "Enter Auto or a TTL between 30 and 86400 seconds"
        ),

    proxied: z.boolean(),

    priority: z
        .number()
        .int()
        .min(0)
        .max(65535),

    comment: z
        .string()
        .max(500),

    tags: z.string(),

    data: z.record(
        z.string(),
        z.union([
            z.string(),
            z.number(),
        ])
    ),

}).superRefine((values, ctx) => {

    if (
        !isStructuredType(values.type)
        && !values.content.trim()
    ) {

        ctx.addIssue({

            code: "custom",

            path: ["content"],

            message: "Record content is required",

        });
    }

    if (values.type === "A") {

        const parts = values.content.trim().split(".");

        const valid =
            parts.length === 4
            && parts.every(
                (part) =>
                    /^\d{1,3}$/.test(part)
                    && Number(part) <= 255
            );

        if (!valid) {

            ctx.addIssue({

                code: "custom",

                path: ["content"],

                message: "Enter a valid IPv4 address",

            });
        }
    }

    if (
        values.type === "AAAA"
        && (
            !values.content.includes(":")
            || !/^[0-9a-fA-F:.]+$/.test(
                values.content.trim()
            )
        )
    ) {

        ctx.addIssue({

            code: "custom",

            path: ["content"],

            message: "Enter an IPv6 address",

        });
    }

    if (
        values.proxied
        && !isProxiableType(values.type)
    ) {

        ctx.addIssue({

            code: "custom",

            path: ["proxied"],

            message: "This record type cannot be proxied",

        });
    }

    if (
        values.proxied
        && values.ttl !== 1
    ) {

        ctx.addIssue({

            code: "custom",

            path: ["ttl"],

            message: "Proxied records require automatic TTL",

        });
    }

    if (isStructuredType(values.type)) {

        const fields =
            DNS_STRUCTURED_FIELDS[values.type] ?? [];

        for (const field of fields) {

            const value = values.data[field.name];

            const optionalValue =
                field.name === "value"
                && ["HTTPS", "SVCB"].includes(values.type);

            if (
                !optionalValue
                && (
                    value === undefined
                    || String(value).trim() === ""
                )
            ) {

                ctx.addIssue({

                    code: "custom",

                    path: ["data", field.name],

                    message: `${field.label} is required`,

                });

                continue;
            }

            if (field.type === "number") {

                const number = Number(value);

                if (
                    !Number.isInteger(number)
                    || number < (field.min ?? 0)
                    || number > (field.max ?? 65535)
                ) {

                    ctx.addIssue({

                        code: "custom",

                        path: ["data", field.name],

                        message: `Invalid ${field.label}`,

                    });
                }
            }
        }
    }

    if (values.type === "TLSA") {

        const certificate = String(
            values.data.certificate ?? ""
        );

        if (
            !/^[a-fA-F0-9]+$/.test(certificate)
            || certificate.length % 2 !== 0
        ) {

            ctx.addIssue({

                code: "custom",

                path: ["data", "certificate"],

                message: "Enter valid hexadecimal certificate data",

            });
        }
    }

});

export const tunnelDnsSchema = z.object({

    hostname: z
        .string()
        .trim()
        .min(1, "Hostname is required")
        .max(253)
        .refine(
            (value) =>
                value === "@"
                || /^[a-zA-Z0-9.-]+$/.test(value),

            "Enter a valid hostname"
        ),

    tunnelId: z
        .string()
        .uuid("Select a valid tunnel"),

    comment: z
        .string()
        .max(500),

});

export type DnsRecordFormValues =
    z.infer<typeof dnsRecordSchema>;

export type TunnelDnsFormValues =
    z.infer<typeof tunnelDnsSchema>;