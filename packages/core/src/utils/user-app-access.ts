import { UserAppAccessStatus, UserAppAccessType } from "../enums/index.js";
import {
  APP_ACCESS_PRO_STAFF_SEAT_LIMIT,
  APP_ACCESS_TEAMS_INCLUDED_STAFF_SEATS
} from "./app-access/constants.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const TRIAL_ENDING_NOTICE_WINDOW_MS = MS_PER_DAY;

type DateInput = Date | string | null;

export interface UserAppAccessStateSource {
  status: UserAppAccessStatus | `${UserAppAccessStatus}`;
  accessType?: UserAppAccessType | `${UserAppAccessType}`;
  staffSeatLimit?: number | null;
  endsAt: DateInput;
}

export interface UserWithAppAccessStateSource {
  appAccess: UserAppAccessStateSource | null;
}

export interface UserAppAccessState {
  hasAccess: boolean;
  hasTeamsAccess: boolean;
  accessType: UserAppAccessType | `${UserAppAccessType}`;
  staffSeatLimit: number;
  isTrial: boolean;
  isPendingManualReview: boolean;
  isPaymentRequired: boolean;
  trialDaysLeft: number;
  endsAt: Date | null;
  shouldShowTrialEndingNotice: boolean;
}

export function getUserAppAccessState(
  user: UserWithAppAccessStateSource,
  now = new Date()
): UserAppAccessState {
  return getAppAccessState(user.appAccess, now);
}

export function getAppAccessState(
  appAccess: UserAppAccessStateSource | null,
  now = new Date()
): UserAppAccessState {
  const status = appAccess?.status ?? UserAppAccessStatus.PaymentRequired;
  const accessType = appAccess?.accessType ?? UserAppAccessType.Pro;
  const staffSeatLimit = getAppAccessStaffSeatLimit({
    accessType,
    staffSeatLimit: appAccess?.staffSeatLimit ?? null
  });
  const endsAt = toDate(appAccess?.endsAt ?? null);
  const msUntilEnds = endsAt ? endsAt.getTime() - now.getTime() : 0;
  const trialDaysLeft = Math.max(0, Math.ceil(msUntilEnds / MS_PER_DAY));
  const hasFiniteAccess = Boolean(endsAt && msUntilEnds > 0);
  const isTrialStatus = status === UserAppAccessStatus.Trialing;
  const isPendingManualReview = status === UserAppAccessStatus.PendingManualReview;
  const isActive = status === UserAppAccessStatus.Active;
  const finiteAccessCanGrantAccess = (isTrialStatus || isPendingManualReview) && hasFiniteAccess;
  const hasAccess = isActive ? endsAt === null || hasFiniteAccess : finiteAccessCanGrantAccess;

  return {
    hasAccess,
    hasTeamsAccess: isActive && hasAccess && accessType === UserAppAccessType.Teams,
    accessType,
    staffSeatLimit,
    isTrial: isTrialStatus && hasFiniteAccess,
    isPendingManualReview,
    isPaymentRequired: !hasAccess,
    trialDaysLeft,
    endsAt,
    shouldShowTrialEndingNotice:
      isTrialStatus &&
      hasFiniteAccess &&
      msUntilEnds > 0 &&
      msUntilEnds <= TRIAL_ENDING_NOTICE_WINDOW_MS
  };
}

export function getAppAccessStaffSeatLimit(appAccess: {
  accessType?: UserAppAccessType | `${UserAppAccessType}`;
  staffSeatLimit?: number | null;
}): number {
  if (appAccess.accessType !== UserAppAccessType.Teams) {
    return APP_ACCESS_PRO_STAFF_SEAT_LIMIT;
  }

  const seatLimit = appAccess.staffSeatLimit ?? APP_ACCESS_TEAMS_INCLUDED_STAFF_SEATS;

  return Math.max(0, Math.floor(seatLimit));
}

function toDate(value: DateInput): Date | null {
  if (value === null) {
    return null;
  }

  return value instanceof Date ? value : new Date(value);
}
