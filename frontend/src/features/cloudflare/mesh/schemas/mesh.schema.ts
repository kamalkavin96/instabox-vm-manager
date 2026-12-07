import { z } from "zod";

export const meshNodeSchema = z.object({

    name: z.string()
        .trim()
        .min(1, "Node name is required")
        .max(255, "Maximum 255 characters"),

    ha: z.boolean(),

});

export type MeshNodeFormValues =
    z.infer<typeof meshNodeSchema>;