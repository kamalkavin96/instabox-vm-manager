import { z } from "zod";

export const addAccountSchema = z.object({
    apiKey: z
        .string()
        .trim()
        .min(1, "API key is required")
        .startsWith("hf_", "Invalid Hugging Face API key"),
});

export type AddAccountFormValues = z.infer<
    typeof addAccountSchema
>;