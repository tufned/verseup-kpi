import { z } from "zod";
import {
  AppointmentStatus,
  AppointmentType,
  Currency,
  StaffCompensationMode
} from "../enums/index.js";
import { appointmentParticipantDtoSchema } from "./appointment-participant.schema.js";
import { clientGroupDtoSchema } from "./client-group.schema.js";
import { offeringDtoSchema } from "./offering.schema.js";

const TIME_OF_DAY_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function hasValidAppointmentRange(startsAt: Date, endsAt: Date): boolean {
  return startsAt.getTime() < endsAt.getTime();
}

function validateAppointmentCreateFields(
  value: {
    startsAt: Date;
    endsAt: Date;
    type: AppointmentType;
    clientOfferingId?: number;
    groupId?: number;
  },
  ctx: z.RefinementCtx
) {
  if (!hasValidAppointmentRange(value.startsAt, value.endsAt)) {
    ctx.addIssue({
      code: "custom",
      path: ["endsAt"],
      message: "Appointment end time must be later than start time"
    });
  }

  if (value.type === AppointmentType.Individual) {
    if (value.clientOfferingId === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["clientOfferingId"],
        message: "Individual appointments require a client offering"
      });
    }

    if (value.groupId !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["groupId"],
        message: "Individual appointments cannot target a group"
      });
    }
  }

  if (value.type === AppointmentType.Group) {
    if (value.groupId === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["groupId"],
        message: "Group appointments require a group"
      });
    }

    if (value.clientOfferingId !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["clientOfferingId"],
        message: "Group appointments cannot target a client offering directly"
      });
    }
  }
}

export const appointmentMutationScopeSchema = z.enum(["single", "thisAndFollowing"]);
export type AppointmentMutationScope = z.infer<typeof appointmentMutationScopeSchema>;

export const appointmentWeekdayTimeDtoSchema = z
  .object({
    weekday: z.number().int().min(0).max(6),
    startTime: z.string().regex(TIME_OF_DAY_REGEX, "Invalid time")
  })
  .strict();

export type AppointmentWeekdayTimeDto = z.infer<typeof appointmentWeekdayTimeDtoSchema>;

export const appointmentRecurrenceDtoSchema = z
  .object({
    enabled: z.boolean(),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7),
    weekdayTimes: z.array(appointmentWeekdayTimeDtoSchema).max(7).optional()
  })
  .strict()
  .superRefine((value, ctx) => {
    const seenWeekdays = new Set<number>();
    const weekdayTimes = value.weekdayTimes ?? [];
    const effectiveWeekdays =
      weekdayTimes.length > 0 ? weekdayTimes.map((row) => row.weekday) : value.weekdays;

    effectiveWeekdays.forEach((weekday, index) => {
      if (seenWeekdays.has(weekday)) {
        ctx.addIssue({
          code: "custom",
          path: weekdayTimes.length > 0 ? ["weekdayTimes", index, "weekday"] : ["weekdays", index],
          message: "Duplicate weekday"
        });
        return;
      }

      seenWeekdays.add(weekday);
    });

    if (weekdayTimes.length > 0) {
      const weekdaySet = new Set(value.weekdays);

      if (
        weekdaySet.size !== seenWeekdays.size ||
        [...seenWeekdays].some((weekday) => !weekdaySet.has(weekday))
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["weekdays"],
          message: "Weekdays must match weekday times"
        });
      }
    }

    if (value.enabled && effectiveWeekdays.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["weekdays"],
        message: "Recurring appointments require at least one weekday"
      });
    }
  });

export type AppointmentRecurrenceDto = z.infer<typeof appointmentRecurrenceDtoSchema>;

export const appointmentSeriesSnapshotDtoSchema = z
  .object({
    id: z.number().int().positive(),
    timeZone: z.string(),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7),
    weekdayTimes: z.array(appointmentWeekdayTimeDtoSchema).max(7),
    startTime: z.string().regex(TIME_OF_DAY_REGEX, "Invalid time"),
    durationMinutes: z.number().int().positive(),
    startDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endsBeforeDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
  })
  .strict();

export type AppointmentSeriesSnapshotDto = z.infer<typeof appointmentSeriesSnapshotDtoSchema>;

const appointmentEntityDtoSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    groupId: z.number().int().positive().nullable(),
    offeringId: z.number().int().positive(),
    seriesId: z.number().int().positive().nullable(),
    seriesOccurrenceDateKey: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    series: appointmentSeriesSnapshotDtoSchema.nullable(),
    isSeriesOverride: z.boolean(),
    type: z.enum(AppointmentType),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    cancelledAt: z.coerce.date().nullable(),
    topic: z.string().max(255),
    status: z.enum(AppointmentStatus),
    note: z.string().max(10_000).nullable(),
    publicNote: z.string().max(10_000).nullable(),
    clientRescheduleComment: z.string().max(10_000).nullable(),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export const appointmentStaffSummaryDtoSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string().min(1).max(255),
    avatar: z.string().min(1).nullable()
  })
  .strict();

