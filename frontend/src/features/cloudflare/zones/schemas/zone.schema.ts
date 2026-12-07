import { z } from "zod";

export const zoneTypeSchema = z.enum([
    "full",
    "partial",
    "secondary",
    "internal",
]);

export const createZoneSchema = z.object({

    name: z
        .string()
        .trim()
        .min(1, "Domain name is required")
        .max(253, "Domain name is too long")
        .refine(
            (value) =>
                value.includes(".") &&
                !value.includes("://") &&
                !/[\/:\s?#]/.test(value),

            "Enter a domain name such as example.com"
        ),

    type: zoneTypeSchema,

});

export const updateZoneTypeSchema = z.object({

    type: zoneTypeSchema,

});

export const vanityNameServersSchema = z.object({

    nameservers: z
        .string()
        .trim()
        .refine(
            (value) =>
                value.length === 0 ||
                value
                    .split(/[\n,]+/)
                    .filter(Boolean)
                    .every((server) =>
                        /^[a-zA-Z0-9.-]+$/.test(server.trim())
                        && server.includes(".")
                    ),

            "Enter valid nameserver hostnames"
        ),

});

export type CreateZoneFormValues =
    z.infer<typeof createZoneSchema>;

export type UpdateZoneTypeFormValues =
    z.infer<typeof updateZoneTypeSchema>;

export type VanityNameServersFormValues =
    z.infer<typeof vanityNameServersSchema>;