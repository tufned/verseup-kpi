import type { WorkingHourDto } from "@verseup/core";

export const ONBOARDING_STEPS = [
  "referral",
  "profile",
  "services",
  "schedule",
  "payments",
  "cancellation",
  "launch"
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const DEFAULT_WORKING_HOURS: WorkingHourDto[] = [1, 2, 3, 4, 5].map((weekday) => ({
  weekday,
  startTime: "09:00",
  endTime: "17:00"
}));
