import type {
  ClientOfferingAddUnitsDto,
  ClientOfferingCustomizeDto,
  ClientOfferingCreateDto,
  ClientOfferingDetailsDto,
  ClientOfferingDto,
  ClientOfferingUpdateDto
} from "../validation/client-offering.schema.js";
import { normalizePackageValues } from "../utils/package-values.js";
import { normalizeSubscriptionPlans } from "../utils/subscription-plans.js";

function normalizeOptionalText(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const normalizedValue = value.trim();

  return normalizedValue.length > 0 ? normalizedValue : null;
}

const clientOfferingMapper = {
  toDTO(data: ClientOfferingDto): ClientOfferingDto {
    return {
      id: data.id,
      clientId: data.clientId,
      staffId: data.staffId,
      customCurrency: data.customCurrency,
      customPrice: data.customPrice,
      customPackages: normalizePackageValues(data.customPackages),
      customSubscriptionPlans:
        data.customSubscriptionPlans === null
          ? null
          : normalizeSubscriptionPlans(data.customSubscriptionPlans),
      customPaymentInstructions: normalizeOptionalText(data.customPaymentInstructions),
      offeringId: data.offeringId,
      balance: data.balance,
      isActive: data.isActive,
      subscriptionLastDebitedAt: data.subscriptionLastDebitedAt,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt
    };
  },

  toCreateDTO(data: ClientOfferingCreateDto): ClientOfferingCreateDto {
    return {
      clientId: data.clientId,
      staffId: data.staffId,
      customCurrency: data.customCurrency,
      customPrice: data.customPrice,
      customPackages: normalizePackageValues(data.customPackages),
      customSubscriptionPlans:
        data.customSubscriptionPlans === null
          ? null
          : normalizeSubscriptionPlans(data.customSubscriptionPlans),
      customPaymentInstructions: normalizeOptionalText(data.customPaymentInstructions),
      offeringId: data.offeringId,
      balance: data.balance,
      isActive: data.isActive,
      subscriptionLastDebitedAt: data.subscriptionLastDebitedAt
    };
  },

  toUpdateDTO(data: ClientOfferingUpdateDto): ClientOfferingUpdateDto {
    const dto = {} as ClientOfferingUpdateDto;

    if (data.clientId !== undefined) {
      dto.clientId = data.clientId;
    }

    if (data.staffId !== undefined) {
      dto.staffId = data.staffId;
    }

    if (data.customCurrency !== undefined) {
      dto.customCurrency = data.customCurrency;
    }

    if (data.customPrice !== undefined) {
      dto.customPrice = data.customPrice;
    }

    if (data.customPackages !== undefined) {
      dto.customPackages = normalizePackageValues(data.customPackages);
    }

    if (data.customSubscriptionPlans !== undefined) {
      dto.customSubscriptionPlans =
        data.customSubscriptionPlans === null
          ? null
          : normalizeSubscriptionPlans(data.customSubscriptionPlans);
    }

    if (data.customPaymentInstructions !== undefined) {
      dto.customPaymentInstructions = normalizeOptionalText(data.customPaymentInstructions);
    }

    if (data.offeringId !== undefined) {
      dto.offeringId = data.offeringId;
    }

    if (data.balance !== undefined) {
      dto.balance = data.balance;
    }

    if (data.isActive !== undefined) {
      dto.isActive = data.isActive;
    }

    if (data.subscriptionLastDebitedAt !== undefined) {
      dto.subscriptionLastDebitedAt = data.subscriptionLastDebitedAt;
    }

    return dto;
  },

  toCustomizeDTO(data: ClientOfferingCustomizeDto): ClientOfferingCustomizeDto {
    return {
      customCurrency: data.customCurrency,
      customPrice: data.customPrice,
      customPackages: normalizePackageValues(data.customPackages),
      customSubscriptionPlans:
        data.customSubscriptionPlans === null
          ? null
          : normalizeSubscriptionPlans(data.customSubscriptionPlans),
      customPaymentInstructions: normalizeOptionalText(data.customPaymentInstructions)
    };
  },

  toAddUnitsDTO(data: ClientOfferingAddUnitsDto): ClientOfferingAddUnitsDto {
    return {
      unitsCount: data.unitsCount,
      operation: data.operation ?? "add"
    };
  },

  toAddAppointmentsDTO(data: ClientOfferingAddUnitsDto): ClientOfferingAddUnitsDto {
    return clientOfferingMapper.toAddUnitsDTO(data);
  },

  toDetailsDTO(data: ClientOfferingDetailsDto): ClientOfferingDetailsDto {
    return {
      ...clientOfferingMapper.toDTO(data),
      staff: data.staff,
      offering: {
        id: data.offering.id,
        title: data.offering.title,
        description: data.offering.description,
        price: data.offering.price,
        duration: data.offering.duration,
        type: data.offering.type,
        billingMode: data.offering.billingMode,
        currency: data.offering.currency,
        packages: data.offering.packages,
        subscriptionPlans: normalizeSubscriptionPlans(data.offering.subscriptionPlans)
      }
    };
  }
};

export default clientOfferingMapper;
