import { z } from "zod";

export const staffFormSchema = z.object({
  avatar: z.string().min(1).nullable(),
  name: z.string().min(1).max(255),
  email: z.email().or(z.literal("")).nullable(),
  telegram: z.string().max(64).or(z.literal("")).nullable(),
  instagram: z.string().max(64).or(z.literal("")).nullable(),
  whatsapp: z.string().max(64).or(z.literal("")).nullable()
});
