import type {
  OfferingCreateDto,
  OfferingDto,
  OfferingUpdateDto
} from "../validation/offering.schema.js";
import { normalizePackageValues } from "../utils/package-values.js";
import {
  getSubscriptionDisplayPrice,
  normalizeSubscriptionPlans
} from "../utils/subscription-plans.js";
import { OfferingBillingMode } from "../enums/index.js";

function normalizeOfferingPayload<T extends OfferingCreateDto | OfferingUpdateDto>(data: T): T {
  const dto = { ...data } as T;

  if (dto.billingMode === OfferingBillingMode.Subscription) {
    const subscriptionPlans = normalizeSubscriptionPlans(dto.subscriptionPlans ?? []);

    return {
      ...dto,
      price: getSubscriptionDisplayPrice(subscriptionPlans),
      duration: null,
      packages: "1",
      subscriptionPlans
    };
  }

  if (dto.billingMode === OfferingBillingMode.Package) {
    return {
      ...dto,
      duration: dto.duration ?? 1,
      packages: normalizePackageValues(dto.packages) || "1",
      subscriptionPlans: []
    };
  }

  return dto;
}

const offeringMapper = {
  toDTO(data: OfferingDto): OfferingDto {
    return {
      id: data.id,
      userId: data.userId,
      title: data.title,
      description: data.description,
      type: data.type,
      billingMode: data.billingMode,
      currency: data.currency,
      price: data.price,
      duration: data.duration,
      packages: data.packages,
      subscriptionPlans: normalizeSubscriptionPlans(data.subscriptionPlans),
      isActive: data.isActive,
      isFeatured: data.isFeatured,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt
    };
  },

  toCreateDTO(data: OfferingCreateDto): OfferingCreateDto {
    return normalizeOfferingPayload({
      title: data.title.trim(),
      description: data.description.trim(),
      type: data.type,
      billingMode: data.billingMode,
      price: data.price,
      duration: data.duration,
      packages: normalizePackageValues(data.packages) || "1",
      subscriptionPlans: normalizeSubscriptionPlans(data.subscriptionPlans),
      isActive: data.isActive,
      isFeatured: data.isFeatured
    });
  },

  toUpdateDTO(data: OfferingUpdateDto): OfferingUpdateDto {
    const dto = {} as OfferingUpdateDto;

    if (data.title !== undefined) {
      dto.title = data.title.trim();
    }

    if (data.description !== undefined) {
      dto.description = data.description.trim();
    }

    if (data.price !== undefined) {
      dto.price = data.price;
    }

    if (data.billingMode !== undefined) {
      dto.billingMode = data.billingMode;
    }

    if (data.duration !== undefined) {
      dto.duration = data.duration;
    }

    if (data.packages !== undefined) {
      dto.packages = normalizePackageValues(data.packages) ?? "";
    }

    if (data.subscriptionPlans !== undefined) {
      dto.subscriptionPlans = normalizeSubscriptionPlans(data.subscriptionPlans);
    }

    if (data.isActive !== undefined) {
      dto.isActive = data.isActive;
    }

    if (data.isFeatured !== undefined) {
      dto.isFeatured = data.isFeatured;
    }

    return normalizeOfferingPayload(dto);
  }
};

export default offeringMapper;
