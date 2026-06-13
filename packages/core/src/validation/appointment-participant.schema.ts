import { z } from "zod";
import { clientOfferingDetailsDtoSchema } from "./client-offering.schema.js";
import { clientDtoSchema } from "./client.schema.js";

export const appointmentParticipantDtoSchema = z
  .object({
    id: z.number().int().positive(),
    appointmentId: z.number().int().positive(),
    clientOfferingId: z.number().int().positive(),
    client: clientDtoSchema,
    clientOffering: clientOfferingDetailsDtoSchema
  })
  .strict();

export type AppointmentParticipantDto = z.infer<typeof appointmentParticipantDtoSchema>;
