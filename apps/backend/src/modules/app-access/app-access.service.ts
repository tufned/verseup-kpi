import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  SUPPORT_EMAIL,
  LANGUAGE,
  UserAppAccessStatus,
  buildAppAccessPricingSnapshot,
  getAppAccessOfferConfig,
  getAppAccessState,
  getDefaultAppAccessOfferConfig,
  getUserAppAccessState,
  userMapper,
  type AppAccessRequestDto,
  type UserDto
} from "@verseup/core";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { buildAppAccessTrialEndingReminderEmail } from "../email/templates/reminders/app-access-trial-ending.template";
import { buildAppUpgradeUrl, buildInitialAppAccessData } from "./app-access.utils";

const TRIAL_REMINDER_WINDOW_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class AppAccessService {
  private readonly logger = new Logger(AppAccessService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService
  ) {}

  async userHasAppAccess(userId: number, now = new Date()): Promise<boolean> {
    const appAccess = await this.ensureAppAccessForUser(userId, now);

    if (!appAccess) {
      return false;
    }

    const access = getAppAccessState(appAccess, now);

    if (
      !access.hasAccess &&
      appAccess.status === UserAppAccessStatus.Trialing &&
      appAccess.endsAt &&
      appAccess.endsAt.getTime() <= now.getTime()
    ) {
      await this.prisma.appAccess.updateMany({
        where: { id: appAccess.id, status: UserAppAccessStatus.Trialing },
        data: { status: UserAppAccessStatus.PaymentRequired }
      });
    }

    return access.hasAccess;
  }

  async userHasActiveTeamsAccess(userId: number, now = new Date()): Promise<boolean> {
    const appAccess = await this.ensureAppAccessForUser(userId, now);

    if (!appAccess) {
      return false;
    }

    return getAppAccessState(appAccess, now).hasTeamsAccess;
  }

  async requestManualReview(userId: number, dto: AppAccessRequestDto): Promise<UserDto> {
    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { appAccess: true }
    });

    if (!currentUser) {
      throw new NotFoundException("User not found");
    }

    if (
      currentUser.appAccess &&
      currentUser.appAccess.status === UserAppAccessStatus.Active &&
      getUserAppAccessState(currentUser).hasAccess
    ) {
      throw new ConflictException("App access is already active");
    }

    const offer = getAppAccessOfferConfig(dto.offerKey);
    const isAssignedPrivateOffer = currentUser.appAccess?.offerKey === dto.offerKey;

    if (!offer || (!offer.isPublic && !isAssignedPrivateOffer)) {
      throw new BadRequestException("Unsupported app access offer");
    }

    const pricingSnapshot = buildAppAccessPricingSnapshot(offer);

    await this.prisma.appAccess.upsert({
      where: { userId },
      create: {
        userId,
        ...buildInitialAppAccessData(),
        status: UserAppAccessStatus.PendingManualReview,
        ...pricingSnapshot
      },
      update: {
        status: UserAppAccessStatus.PendingManualReview,
        ...pricingSnapshot
      }
    });

    await this.notifySupportAboutRequest({
      email: currentUser.email,
      displayName: currentUser.displayName,
      offerKey: offer.key,
      accessType: offer.accessType,
      staffSeatLimit: offer.staffSeatLimit,
      renewalPriceCents: offer.renewalPriceCents,
      billingPeriodDays: offer.billingPeriodDays,
      contactEmail: dto.contactEmail ?? null,
      contactTelegram: dto.contactTelegram ?? null
    }).catch((error) => {
      this.logger.error(
        "Failed to send app access request notification",
        error instanceof Error ? error.stack : String(error)
      );
    });

    const updatedUser = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { appAccess: true }
    });

    if (!updatedUser) {
      throw new NotFoundException("User not found");
    }

    return userMapper.toDTO(updatedUser);
  }

  async sendTrialEndingReminders(now = new Date()): Promise<number> {
    const frontendUrl = this.configService.get<string>("frontendUrl");

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL is not configured");
    }

    const windowEndsAt = new Date(now.getTime() + TRIAL_REMINDER_WINDOW_MS);
    const accessRecords = await this.prisma.appAccess.findMany({
      where: {
        status: UserAppAccessStatus.Trialing,
        endsAt: {
          gt: now,
          lte: windowEndsAt
        },
        reminderSentAt: null
      },
      include: { user: true }
    });
    const upgradeUrl = buildAppUpgradeUrl(frontendUrl);
    const defaultOffer = getDefaultAppAccessOfferConfig();
    const renewalPrice = formatRecurringPrice(
      defaultOffer.renewalPriceCents,
      defaultOffer.billingPeriodDays
    );
    let sentCount = 0;

    for (const accessRecord of accessRecords) {
      const user = accessRecord.user;
      const email = buildAppAccessTrialEndingReminderEmail({
        displayName: user.displayName,
        upgradeUrl,
        renewalPrice,
        supportEmail: SUPPORT_EMAIL,
        language: user.language as LANGUAGE
      });

      await this.emailService.send({
        to: user.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
        replyTo: SUPPORT_EMAIL
      });

      await this.prisma.appAccess.updateMany({
        where: {
          id: accessRecord.id,
          reminderSentAt: null
        },
        data: {
          reminderSentAt: now
        }
      });

      sentCount += 1;
    }

    return sentCount;
  }

  private async notifySupportAboutRequest(user: {
    email: string;
    displayName: string;
    offerKey: string;
    accessType: string;
    staffSeatLimit: number;
    renewalPriceCents: number;
    billingPeriodDays: number;
    contactEmail: string | null;
    contactTelegram: string | null;
  }): Promise<void> {
    const contactLines = [
      `Account email: ${user.email}`,
      `Contact email: ${user.contactEmail ?? "-"}`,
      `Telegram: ${user.contactTelegram ?? "-"}`,
      `Offer: ${user.offerKey}`,
      `Access type: ${user.accessType}`,
      `Staff seats: ${user.staffSeatLimit}`,
      `Renewal price: ${formatRecurringPrice(user.renewalPriceCents, user.billingPeriodDays)}`
    ];

    await this.emailService.send({
      to: SUPPORT_EMAIL,
      subject: `VerseUp app access request: ${user.displayName}`,
      html: `<p>${escapeHtml(user.displayName)} requested app access.</p><ul>${contactLines
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join("")}</ul>`,
      text: [`${user.displayName} requested app access.`, "", ...contactLines].join("\n")
    });
  }

  private async ensureAppAccessForUser(userId: number, startsAt = new Date()) {
    const existingAccess = await this.prisma.appAccess.findUnique({
      where: { userId }
    });

    if (existingAccess) {
      return existingAccess;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true }
    });

    if (!user) {
      return null;
    }

    return this.prisma.appAccess.create({
      data: {
        userId,
        ...buildInitialAppAccessData(startsAt)
      }
    });
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll(String.fromCharCode(34), "&quot;")
    .replaceAll(String.fromCharCode(39), "&#039;");
}

function formatMoney(amountCents: number): string {
  const amount = amountCents / 100;

  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

function formatRecurringPrice(amountCents: number, billingPeriodDays: number): string {
  if (billingPeriodDays >= 365) {
    return `${formatMoney(amountCents)}/year`;
  }

  return `${formatMoney(amountCents)}/month`;
}
