import { z } from "zod";

export const tunnelNameSchema = z.object({

    name: z
        .string()
        .trim()
        .min(1, "Tunnel name is required")
        .max(255, "Maximum 255 characters allowed"),

});

export type TunnelNameFormValues =
    z.infer<typeof tunnelNameSchema>;