import {
  AuthProvider,
  Currency,
  LANGUAGE,
  UserAppAccessStatus,
  UserAppAccessType
} from "../enums/index.js";
import { getAppAccessState } from "../utils/user-app-access.js";
import { type PublicUserDto, type UserDto, type UserUpdateDto } from "../validation/user.schema.js";
import {
  workingHourOverridesSchema,
  workingHoursSchema
} from "../validation/working-hour.schema.js";

type AppAccessSource = Omit<NonNullable<UserDto["appAccess"]>, "accessType" | "status"> & {
  status: UserAppAccessStatus | `${UserAppAccessStatus}`;
  accessType?: UserAppAccessType | `${UserAppAccessType}`;
};

type UserSource = Omit<
  UserDto,
  "authProvider" | "appAccess" | "workingHours" | "workingHourOverrides" | "language" | "currency"
> & {
  authProvider: AuthProvider | `${AuthProvider}`;
  language: LANGUAGE | `${LANGUAGE}`;
  currency: string;
  appAccess: AppAccessSource | null;
  workingHours: unknown;
  workingHourOverrides: unknown;
};

type UserPublicSource = Omit<
  Pick<
    UserDto,
    | "id"
    | "bio"
    | "language"
    | "currency"
    | "timeZone"
    | "displayName"
    | "avatarUrl"
    | "publicSlug"
    | "telegram"
    | "instagram"
    | "whatsapp"
    | "threads"
    | "tiktok"
    | "paymentInstructions"
    | "cancellationPolicyHours"
    | "appAccess"
    | "currency"
  >,
  "language" | "appAccess" | "currency"
> & {
  language: LANGUAGE | `${LANGUAGE}`;
  currency: string;
  appAccess: AppAccessSource | null;
};

function normalizeOptionalText(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const normalizedValue = value.trim();

  return normalizedValue.length > 0 ? normalizedValue : null;
}

