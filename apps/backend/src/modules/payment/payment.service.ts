import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  BalanceTransactionReason,
  OfferingBillingMode,
  OfferingType,
  StaffCompensationMode,
  NotificationType,
  TransactionStatus,
  normalizeSubscriptionPlans,
  type PaymentConfirmationRequestDto,
  type PaymentInboxItemDto,
  type SubscriptionPlanDto,
  type PaymentTransactionDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import { resolvePublicTokenLookup } from "../../common/utils/generate-public-token";
import { PrismaService } from "../../prisma/prisma.service";
import {
  paymentTransactionInclude,
  toPaymentInboxItemDto,
  toPaymentTransactionDto,
  type PaymentTransactionWithDetails
} from "../../common/mappers/payment.mapper";
import { parseSubscriptionPlans } from "../../common/mappers/offering.mapper";
import { inferPaymentProvider, parsePackageValues } from "./payment.helpers";
import { EmailService } from "../email/email.service";
import { buildTutorPaymentConfirmationRequestedEmail } from "../email/templates/payments/payment-confirmation-requested.template";
import { clearPaymentReminderSentAtForPositiveBalance } from "../payment-reminder/payment-reminder-balance.util";

function resolvePaymentInstructions(
  customPaymentInstructions: string | null,
  defaultPaymentInstructions: string | null
): string | null {
  return customPaymentInstructions?.trim() || defaultPaymentInstructions?.trim() || null;
}

