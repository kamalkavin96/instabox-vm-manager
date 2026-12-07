import { z } from "zod";

export const compartmentSchema = z.object({

    parentCompartmentId: z.string()
        .min(1, "Parent compartment is required"),

    name: z.string()
        .trim()
        .min(1, "Name is required")
        .max(100)
        .regex(
            /^[a-zA-Z0-9_.-]+$/,
            "Use letters, numbers, hyphens, periods or underscores",
        ),

    description: z.string()
        .trim()
        .min(1, "Description is required")
        .max(400),
});

export type CompartmentFormValues = z.infer<
    typeof compartmentSchema
>;