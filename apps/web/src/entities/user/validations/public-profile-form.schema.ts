import { z } from "zod";

export const publicProfileFormSchema = z.object({
  displayName: z.string().trim().min(1).max(255),
  bio: z.string().max(10_000),
  publicSlug: z.string().trim().min(1).max(255),
  telegram: z.string().max(64),
  instagram: z.string().max(64),
  whatsapp: z.string().max(64),
  threads: z.string().max(64),
  tiktok: z.string().max(64),
  avatarUrl: z.url().max(100_000).nullable()
});