function resolveClientOfferingCurrency(
  customCurrency: string | null,
  defaultCurrency: string
): string {
  return customCurrency ?? defaultCurrency;
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService
  ) {}

  async submitPublicConfirmation(
    clientToken: string,
    offeringId: number,
    payload: PaymentConfirmationRequestDto
  ): Promise<PaymentTransactionDto> {
    const clientOffering = await this.findPublicClientOffering(clientToken, offeringId);

    if (!clientOffering) {
      throw new NotFoundException("Checkout not found");
    }

    const paymentInstructions = resolvePaymentInstructions(
      clientOffering.customPaymentInstructions,
      clientOffering.offering.user.paymentInstructions
    );
    const paymentSelection = this.resolvePaymentSelection(clientOffering, payload.unitsCount);
    const currency = resolveClientOfferingCurrency(
      clientOffering.customCurrency,
      clientOffering.offering.currency
    );

    if (!paymentInstructions && paymentSelection.amount > 0) {
      throw new BadRequestException("Payment instructions are unavailable");
    }

    const provider = inferPaymentProvider(paymentInstructions);

    const paymentTransaction = await this.prisma.$transaction(async (tx) => {
      const existingPending = await tx.paymentTransaction.findFirst({
        where: {
          clientOfferingId: clientOffering.id,
          status: TransactionStatus.Pending
        },
        select: { id: true }
      });

      if (existingPending) {
        throw new ConflictException("Payment is already awaiting confirmation");
      }

      const paymentTransaction = await tx.paymentTransaction.create({
        data: {
          clientOfferingId: clientOffering.id,
          provider,
          externalPaymentId: null,
          status: TransactionStatus.Pending,
          unitsCount: paymentSelection.unitsCount,
          amount: paymentSelection.amount,
          currency
        }
      });

      await tx.notification.create({
        data: {
          userId: clientOffering.offering.userId,
          type: NotificationType.PaymentConfirmationRequested,
          clientId: clientOffering.client.id,
          paymentTransactionId: paymentTransaction.id
        }
      });

      return toPaymentTransactionDto(paymentTransaction);
    });

    await this.safeSendTutorPaymentConfirmationEmail({
      clientOffering,
      unitsCount: paymentSelection.unitsCount,
      amount: paymentSelection.amount,
      currency
    });

    return paymentTransaction;
  }

  async getInbox(userId: number): Promise<PaymentInboxItemDto[]> {
    const notifications = await this.prisma.notification.findMany({
      where: {
        userId,
        staffId: null,
        type: NotificationType.PaymentConfirmationRequested,
        isRead: false,
        paymentTransaction: {
          is: {
            status: TransactionStatus.Pending
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      include: {
        paymentTransaction: {
          include: paymentTransactionInclude
        }
      }
    });

    return notifications.flatMap((notification) => {
      if (!notification.paymentTransaction) {
        return [];
      }

      return [toPaymentInboxItemDto(notification, notification.paymentTransaction)];
    });
  }

  async approvePayment(
    userId: number,
    paymentTransactionId: number
  ): Promise<PaymentTransactionDto> {
    const paymentTransaction = await this.requireOwnedPayment(userId, paymentTransactionId);
    this.assertPending(paymentTransaction);

    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const updatedPaymentTransaction = await tx.paymentTransaction.update({
        where: { id: paymentTransaction.id },
        data: {
          status: TransactionStatus.Succeeded
        }
      });

      const updatedClientOffering = await tx.clientOffering.update({
        where: { id: paymentTransaction.clientOfferingId },
        data: {
          balance: {
            increment: paymentTransaction.unitsCount
          },
          ...(paymentTransaction.clientOffering.offering.billingMode ===
            OfferingBillingMode.Subscription && paymentTransaction.clientOffering.balance <= 0
            ? { subscriptionLastDebitedAt: new Date() }
            : {})
        },
        select: {
          id: true,
          balance: true
        }
      });

      await clearPaymentReminderSentAtForPositiveBalance(
        tx,
        updatedClientOffering.id,
        updatedClientOffering.balance
      );

      await tx.balanceTransaction.create({
        data: {
          clientOfferingId: paymentTransaction.clientOfferingId,
          appointmentId: null,
          paymentTransactionId: paymentTransaction.id,
          reason: BalanceTransactionReason.PaymentCredit,
          unitsDelta: paymentTransaction.unitsCount
        }
      });

      await this.accrueStaffEarning(tx, paymentTransaction);

      await this.markNotificationsRead(tx, paymentTransaction.id, now);

      return toPaymentTransactionDto(updatedPaymentTransaction);
    });
  }

  async declinePayment(
    userId: number,
    paymentTransactionId: number
  ): Promise<PaymentTransactionDto> {
    const paymentTransaction = await this.requireOwnedPayment(userId, paymentTransactionId);
    this.assertPending(paymentTransaction);

    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const updatedPaymentTransaction = await tx.paymentTransaction.update({
        where: { id: paymentTransaction.id },
        data: {
          status: TransactionStatus.Failed
        }
      });

      await this.markNotificationsRead(tx, paymentTransaction.id, now);

      return toPaymentTransactionDto(updatedPaymentTransaction);
    });
  }

  private findPublicClientOffering(clientToken: string, offeringId: number) {
    const lookupTokens = [...new Set([resolvePublicTokenLookup(clientToken), clientToken])];

    return this.prisma.clientOffering.findFirst({
      where: {
        offeringId,
        isActive: true,
        client: {
          publicToken: {
            in: lookupTokens
          },
          archivedAt: null
        }
      },
      select: {
        id: true,
        customCurrency: true,
        customPrice: true,
        customPackages: true,
        customSubscriptionPlans: true,
        customPaymentInstructions: true,
        balance: true,
        client: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        offering: {
          select: {
            id: true,
            userId: true,
            title: true,
            billingMode: true,
            currency: true,
            price: true,
            packages: true,
            subscriptionPlans: true,
            user: {
              select: {
                email: true,
                displayName: true,
                language: true,
                paymentInstructions: true
              }
            }
          }
        }
      }
    });
  }

  private resolvePaymentSelection(
    clientOffering: Awaited<ReturnType<PaymentService["findPublicClientOffering"]>>,
    unitsCount: number
  ): { unitsCount: number; amount: number } {
    if (!clientOffering) {
      throw new NotFoundException("Checkout not found");
    }

    if (clientOffering.offering.billingMode === OfferingBillingMode.Subscription) {
      const plans = this.resolveSubscriptionPlans(
        clientOffering.customSubscriptionPlans,
        clientOffering.offering.subscriptionPlans
      );
      const selectedPlan = plans.find((plan) => plan.days === unitsCount);

      if (!selectedPlan) {
        throw new BadRequestException("Unsupported subscription period");
      }

      return { unitsCount, amount: selectedPlan.price };
    }

    const availablePackages = parsePackageValues(
      clientOffering.customPackages ?? clientOffering.offering.packages
    );

    if (!availablePackages.includes(unitsCount)) {
      throw new BadRequestException("Unsupported package size");
    }

    const unitPrice = Number(clientOffering.customPrice ?? clientOffering.offering.price);

    return { unitsCount, amount: unitPrice * unitsCount };
  }

  private resolveSubscriptionPlans(
    customPlans: unknown,
    offeringPlans: unknown
  ): SubscriptionPlanDto[] {
    const parsedCustomPlans = customPlans === null ? [] : parseSubscriptionPlans(customPlans);

    return parsedCustomPlans.length > 0
      ? normalizeSubscriptionPlans(parsedCustomPlans)
      : parseSubscriptionPlans(offeringPlans);
  }

  private async accrueStaffEarning(
    tx: Prisma.TransactionClient,
    paymentTransaction: PaymentTransactionWithDetails
  ): Promise<void> {
    const staffId = await this.resolveEarningStaffId(tx, paymentTransaction);

    if (staffId === null) {
      return;
    }

    const rate = await tx.staffOfferingRate.findUnique({
      where: {
        staffId_offeringId: {
          staffId,
          offeringId: paymentTransaction.clientOffering.offeringId
        }
      },
      select: { mode: true, value: true }
    });

    // No per-service compensation configured for this staff/offering: nothing to accrue.
    if (!rate) {
      return;
    }

    const isFixed = rate.mode === StaffCompensationMode.Fixed;
    const amount = isFixed
      ? Number(rate.value) * paymentTransaction.unitsCount
      : Math.round(Number(paymentTransaction.amount) * Number(rate.value)) / 100;

    // A 0% / zero-rate service produces no payout, so skip the empty earning.
    if (amount <= 0) {
      return;
    }

    await tx.staffEarning.create({
      data: {
        staffId,
        paymentTransactionId: paymentTransaction.id,
        clientOfferingId: paymentTransaction.clientOfferingId,
        unitsCount: paymentTransaction.unitsCount,
        compensationMode: rate.mode,
        commissionPercent: isFixed ? null : rate.value,
        unitRate: isFixed ? rate.value : null,
        amount,
        currency: paymentTransaction.currency
      }
    });
  }

  private async resolveEarningStaffId(
    tx: Prisma.TransactionClient,
    paymentTransaction: PaymentTransactionWithDetails
  ): Promise<number | null> {
    const directStaffId = paymentTransaction.clientOffering.staffId;

    if (directStaffId !== null) {
      return directStaffId;
    }

    if (paymentTransaction.clientOffering.offering.type !== OfferingType.Group) {
      return null;
    }

    const group = await tx.clientGroup.findFirst({
      where: {
        offeringId: paymentTransaction.clientOffering.offeringId,
        members: { some: { clientId: paymentTransaction.clientOffering.clientId } }
      },
      select: { staffId: true }
    });

    return group?.staffId ?? null;
  }

  private async requireOwnedPayment(
    userId: number,
    paymentTransactionId: number
  ): Promise<PaymentTransactionWithDetails> {
    const paymentTransaction = await this.prisma.paymentTransaction.findFirst({
      where: {
        id: paymentTransactionId,
        clientOffering: {
          offering: {
            userId
          }
        }
      },
      include: paymentTransactionInclude
    });

    if (!paymentTransaction) {
      throw new NotFoundException("Payment not found");
    }

    return paymentTransaction;
  }

  private assertPending(paymentTransaction: PaymentTransactionWithDetails): void {
    if (paymentTransaction.status !== TransactionStatus.Pending) {
      throw new ConflictException("Payment is already resolved");
    }
  }

  private async safeSendTutorPaymentConfirmationEmail(params: {
    clientOffering: NonNullable<Awaited<ReturnType<PaymentService["findPublicClientOffering"]>>>;
    unitsCount: number;
    amount: number;
    currency: string;
  }): Promise<void> {
    try {
      const email = buildTutorPaymentConfirmationRequestedEmail({
        tutorName: params.clientOffering.offering.user.displayName,
        clientName: params.clientOffering.client.name,
        offeringTitle: params.clientOffering.offering.title,
        billingMode: params.clientOffering.offering.billingMode as OfferingBillingMode,
        unitsCount: params.unitsCount,
        amount: params.amount,
        currency: params.currency,
        inboxUrl: this.buildInboxUrl(),
        language: params.clientOffering.offering.user.language
      });

      await this.emailService.send({
        to: params.clientOffering.offering.user.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
        replyTo: params.clientOffering.client.email ?? undefined
      });
    } catch (error) {
      this.logger.error(
        "Failed to send tutor payment confirmation email",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }

  private buildInboxUrl(): string {
    return new URL("/inbox", this.getFrontendUrl()).toString();
  }

  private getFrontendUrl(): string {
    const frontendUrl = this.configService.get<string>("frontendUrl");

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL is not configured");
    }

    return frontendUrl;
  }

  private markNotificationsRead(
    tx: Prisma.TransactionClient,
    paymentTransactionId: number,
    readAt: Date
  ) {
    return tx.notification.updateMany({
      where: {
        paymentTransactionId,
        isRead: false
      },
      data: {
        isRead: true,
        readAt
      }
    });
  }
}
