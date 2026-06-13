import { Currency, OfferingBillingMode, type ClientOfferingDetailsDto } from "@verseup/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  formatPrice,
  formatSubscriptionMonthlyRate,
  formatSubscriptionPlanDays,
  getSubscriptionPlanTotalFromMonthly,
  OfferingPackagesField
} from "~/entities/offering";
import { PaymentInstructionsEditor } from "~/features/payment";
import { m } from "~/paraglide/messages";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { Input } from "~/shared/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import clientOfferingFormMapper from "../mappers/client-offering-form.mapper";
import { updateClientOffering } from "../service/client-offering.service";
import type { ClientOfferingFormValues } from "../types/client-offering.types";
import { clientOfferingFormSchema } from "../validations/client-offering-form.schema";

interface ClientOfferingDialogProps {
  isOpen: boolean;
  clientOffering: ClientOfferingDetailsDto | null;
  onOpenChange: (isOpen: boolean) => void;
  onSaved: (clientOffering: ClientOfferingDetailsDto) => void;
}

const EMPTY_VALUES: ClientOfferingFormValues = {
  customCurrency: Currency.UAH,
  customPrice: "",
  customPackages: [],
  customSubscriptionPlans: [],
  customPaymentInstructions: ""
};

export function ClientOfferingDialog({
  isOpen,
  clientOffering,
  onOpenChange,
  onSaved
}: ClientOfferingDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const initialValues = useMemo(
    () => (clientOffering ? clientOfferingFormMapper.toFormValues(clientOffering) : EMPTY_VALUES),
    [clientOffering]
  );
  const packageOptions = useMemo(
    () => (clientOffering ? clientOfferingFormMapper.getPackageOptions(clientOffering) : []),
    [clientOffering]
  );

  const {
    control,
    formState: { errors, isValid },
    handleSubmit,
    register,
    reset,
    setValue
  } = useForm<ClientOfferingFormValues>({
    resolver: zodResolver(clientOfferingFormSchema),
    mode: "onChange",
    defaultValues: initialValues
  });

  const selectedPackages =
    useWatch({
      control,
      name: "customPackages"
    }) ?? [];
  const selectedSubscriptionPlans =
    useWatch({
      control,
      name: "customSubscriptionPlans"
    }) ?? [];
  const customCurrency = useWatch({
    control,
    name: "customCurrency"
  });
  const customPaymentInstructions =
    useWatch({
      control,
      name: "customPaymentInstructions"
    }) ?? "";

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    reset(initialValues);
  }, [initialValues, isOpen, reset]);

  function handlePackagesChange(packages: number[]) {
    setValue("customPackages", packages, {
      shouldDirty: true,
      shouldValidate: true
    });
  }

  function handleSubscriptionPlanPriceChange(days: number, price: string) {
    setValue(
      "customSubscriptionPlans",
      selectedSubscriptionPlans.map((plan) => (plan.days === days ? { ...plan, price } : plan)),
      {
        shouldDirty: true,
        shouldValidate: true
      }
    );
  }

  async function handleFormSubmit(values: ClientOfferingFormValues) {
    if (!clientOffering) {
      return;
    }

    setIsSubmitting(true);

    try {
      const updatedClientOffering = await updateClientOffering(
        clientOffering.id,
        clientOfferingFormMapper.toCustomizeDto(values, clientOffering)
      );

      onSaved(updatedClientOffering);
      onOpenChange(false);
      logger.success(m.student_client_offering_dialog_saved());
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!clientOffering) {
    return null;
  }

  const defaultPrice = clientOffering.offering.price;
  const currentPrice = clientOffering.customPrice ?? defaultPrice;
  const selectedCurrency = customCurrency ?? clientOffering.offering.currency;
  const isSubscription = clientOffering.offering.billingMode === OfferingBillingMode.Subscription;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-6 p-8 sm:max-w-xl"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader className="gap-3">
          <DialogTitle className="text-2xl font-semibold text-popup-foreground">
            {m.student_client_offering_customize_title()}
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-popup-text-muted">
            {m.student_client_offering_customize_description()}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-3xl bg-popup-muted/70 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-lg font-semibold text-popup-foreground">
                {clientOffering.offering.title}
              </p>
              <p className="text-sm text-popup-text-muted">
                {isSubscription
                  ? m.student_client_offering_days_left({ count: clientOffering.balance })
                  : m.student_client_offering_balance_left({ count: clientOffering.balance })}
              </p>
            </div>

            {!isSubscription ? (
              <div className="rounded-full bg-background px-4 py-2 text-sm font-medium text-foreground">
                {formatPrice(currentPrice, selectedCurrency)}
              </div>
            ) : null}
          </div>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
          <div>
            <span className="mb-2 block text-sm font-semibold text-popup-foreground">
              {m.settings_currency_label()}
            </span>
            <Select
              value={selectedCurrency}
              onValueChange={(nextCurrency) =>
                setValue("customCurrency", nextCurrency as Currency, {
                  shouldDirty: true,
                  shouldValidate: true
                })
              }
            >
              <SelectTrigger variant="dark">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(Currency).map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isSubscription ? (
            <div>
              <span className="mb-2 block text-sm font-semibold text-popup-foreground">
                {m.student_client_offering_dialog_subscription_plans()}
              </span>
              <div className="space-y-2 rounded-2xl bg-popup-muted/70 p-3">
                {selectedSubscriptionPlans.map((plan) => {
                  const monthlyPrice = Number(plan.price) || 0;
                  const planTotal = getSubscriptionPlanTotalFromMonthly(monthlyPrice, plan.days);

                  return (
                    <label
                      key={plan.days}
                      className="grid gap-2 sm:grid-cols-[7rem_1fr] sm:items-center"
                    >
                      <span className="text-sm font-medium text-popup-foreground">
                        {formatSubscriptionPlanDays(plan.days)}
                      </span>
                      <div className="space-y-1">
                        <Input
                          value={plan.price}
                          onChange={(event) =>
                            handleSubscriptionPlanPriceChange(plan.days, event.target.value)
                          }
                          aria-invalid={Boolean(errors.customSubscriptionPlans)}
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          placeholder={m.lesson_types_subscription_price_per_month()}
                          suffix={selectedCurrency}
                          variant="dark"
                          className="h-9"
                        />
                        <p className="text-xs text-popup-text-muted">
                          {m.lesson_types_subscription_plan_total({
                            rate: formatSubscriptionMonthlyRate(monthlyPrice, selectedCurrency),
                            period: formatSubscriptionPlanDays(plan.days),
                            price: formatPrice(planTotal, selectedCurrency)
                          })}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <div>
                <Input
                  {...register("customPrice")}
                  label={m.student_client_offering_dialog_pricing()}
                  labelClassName="text-popup-foreground"
                  aria-invalid={Boolean(errors.customPrice)}
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder={`${defaultPrice}`}
                  suffix={selectedCurrency}
                  variant="dark"
                />
                <p className="mt-2 text-xs text-popup-text-muted">
                  {m.student_client_offering_default_price({
                    price: formatPrice(defaultPrice, clientOffering.offering.currency)
                  })}
                </p>
              </div>

              <OfferingPackagesField
                packageOptions={packageOptions}
                selectedPackages={selectedPackages}
                onChange={handlePackagesChange}
                label={m.student_client_offering_dialog_packages()}
              />
            </>
          )}

          <div>
            <p className="mb-2 text-sm font-semibold text-popup-foreground">
              {m.student_client_offering_dialog_payment_instructions()}
            </p>
            <PaymentInstructionsEditor
              idPrefix="client-offering-payment-instructions"
              value={customPaymentInstructions}
              onChange={(nextValue) =>
                setValue("customPaymentInstructions", nextValue, {
                  shouldDirty: true,
                  shouldValidate: true
                })
              }
              variant="dark"
              linkPlaceholder={m.student_client_offering_dialog_payment_instructions_placeholder()}
            />
            <p className="mt-2 text-xs leading-5 text-popup-text-muted">
              {m.student_client_offering_dialog_payment_instructions_hint()}
            </p>
            {errors.customPaymentInstructions ? (
              <p className="mt-2 text-xs text-destructive">
                {errors.customPaymentInstructions.message}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="light" disabled={isSubmitting || !isValid}>
              {isSubmitting ? m.common_saving() : m.common_save()}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
