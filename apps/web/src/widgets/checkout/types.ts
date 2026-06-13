import type { OfferingDto } from "@verseup/core";
import type { Dispatch, SetStateAction } from "react";
import type { CheckoutStep as CheckoutSearchStep } from "~/shared/lib/router/checkout-search";
import type { BankPaymentDetails } from "~/features/payment";
import type { PublicProfileResponse } from "~/entities/user/types/user.types";

export type CheckoutFlowStep = "form" | CheckoutSearchStep;
export type CheckoutOffering = Pick<
  OfferingDto,
  | "id"
  | "title"
  | "description"
  | "price"
  | "duration"
  | "type"
  | "billingMode"
  | "currency"
  | "packages"
  | "subscriptionPlans"
>;

export interface CheckoutSearchUpdate {
  unitsCount?: number;
  step?: CheckoutSearchStep;
}

export interface CheckoutPaymentInstructions {
  links: string[];
  text: string | null;
  bankDetails: BankPaymentDetails | null;
}

export interface CheckoutReadyState {
  profile: PublicProfileResponse;
  offering: CheckoutOffering;
  clientToken?: string;
  isClientFlow: boolean;
  unitValues: number[];
  currentUnits: number;
  unitPrice: number;
  totalPrice: number;
  step: CheckoutFlowStep;
  paymentInstructions: CheckoutPaymentInstructions;
  hasPaymentInstructions: boolean;
  isFormValid: boolean;
  isConfirmingPayment: boolean;
  confirmError: string | null;
  sidebarMessage: string;
}

export interface CheckoutActions {
  setIsFormValid: Dispatch<SetStateAction<boolean>>;
  onUnitsChange: (value: number) => void;
  onFormSubmit: () => void;
  onBackToForm: () => void;
  onConfirmPayment: () => Promise<void>;
}

export type CheckoutFlowResult =
  | {
      status: "not-found";
    }
  | {
      status: "loading";
    }
  | {
      status: "ready";
      state: CheckoutReadyState;
      actions: CheckoutActions;
    };
