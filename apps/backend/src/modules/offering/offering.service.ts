import { Injectable } from "@nestjs/common";
import {
  OfferingBillingMode,
  OfferingType,
  offeringMapper,
  offeringCreateDtoSchema,
  offeringUpdateDtoSchema,
  type OfferingCreateDto,
  type OfferingUpdateDto
} from "@verseup/core";
import offeringMapperExtend, { parseSubscriptionPlans } from "../../common/mappers/offering.mapper";
import { PrismaService } from "../../prisma/prisma.service";
import { ensureOfferingOwnership, resolveOfferingDeleteMode } from "./offering.helpers";

@Injectable()
export class OfferingService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyOfferings(userId: number) {
    const offerings = await this.prisma.offering.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }]
    });

    return offerings.map((offering) => offeringMapperExtend.toDTO(offering));
  }

  async createOffering(userId: number, payload: OfferingCreateDto) {
    const parsedPayload = offeringCreateDtoSchema.parse(offeringMapper.toCreateDTO(payload));

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { currency: true }
    });

    const offering = await this.prisma.offering.create({
      data: {
        ...parsedPayload,
        userId,
        currency: user.currency,
        subscriptionPlans: parsedPayload.subscriptionPlans
      }
    });

    return offeringMapperExtend.toDTO(offering);
  }

  async updateOffering(userId: number, offeringId: number, payload: OfferingUpdateDto) {
    const currentOffering = await ensureOfferingOwnership(this.prisma, userId, offeringId);
    const parsedPayload = offeringUpdateDtoSchema.parse(offeringMapper.toUpdateDTO(payload));
    const nextBillingMode = parsedPayload.billingMode ?? currentOffering.billingMode;
    const mergedPayload = {
      title: parsedPayload.title ?? currentOffering.title,
      description: parsedPayload.description ?? currentOffering.description,
      type: currentOffering.type as OfferingType,
      billingMode: nextBillingMode as OfferingBillingMode,
      price: parsedPayload.price ?? currentOffering.price,
      duration: parsedPayload.duration ?? currentOffering.duration,
      packages: parsedPayload.packages ?? currentOffering.packages,
      subscriptionPlans:
        parsedPayload.subscriptionPlans ??
        parseSubscriptionPlans(currentOffering.subscriptionPlans),
      isActive: parsedPayload.isActive ?? currentOffering.isActive,
      isFeatured: parsedPayload.isFeatured ?? currentOffering.isFeatured
    };
    const normalizedPayload = offeringCreateDtoSchema.parse(
      offeringMapper.toCreateDTO(mergedPayload)
    );

    const { type: _type, ...updatablePayload } = normalizedPayload;
    void _type;

    const offering = await this.prisma.offering.update({
      where: { id: offeringId },
      data: updatablePayload
    });

    return offeringMapperExtend.toDTO(offering);
  }

  async deleteOffering(userId: number, offeringId: number): Promise<void> {
    await ensureOfferingOwnership(this.prisma, userId, offeringId);
    const mode = await resolveOfferingDeleteMode(this.prisma, offeringId);

    await this.prisma.$transaction(async (tx) => {
      await tx.clientGroup.deleteMany({ where: { offeringId } });

      if (mode === "hard") {
        await tx.offering.delete({ where: { id: offeringId } });
      } else {
        await tx.offering.update({
          where: { id: offeringId },
          data: { deletedAt: new Date(), isActive: false }
        });
      }
    });
  }
}
