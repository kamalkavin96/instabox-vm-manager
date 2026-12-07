import { z } from "zod";

export const oracleTenancySchema = z.object({

    accountName: z.string()
        .trim()
        .min(1, "Account name is required")
        .max(255),

    tenancyId: z.string()
        .trim()
        .regex(
            /^ocid1\.tenancy\..+$/,
            "Invalid tenancy OCID",
        ),

    userId: z.string()
        .trim()
        .regex(
            /^ocid1\.user\..+$/,
            "Invalid user OCID",
        ),

    fingerprint: z.string()
        .trim()
        .regex(
            /^(?:[0-9a-fA-F]{2}:){15}[0-9a-fA-F]{2}$/,
            "Invalid API key fingerprint",
        ),

    region: z.string()
        .trim()
        .min(1, "Region is required")
        .max(100),

    privateKey: z.string()
        .min(1, "Private key is required")
        .max(32768)
        .refine(
            (value) => {
                const normalized = value
                    .replace(/\\n/g, "\n")
                    .trim();

                return (
                    normalized.startsWith("-----BEGIN ") &&
                    normalized.includes("PRIVATE KEY-----") &&
                    normalized.includes("-----END ")
                );
            },
            "Invalid PEM private key",
        ),

    passphrase: z.string().max(1024),
});

export type OracleTenancyFormValues = z.infer<
    typeof oracleTenancySchema
>;