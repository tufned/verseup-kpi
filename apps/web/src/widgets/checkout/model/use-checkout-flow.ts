import { OfferingBillingMode, type OfferingDto, type PublicClientCheckoutDto } from "@verseup/core";
import { useEffect, useMemo, useState } from "react";
import { normalizeSubscriptionPlanValues, parsePackageValues } from "~/entities/offering";
import type { PublicProfileResponse } from "~/entities/user/types/user.types";
import { parsePaymentInstructions, submitPublicPaymentConfirmation } from "~/features/payment";
import { m } from "~/paraglide/messages";
import { getResponseStatus } from "~/shared/lib/http-errors";
import type { CheckoutSearch } from "~/shared/lib/router/checkout-search";
import logger from "~/shared/lib/utils/logger";
import type {
  CheckoutFlowResult,
  CheckoutFlowStep,
  CheckoutOffering,
  CheckoutSearchUpdate
} from "../types";
import { resolveSidebarMessage } from "./checkout-sidebar-message";
import { usePublicClient } from "./use-public-client";

interface UseCheckoutFlowParams {
  profile: PublicProfileResponse | null | undefined;
  offeringId: number;
  offering: OfferingDto | null;
  initialClientData?: PublicClientCheckoutDto | null;
  search: CheckoutSearch | undefined;
  updateSearch: (next: CheckoutSearchUpdate) => Promise<void>;
  redirectToClientPage: (clientToken: string) => Promise<void>;
}

export function useCheckoutFlow({
  profile,
  offeringId,
  offering,
  initialClientData,
  search,
  updateSearch,
  redirectToClientPage
}: UseCheckoutFlowParams): CheckoutFlowResult {
  const { clientToken, unitsCount: searchUnitsCount, step: searchStep } = search ?? {};
  const isClientFlow = Boolean(clientToken);

  const { clientData, isLoadingClient } = usePublicClient(clientToken, initialClientData);
  const clientOffering =
    clientData?.clientOfferings.find((row) => row.offeringId === offeringId) ?? null;

  const [selectedUnits, setSelectedUnits] = useState<number | null>(searchUnitsCount ?? null);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isPlaceholderSubmitted, setIsPlaceholderSubmitted] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);

  const paymentInstructions = useMemo(
    () =>
      parsePaymentInstructions(
        clientOffering?.customPaymentInstructions?.trim() || profile?.user.paymentInstructions
      ),
    [clientOffering?.customPaymentInstructions, profile?.user.paymentInstructions]
  );
  const hasPaymentInstructions =
    paymentInstructions.links.length > 0 ||
    Boolean(paymentInstructions.text) ||
    paymentInstructions.bankDetails !== null;

  const checkoutOffering: CheckoutOffering | null = offering ?? clientOffering?.offering ?? null;

  const isSubscription = checkoutOffering?.billingMode === OfferingBillingMode.Subscription;
  const subscriptionPlans = useMemo(
    () =>
      normalizeSubscriptionPlanValues(
        clientOffering?.customSubscriptionPlans ?? checkoutOffering?.subscriptionPlans ?? []
      ),
    [clientOffering?.customSubscriptionPlans, checkoutOffering?.subscriptionPlans]
  );
  const unitValues = useMemo(
    () =>
      isSubscription
        ? subscriptionPlans.map((plan) => plan.days)
        : parsePackageValues(clientOffering?.customPackages ?? checkoutOffering?.packages ?? ""),
    [clientOffering?.customPackages, checkoutOffering?.packages, isSubscription, subscriptionPlans]
  );
  const defaultUnits = unitValues[0] ?? 1;
  const validatedSearchUnits =
    searchUnitsCount && unitValues.includes(searchUnitsCount) ? searchUnitsCount : defaultUnits;
  const currentUnits = selectedUnits ?? validatedSearchUnits;
  const step: CheckoutFlowStep = isClientFlow && searchStep === "details" ? "details" : "form";

  useEffect(() => {
    setSelectedUnits(validatedSearchUnits);
  }, [validatedSearchUnits]);

  useEffect(() => {
    setConfirmError(null);
  }, [currentUnits, step]);

  if (!clientToken || !profile) {
    return { status: "not-found" };
  }

  if (isClientFlow && isLoadingClient) {
    return { status: "loading" };
  }

  if (isClientFlow && !clientData) {
    return { status: "not-found" };
  }

  if (!checkoutOffering) {
    return { status: "not-found" };
  }

  if (isClientFlow && clientData && !clientOffering) {
    return { status: "not-found" };
  }

  const resolvedCheckoutOffering: CheckoutOffering = {
    ...checkoutOffering,
    currency: clientOffering?.customCurrency ?? checkoutOffering.currency
  };
  const priceOverride = clientOffering?.customPrice ?? null;
  const selectedSubscriptionPlan = subscriptionPlans.find((plan) => plan.days === currentUnits);
  const unitPrice = isSubscription
    ? (selectedSubscriptionPlan?.price ?? resolvedCheckoutOffering.price)
    : (priceOverride ?? resolvedCheckoutOffering.price);
  const totalPrice = isSubscription ? unitPrice : unitPrice * currentUnits;
  const sidebarMessage = resolveSidebarMessage({
    isClientFlow,
    step,
    hasPaymentInstructions,
    isFree: totalPrice === 0,
    confirmError,
    isPlaceholderSubmitted
  });

  function handleUnitsChange(value: number) {
    setSelectedUnits(value);

    if (isClientFlow) {
      void updateSearch({ unitsCount: value, step: searchStep });
    }
  }

  function handleFormSubmit() {
    if (isClientFlow) {
      if (totalPrice === 0) {
        void handleConfirmPayment();
        return;
      }

      void updateSearch({ unitsCount: currentUnits, step: "details" });
      return;
    }

    setIsPlaceholderSubmitted(true);
  }

  function handleBackToForm() {
    void updateSearch({ unitsCount: currentUnits, step: undefined });
  }

  async function handleConfirmPayment() {
    if (!clientToken) return;

    setIsConfirmingPayment(true);
    setConfirmError(null);

    try {
      await submitPublicPaymentConfirmation(clientToken, resolvedCheckoutOffering.id, currentUnits);
      await redirectToClientPage(clientData?.publicToken ?? clientToken);
    } catch (error) {
      if (getResponseStatus(error) === 409) {
        setConfirmError(m.payment_confirm_conflict());
        return;
      }

      setConfirmError(m.payment_confirm_failed());
      logger.error(error);
    } finally {
      setIsConfirmingPayment(false);
    }
  }

  return {
    status: "ready",
    state: {
      profile,
      offering: resolvedCheckoutOffering,
      clientToken,
      isClientFlow,
      unitValues,
      currentUnits,
      unitPrice,
      totalPrice,
      step,
      paymentInstructions,
      hasPaymentInstructions,
      isFormValid,
      isConfirmingPayment,
      confirmError,
      sidebarMessage
    },
    actions: {
      setIsFormValid,
      onUnitsChange: handleUnitsChange,
      onFormSubmit: handleFormSubmit,
      onBackToForm: handleBackToForm,
      onConfirmPayment: handleConfirmPayment
    }
  };
}
