import { z } from "zod";

export const clientGroupFormSchema = z
  .object({
    title: z.string().min(1).max(255),
    offeringId: z.number().int().positive().nullable(),
    links: z.array(z.object({ url: z.url().max(2048).or(z.literal("")) }))
  })
  .superRefine((values, context) => {
    if (values.offeringId === null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["offeringId"],
        message: "offering-required"
      });
    }
  });