export type AppointmentStaffSummaryDto = z.infer<typeof appointmentStaffSummaryDtoSchema>;

export const appointmentStaffCompensationDtoSchema = z
  .object({
    mode: z.enum(StaffCompensationMode),
    value: z.number().nonnegative(),
    amount: z.number().nonnegative(),
    currency: z.enum(Currency)
  })
  .strict();

export type AppointmentStaffCompensationDto = z.infer<typeof appointmentStaffCompensationDtoSchema>;

export const appointmentDtoSchema = appointmentEntityDtoSchema
  .extend({
    cancellationPolicyApplied: z.boolean(),
    completionManuallyUnmarked: z.boolean(),
    offering: offeringDtoSchema,
    group: clientGroupDtoSchema.nullable(),
    staff: appointmentStaffSummaryDtoSchema.nullable(),
    staffCompensation: appointmentStaffCompensationDtoSchema.nullable(),
    participants: z.array(appointmentParticipantDtoSchema)
  })
  .strict();

export type AppointmentDto = z.infer<typeof appointmentDtoSchema>;

const appointmentEditableFieldsSchema = z
  .object({
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    topic: z.string().max(255),
    note: z.string().max(10_000).nullable(),
    publicNote: z.string().max(10_000).nullable()
  })
  .strict();

export const appointmentUpdateDtoSchema = appointmentEditableFieldsSchema
  .partial()
  .extend({
    scope: appointmentMutationScopeSchema.optional()
  })
  .strict();
export type AppointmentUpdateDto = z.infer<typeof appointmentUpdateDtoSchema>;

const appointmentCreateFieldsSchema = appointmentEditableFieldsSchema
  .extend({
    type: z.enum(AppointmentType),
    clientOfferingId: z.number().int().positive().optional(),
    groupId: z.number().int().positive().optional()
  })
  .strict();

export const appointmentCreateDtoSchema = appointmentCreateFieldsSchema.superRefine((value, ctx) =>
  validateAppointmentCreateFields(value, ctx)
);

export type AppointmentCreateDto = z.infer<typeof appointmentCreateDtoSchema>;

export const appointmentSeriesCreateDtoSchema = appointmentCreateFieldsSchema
  .extend({
    recurrence: appointmentRecurrenceDtoSchema
  })
  .strict()
  .superRefine((value, ctx) => {
    validateAppointmentCreateFields(value, ctx);

    if (!value.recurrence.enabled) {
      ctx.addIssue({
        code: "custom",
        path: ["recurrence", "enabled"],
        message: "Recurring appointment series must enable recurrence"
      });
    }
  });

export type AppointmentSeriesCreateDto = z.infer<typeof appointmentSeriesCreateDtoSchema>;

export const appointmentSeriesCreateResultDtoSchema = z
  .object({
    appointments: z.array(appointmentDtoSchema)
  })
  .strict();

export type AppointmentSeriesCreateResultDto = z.infer<
  typeof appointmentSeriesCreateResultDtoSchema
>;

export const appointmentCancelDtoSchema = z
  .object({
    applyCancellationPolicy: z.boolean().optional(),
    clientCancellationComment: z.string().max(10_000).nullable().optional(),
    scope: appointmentMutationScopeSchema.optional()
  })
  .strict();

export type AppointmentCancelDto = z.infer<typeof appointmentCancelDtoSchema>;

export const appointmentRescheduleDtoSchema = z
  .object({
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    applyCancellationPolicy: z.boolean().optional(),
    clientRescheduleComment: z.string().max(10_000).nullable().optional(),
    scope: appointmentMutationScopeSchema.optional(),
    recurrence: appointmentRecurrenceDtoSchema.optional()
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!hasValidAppointmentRange(value.startsAt, value.endsAt)) {
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "Appointment end time must be later than start time"
      });
    }

    if (value.recurrence !== undefined && value.scope !== "thisAndFollowing") {
      ctx.addIssue({
        code: "custom",
        path: ["recurrence"],
        message: "Recurrence can only be changed with this and following scope"
      });
    }
  });

export type AppointmentRescheduleDto = z.infer<typeof appointmentRescheduleDtoSchema>;

export const appointmentRescheduleResultDtoSchema = z
  .object({
    appointment: appointmentDtoSchema,
    replacementAppointment: appointmentDtoSchema.nullable()
  })
  .strict();

export type AppointmentRescheduleResultDto = z.infer<typeof appointmentRescheduleResultDtoSchema>;

export const appointmentUndoChargeResultDtoSchema = z
  .object({
    appointment: appointmentDtoSchema.nullable()
  })
  .strict();

export type AppointmentUndoChargeResultDto = z.infer<typeof appointmentUndoChargeResultDtoSchema>;

export const appointmentAvailabilityBlockDtoSchema = z
  .object({
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date()
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!hasValidAppointmentRange(value.startsAt, value.endsAt)) {
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "Availability block end time must be later than start time"
      });
    }
  });

export type AppointmentAvailabilityBlockDto = z.infer<typeof appointmentAvailabilityBlockDtoSchema>;
