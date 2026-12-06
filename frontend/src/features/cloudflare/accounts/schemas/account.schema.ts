import { z } from "zod";

const apiTokenSchema = z
    .string()
    .trim()
    .min(1, "API token is required")
    .max(2048, "API token is too long");

export const discoverAccountSchema = z.object({
    apiToken: apiTokenSchema,
});

export const createAccountSchema = z.object({
    accountId: z.string().trim().min(1, "Select an account"),
    apiToken: apiTokenSchema,
});

export const updateAccountSchema = z.object({
    apiToken: apiTokenSchema,
});

export type DiscoverAccountForm = z.infer<
    typeof discoverAccountSchema
>;

export type CreateAccountForm = z.infer<
    typeof createAccountSchema
>;

export type UpdateAccountForm = z.infer<
    typeof updateAccountSchema
>;