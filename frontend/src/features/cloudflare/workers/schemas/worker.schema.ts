import { z } from "zod";

export const workerNameSchema = z
    .string()
    .trim()
    .min(1, "Worker name is required")
    .max(63, "Maximum 63 characters")
    .regex(
        /^[a-z0-9][a-z0-9-]*$/,
        "Use lowercase letters, numbers and hyphens"
    );

export const createWorkerSchema = z.object({
    accountId: z.string().min(1, "Select an account"),
    name: workerNameSchema,
    logpush: z.boolean(),
    observabilityEnabled: z.boolean(),
    tags: z.string(),
});

export const updateWorkerSchema = z.object({
    name: workerNameSchema,
    logpush: z.boolean(),
    observabilityEnabled: z.boolean(),
    tags: z.string(),
});

export const workerSecretSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Secret name is required")
        .regex(
            /^[A-Za-z_][A-Za-z0-9_]*$/,
            "Use a valid environment variable name"
        ),

    text: z.string().min(1, "Secret value is required"),
});

export type CreateWorkerForm = z.infer<
    typeof createWorkerSchema
>;

export type UpdateWorkerForm = z.infer<
    typeof updateWorkerSchema
>;

export type WorkerSecretForm = z.infer<
    typeof workerSecretSchema
>;