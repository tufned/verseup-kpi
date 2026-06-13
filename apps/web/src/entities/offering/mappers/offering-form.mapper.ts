import {
  OfferingBillingMode,
  OfferingType,
  type OfferingCreateDto,
  type OfferingDto,
  type OfferingUpdateDto
} from "@verseup/core";
import type { OfferingFormValues } from "../types/offering.types";
import {
  formatSubscriptionPriceInput,
  getSubscriptionPlanMonthlyPrice,
  getSubscriptionPlanTotalFromMonthly,
  parsePackageValues,
  serializePackageValues
} from "../utils/offering.utils";

function toPayload(values: OfferingFormValues): OfferingCreateDto {
  const subscriptionPlans = values.subscriptionPlans
    .map((plan) => ({
      days: plan.days,
      price: values.isFree
        ? 0
        : getSubscriptionPlanTotalFromMonthly(Number(plan.price) || 0, plan.days)
    }))
    .filter((plan) => Number.isInteger(plan.days) && plan.days > 0);
  const isSubscription = values.billingMode === OfferingBillingMode.Subscription;
  const subscriptionDisplayPrice =
    subscriptionPlans.length > 0 ? Math.min(...subscriptionPlans.map((plan) => plan.price)) : 0;

  return {
    title: values.title.trim(),
    description: values.description.trim(),
    type: values.type,
    billingMode: values.billingMode,
    price: values.isFree
      ? 0
      : isSubscription
        ? subscriptionDisplayPrice
        : Number(values.price) || 0,
    duration: isSubscription ? null : Number(values.duration) || 1,
    packages: isSubscription ? "1" : serializePackageValues(values.packages),
    subscriptionPlans: isSubscription ? subscriptionPlans : [],
    isActive: values.isActive,
    isFeatured: values.isFeatured
  };
}

const offeringFormMapper = {
  toFormValues(offering?: OfferingDto | null): OfferingFormValues {
    if (!offering) {
      return {
        id: null,
        title: "",
        description: "",
        type: OfferingType.Individual,
        billingMode: OfferingBillingMode.Package,
        isFree: false,
        price: "500",
        duration: "50",
        packages: [1],
        subscriptionPlans: [],
        isActive: true,
        isFeatured: false
      };
    }

    return {
      id: offering.id,
      title: offering.title,
      description: offering.description,
      type: offering.type,
      billingMode: offering.billingMode,
      isFree:
        offering.price === 0 &&
        (offering.billingMode !== OfferingBillingMode.Subscription ||
          offering.subscriptionPlans.every((plan) => plan.price === 0)),
      price: `${offering.price}`,
      duration: offering.duration === null ? "" : `${offering.duration}`,
      packages: parsePackageValues(offering.packages),
      subscriptionPlans: offering.subscriptionPlans.map((plan) => ({
        days: plan.days,
        price: formatSubscriptionPriceInput(getSubscriptionPlanMonthlyPrice(plan.price, plan.days))
      })),
      isActive: offering.isActive,
      isFeatured: offering.isFeatured
    };
  },

  toCreateDto(values: OfferingFormValues): OfferingCreateDto {
    return toPayload(values);
  },

  toUpdateDto(values: OfferingFormValues): OfferingUpdateDto {
    const { type: ignoredType, ...payload } = toPayload(values);

    void ignoredType;

    return payload;
  }
};

export default offeringFormMapper;