const userMapper = {
  toDTO(data: UserSource): UserDto {
    return {
      id: data.id,
      email: data.email,
      language: data.language as LANGUAGE,
      currency: data.currency as Currency,
      timeZone: data.timeZone,
      bio: data.bio,
      displayName: data.displayName,
      avatarUrl: data.avatarUrl,
      publicSlug: data.publicSlug,
      isPublicProfileEnabled: data.isPublicProfileEnabled,
      telegram: data.telegram,
      instagram: data.instagram,
      whatsapp: data.whatsapp,
      threads: data.threads,
      tiktok: data.tiktok,
      onboardingReferralSource: data.onboardingReferralSource,
      paymentInstructions: data.paymentInstructions,
      cancellationPolicyHours: data.cancellationPolicyHours,
      workingHours: parseWorkingHours(data.workingHours),
      workingHourOverrides: parseWorkingHourOverrides(data.workingHourOverrides),
      clientRescheduleNoticeHours: data.clientRescheduleNoticeHours,
      appointmentGapMinutes: data.appointmentGapMinutes,
      authProvider:
        data.authProvider === AuthProvider.Google ? AuthProvider.Google : data.authProvider,
      onboardingCompleted: data.onboardingCompleted,
      appAccess: toAppAccessDTO(data.appAccess),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt
    };
  },

  toUpdateDTO(data: UserUpdateDto): UserUpdateDto {
    const dto = {} as UserUpdateDto;

    if (data.email !== undefined) {
      dto.email = data.email.trim().toLowerCase();
    }

    if (data.language !== undefined) {
      dto.language = data.language;
    }

    if (data.currency !== undefined) {
      dto.currency = data.currency;
    }

    if (data.timeZone !== undefined) {
      dto.timeZone = data.timeZone.trim();
    }

    if (data.bio !== undefined) {
      dto.bio = data.bio === null ? null : normalizeOptionalText(data.bio);
    }

    if (data.displayName !== undefined) {
      dto.displayName = data.displayName.trim();
    }

    if (data.avatarUrl !== undefined) {
      dto.avatarUrl = data.avatarUrl === null ? null : data.avatarUrl.trim();
    }

    if (data.publicSlug !== undefined) {
      dto.publicSlug = data.publicSlug.trim();
    }

    if (data.isPublicProfileEnabled !== undefined) {
      dto.isPublicProfileEnabled = data.isPublicProfileEnabled;
    }

    if (data.telegram !== undefined) {
      dto.telegram = data.telegram === null ? null : normalizeOptionalText(data.telegram);
    }

    if (data.instagram !== undefined) {
      dto.instagram = data.instagram === null ? null : normalizeOptionalText(data.instagram);
    }

    if (data.whatsapp !== undefined) {
      dto.whatsapp = data.whatsapp === null ? null : normalizeOptionalText(data.whatsapp);
    }

    if (data.threads !== undefined) {
      dto.threads = data.threads === null ? null : normalizeOptionalText(data.threads);
    }

    if (data.tiktok !== undefined) {
      dto.tiktok = data.tiktok === null ? null : normalizeOptionalText(data.tiktok);
    }

    if (data.onboardingReferralSource !== undefined) {
      dto.onboardingReferralSource =
        data.onboardingReferralSource === null
          ? null
          : normalizeOptionalText(data.onboardingReferralSource);
    }

    if (data.paymentInstructions !== undefined) {
      dto.paymentInstructions =
        data.paymentInstructions === null ? null : normalizeOptionalText(data.paymentInstructions);
    }

    if (data.cancellationPolicyHours !== undefined) {
      dto.cancellationPolicyHours = data.cancellationPolicyHours;
    }

    if (data.workingHours !== undefined) {
      dto.workingHours = data.workingHours;
    }

    if (data.workingHourOverrides !== undefined) {
      dto.workingHourOverrides = data.workingHourOverrides;
    }

    if (data.clientRescheduleNoticeHours !== undefined) {
      dto.clientRescheduleNoticeHours = data.clientRescheduleNoticeHours;
    }

    if (data.appointmentGapMinutes !== undefined) {
      dto.appointmentGapMinutes = data.appointmentGapMinutes;
    }

    return dto;
  },

  toPublicDTO(data: UserPublicSource): PublicUserDto {
    return {
      id: data.id,
      bio: data.bio,
      language: data.language as LANGUAGE,
      currency: data.currency as Currency,
      timeZone: data.timeZone,
      displayName: data.displayName,
      avatarUrl: data.avatarUrl,
      publicSlug: data.publicSlug,
      telegram: data.telegram,
      instagram: data.instagram,
      whatsapp: data.whatsapp,
      threads: data.threads,
      tiktok: data.tiktok,
      paymentInstructions: data.paymentInstructions,
      cancellationPolicyHours: data.cancellationPolicyHours,
      hasActiveSubscription: hasActiveSubscription(data.appAccess)
    };
  }
};

function hasActiveSubscription(appAccess: AppAccessSource | null): boolean {
  if (appAccess?.status !== UserAppAccessStatus.Active) {
    return false;
  }

  return getAppAccessState(appAccess).hasAccess;
}

function toAppAccessDTO(data: AppAccessSource | null): UserDto["appAccess"] {
  if (!data) {
    return null;
  }

  return {
    id: data.id,
    status: data.status as UserAppAccessStatus,
    accessType: (data.accessType ?? UserAppAccessType.Pro) as UserAppAccessType,
    staffSeatLimit: data.staffSeatLimit,
    offerKey: data.offerKey,
    currentPeriodPriceCents: data.currentPeriodPriceCents,
    renewalPriceCents: data.renewalPriceCents,
    renewalPriceAfterPromoCents: data.renewalPriceAfterPromoCents,
    promoEndsAt: data.promoEndsAt,
    billingPeriodDays: data.billingPeriodDays,
    priceLockedAt: data.priceLockedAt,
    startsAt: data.startsAt,
    endsAt: data.endsAt,
    reminderSentAt: data.reminderSentAt,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt
  };
}

function parseWorkingHours(value: unknown): UserDto["workingHours"] {
  const parsed = workingHoursSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

function parseWorkingHourOverrides(value: unknown): UserDto["workingHourOverrides"] {
  const parsed = workingHourOverridesSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

export default userMapper;
