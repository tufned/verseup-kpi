import { z } from "zod";
import { isValidTimeZone } from "../utils/time-zone.js";

export const timeZoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .refine(isValidTimeZone, "Invalid time zone");

export type TimeZoneDto = z.infer<typeof timeZoneSchema>;
