import { Injectable, NotFoundException } from "@nestjs/common";
import {
  BalanceTransactionReason,
  clientOfferingAddUnitsDtoSchema,
  clientOfferingCustomizeDtoSchema,
  OfferingBillingMode,
  clientOfferingMapper,
  type ClientOfferingAddUnitsDto,
  type ClientOfferingCustomizeDto,
  type ClientOfferingDetailsDto
} from "@verseup/core";
import {
  clientOfferingDetailsInclude,
  toClientOfferingDetailsDTO
} from "../../common/mappers/client.mapper";
import { Prisma } from "generated/prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { clearPaymentReminderSentAtForPositiveBalance } from "../payment-reminder/payment-reminder-balance.util";

@Injectable()
export class ClientOfferingService {
  constructor(private readonly prisma: PrismaService) {}

  async update(
    userId: number,
    clientOfferingId: number,
    dto: ClientOfferingCustomizeDto
  ): Promise<ClientOfferingDetailsDto> {
    const parsedDto = clientOfferingCustomizeDtoSchema.parse(
      clientOfferingMapper.toCustomizeDTO(dto)
    );

    await this.assertOwnership(userId, clientOfferingId);

    const customSubscriptionPlans =
      parsedDto.customSubscriptionPlans === null
        ? Prisma.DbNull
        : (parsedDto.customSubscriptionPlans as Prisma.InputJsonValue);

    const updatedClientOffering = await this.prisma.clientOffering.update({
      where: { id: clientOfferingId },
      data: {
        customCurrency: parsedDto.customCurrency,
        customPrice: parsedDto.customPrice,
        customPackages: parsedDto.customPackages,
        customSubscriptionPlans,
        customPaymentInstructions: parsedDto.customPaymentInstructions
      },
      include: clientOfferingDetailsInclude
    });

    return toClientOfferingDetailsDTO(updatedClientOffering);
  }

  async addExtraUnits(
    userId: number,
    clientOfferingId: number,
    dto: ClientOfferingAddUnitsDto
  ): Promise<ClientOfferingDetailsDto> {
    const parsedDto = clientOfferingAddUnitsDtoSchema.parse(
      clientOfferingMapper.toAddUnitsDTO(dto)
    );
    const unitsDelta =
      parsedDto.operation === "subtract" ? -parsedDto.unitsCount : parsedDto.unitsCount;

    await this.assertOwnership(userId, clientOfferingId);

    return this.prisma.$transaction(async (tx) => {
      const currentClientOffering = await tx.clientOffering.findUniqueOrThrow({
        where: { id: clientOfferingId },
        select: {
          balance: true,
          offering: {
            select: {
              billingMode: true
            }
          }
        }
      });
      const wasExpired = currentClientOffering.balance <= 0;
      const isSubscription =
        currentClientOffering.offering.billingMode === OfferingBillingMode.Subscription;
      const shouldResetSubscriptionDebit = isSubscription && wasExpired && unitsDelta > 0;

      const updatedClientOffering = await tx.clientOffering.update({
        where: { id: clientOfferingId },
        data: {
          balance: {
            increment: unitsDelta
          },
          ...(shouldResetSubscriptionDebit ? { subscriptionLastDebitedAt: new Date() } : {})
        },
        include: clientOfferingDetailsInclude
      });

      await clearPaymentReminderSentAtForPositiveBalance(
        tx,
        updatedClientOffering.id,
        updatedClientOffering.balance
      );

      await tx.balanceTransaction.create({
        data: {
          clientOfferingId,
          appointmentId: null,
          paymentTransactionId: null,
          reason: BalanceTransactionReason.ManualAdjustment,
          unitsDelta
        }
      });

      return toClientOfferingDetailsDTO(updatedClientOffering);
    });
  }

  async addExtraAppointments(
    userId: number,
    clientOfferingId: number,
    dto: ClientOfferingAddUnitsDto
  ): Promise<ClientOfferingDetailsDto> {
    return this.addExtraUnits(userId, clientOfferingId, dto);
  }

  async remove(userId: number, clientOfferingId: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const clientOffering = await tx.clientOffering.findFirst({
        where: {
          id: clientOfferingId,
          isActive: true,
          client: { userId }
        },
        select: {
          id: true,
          clientId: true,
          offeringId: true
        }
      });

      if (!clientOffering) {
        throw new NotFoundException("Client offering not found");
      }

      await tx.appointment.deleteMany({
        where: {
          userId,
          participants: {
            some: { clientOfferingId },
            every: { clientOfferingId }
          }
        }
      });

      await tx.clientGroupMember.deleteMany({
        where: {
          clientId: clientOffering.clientId,
          group: {
            offeringId: clientOffering.offeringId
          }
        }
      });

      await tx.clientOffering.delete({ where: { id: clientOffering.id } });
    });
  }

  private async assertOwnership(userId: number, clientOfferingId: number): Promise<void> {
    const clientOffering = await this.prisma.clientOffering.findFirst({
      where: {
        id: clientOfferingId,
        isActive: true,
        client: {
          userId
        }
      },
      select: { id: true }
    });

    if (!clientOffering) {
      throw new NotFoundException("Client offering not found");
    }
  }
}
