import { z } from "zod";

export const renamePortSchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Port name is required."),

    rotateToken: z.boolean(),
});

export type RenamePortFormValues =
    z.infer<typeof renamePortSchema>;