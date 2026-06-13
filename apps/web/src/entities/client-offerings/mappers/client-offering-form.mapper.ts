import type {
  ClientOfferingAddUnitsDto,
  ClientOfferingCustomizeDto,
  ClientOfferingDetailsDto
} from "@verseup/core";
import { OfferingBillingMode } from "@verseup/core";
import {
  formatSubscriptionPriceInput,
  getSubscriptionPlanMonthlyPrice,
  getSubscriptionPlanTotalFromMonthly,
  normalizeSubscriptionPlanValues,
  PACKAGE_OPTIONS,
  parsePackageValues,
  serializePackageValues
} from "~/entities/offering/utils/offering.utils";
import type {
  ClientOfferingAddAppointmentsFormValues,
  ClientOfferingFormValues
} from "../types/client-offering.types";

function sortAscending(values: number[]): number[] {
  return [...new Set(values)].sort((left, right) => left - right);
}

function normalizeOptionalString(value: string): string | null {
  const normalizedValue = value.trim();

  return normalizedValue.length > 0 ? normalizedValue : null;
}

const clientOfferingFormMapper = {
  toFormValues(clientOffering: ClientOfferingDetailsDto): ClientOfferingFormValues {
    const subscriptionPlans =
      clientOffering.customSubscriptionPlans ?? clientOffering.offering.subscriptionPlans;

    return {
      customCurrency: clientOffering.customCurrency ?? clientOffering.offering.currency,
      customPrice:
        clientOffering.customPrice === null
          ? ""
          : `${clientOffering.customPrice}`.replace(/\.0+$/, ""),
      customPackages: parsePackageValues(
        clientOffering.customPackages ?? clientOffering.offering.packages
      ),
      customSubscriptionPlans: subscriptionPlans.map((plan) => ({
        days: plan.days,
        price: formatSubscriptionPriceInput(getSubscriptionPlanMonthlyPrice(plan.price, plan.days))
      })),
      customPaymentInstructions: clientOffering.customPaymentInstructions ?? ""
    };
  },

  toCustomizeDto(
    values: ClientOfferingFormValues,
    clientOffering: ClientOfferingDetailsDto
  ): ClientOfferingCustomizeDto {
    if (clientOffering.offering.billingMode === OfferingBillingMode.Subscription) {
      const defaultPlans = normalizeSubscriptionPlanValues(
        clientOffering.offering.subscriptionPlans
      );
      const selectedPlans = normalizeSubscriptionPlanValues(
        values.customSubscriptionPlans.map((plan) => ({
          days: plan.days,
          price: getSubscriptionPlanTotalFromMonthly(Number(plan.price) || 0, plan.days)
        }))
      );

      return {
        customCurrency:
          values.customCurrency === clientOffering.offering.currency ? null : values.customCurrency,
        customPrice: null,
        customPackages: null,
        customSubscriptionPlans:
          JSON.stringify(selectedPlans) === JSON.stringify(defaultPlans) ? null : selectedPlans,
        customPaymentInstructions: normalizeOptionalString(values.customPaymentInstructions)
      };
    }

    const defaultPackages = serializePackageValues(
      parsePackageValues(clientOffering.offering.packages)
    );
    const selectedPackages = serializePackageValues(values.customPackages);

    return {
      customCurrency:
        values.customCurrency === clientOffering.offering.currency ? null : values.customCurrency,
      customPrice: values.customPrice.trim().length === 0 ? null : Number(values.customPrice),
      customPackages: selectedPackages === defaultPackages ? null : selectedPackages,
      customSubscriptionPlans: null,
      customPaymentInstructions: normalizeOptionalString(values.customPaymentInstructions)
    };
  },

  toAddUnitsDto(values: ClientOfferingAddAppointmentsFormValues): ClientOfferingAddUnitsDto {
    return {
      unitsCount: Number(values.unitsCount),
      operation: values.operation
    };
  },

  toAddAppointmentsDto(values: ClientOfferingAddAppointmentsFormValues): ClientOfferingAddUnitsDto {
    return clientOfferingFormMapper.toAddUnitsDto(values);
  },

  getPackageOptions(clientOffering: ClientOfferingDetailsDto): number[] {
    return sortAscending([
      ...PACKAGE_OPTIONS,
      ...parsePackageValues(clientOffering.offering.packages),
      ...parsePackageValues(clientOffering.customPackages ?? "")
    ]);
  }
};

export default clientOfferingFormMapper;
