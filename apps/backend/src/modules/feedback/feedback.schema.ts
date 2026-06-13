import { z } from "zod";

export const feedbackCreateDtoSchema = z.object({
  message: z.string().trim().min(1).max(5000)
});

export type FeedbackCreateDto = z.infer<typeof feedbackCreateDtoSchema>;
