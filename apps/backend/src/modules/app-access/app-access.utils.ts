import {
  APP_ACCESS_PRO_STAFF_SEAT_LIMIT,
  APP_ACCESS_TRIAL_DAYS,
  UserAppAccessStatus,
  UserAppAccessType
} from "@verseup/core";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function buildAppAccessEndsAt(startsAt: Date): Date {
  return new Date(startsAt.getTime() + APP_ACCESS_TRIAL_DAYS * MS_PER_DAY);
}

export function buildInitialAppAccessData(startsAt = new Date()) {
  return {
    status: UserAppAccessStatus.Trialing,
    accessType: UserAppAccessType.Pro,
    staffSeatLimit: APP_ACCESS_PRO_STAFF_SEAT_LIMIT,
    startsAt,
    endsAt: buildAppAccessEndsAt(startsAt)
  };
}

export function buildAppUpgradeUrl(frontendUrl: string): string {
  return `${frontendUrl.replace(/\/$/, "")}/upgrade`;
}
