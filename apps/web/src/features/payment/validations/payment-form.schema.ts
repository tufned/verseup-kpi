import { z } from "zod";

export const paymentFormSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email().trim()
});

export type PaymentFormValues = z.infer<typeof paymentFormSchema>;
