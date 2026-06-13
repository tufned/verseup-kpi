import { z } from "zod";

export const testimonialDtoSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    authorName: z.string().trim().min(1).max(255),
    contact: z.string().trim().min(1).max(255).nullable().default(null),
    content: z.string().trim().min(1).max(2_000),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type TestimonialDto = z.infer<typeof testimonialDtoSchema>;

export const testimonialCreateDtoSchema = testimonialDtoSchema
  .pick({
    authorName: true,
    contact: true,
    content: true
  })
  .strict();

export type TestimonialCreateDto = z.infer<typeof testimonialCreateDtoSchema>;

export const testimonialUpdateDtoSchema = testimonialCreateDtoSchema.partial().strict();

export type TestimonialUpdateDto = z.infer<typeof testimonialUpdateDtoSchema>;
