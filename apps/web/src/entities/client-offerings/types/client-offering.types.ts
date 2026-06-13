import type { Currency } from "@verseup/core";
import type { SubscriptionPlanFormValue } from "~/entities/offering/types/offering.types";

export interface ClientOfferingFormValues {
  customCurrency: Currency;
  customPrice: string;
  customPackages: number[];
  customSubscriptionPlans: SubscriptionPlanFormValue[];
  customPaymentInstructions: string;
}

export interface ClientOfferingAddAppointmentsFormValues {
  unitsCount: string;
  operation: "add" | "subtract";
}
