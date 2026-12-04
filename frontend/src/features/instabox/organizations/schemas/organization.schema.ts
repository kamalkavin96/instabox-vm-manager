import { z } from "zod";

export const organizationNameSchema = z
    .string()
    .trim()
    .min(1, "Organization name is required.");

export const apiKeySchema = z
    .string()
    .trim()
    .min(1, "API key is required.");

export const createOrganizationSchema = z.object({

    organizationName: organizationNameSchema,

    apiKey: apiKeySchema,

});

export const renameOrganizationSchema = z.object({

    organizationName: organizationNameSchema,

});

export const syncOrganizationSchema = z.object({

    apiKey: apiKeySchema,

});

export type CreateOrganizationFormValues =
    z.infer<typeof createOrganizationSchema>;

export type RenameOrganizationFormValues =
    z.infer<typeof renameOrganizationSchema>;

export type SyncOrganizationFormValues =
    z.infer<typeof syncOrganizationSchema>;