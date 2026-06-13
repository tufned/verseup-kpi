import { Currency, OfferingBillingMode, OfferingType, type OfferingDto } from "@verseup/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useSessionStore } from "~/features/session/model";
import { createOffering, updateOffering } from "../service/offering.service";
import offeringFormMapper from "../mappers/offering-form.mapper";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Checkbox } from "~/shared/ui/components/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/shared/ui/components/dialog";
import { Input } from "~/shared/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { Textarea } from "~/shared/ui/components/textarea";
import { ComboboxMultiple } from "~/shared/ui/components/combobox";
import type { OfferingFormValues, SubscriptionPlanFormValue } from "../types/offering.types";
import {
  formatPrice,
  formatSubscriptionPlanDays,
  formatSubscriptionMonthlyRate,
  getSubscriptionPlanTotalFromMonthly,
  PACKAGE_OPTIONS,
  SUBSCRIPTION_PLAN_OPTIONS
} from "../utils/offering.utils";
import { offeringFormSchema } from "../validations/offering-form.schema";
import { OfferingPackagesField } from "./OfferingPackagesField";

interface OfferingDialogProps {
  isOpen: boolean;
  offering: OfferingDto | null;
  onOpenChange: (isOpen: boolean) => void;
  onSaved: (offering: OfferingDto, action: "created" | "updated") => void;
}

export function OfferingDialog({ isOpen, offering, onOpenChange, onSaved }: OfferingDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const initialValues = useMemo(() => offeringFormMapper.toFormValues(offering), [offering]);
  const isEditing = initialValues.id !== null;
  const {
    control,
    formState: { errors, isValid },
    handleSubmit,
    register,
    reset,
    setValue
  } = useForm<OfferingFormValues>({
    resolver: zodResolver(offeringFormSchema),
    mode: "onChange",
    defaultValues: initialValues
  });

  const selectedPackages =
    useWatch({
      control,
      name: "packages"
    }) ?? [];
  const billingMode =
    useWatch({
      control,
      name: "billingMode"
    }) ?? initialValues.billingMode;
  const selectedSubscriptionPlans =
    useWatch({
      control,
      name: "subscriptionPlans"
    }) ?? [];
  const userCurrency = useSessionStore((state) => state.user?.currency);
  const currency = (userCurrency as Currency | undefined) ?? Currency.UAH;
  const isFree =
    useWatch({
      control,
      name: "isFree"
    }) ?? initialValues.isFree;
  const isSubscription = billingMode === OfferingBillingMode.Subscription;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    reset(initialValues);
  }, [initialValues, isOpen, reset]);

  useEffect(() => {
    if (billingMode !== OfferingBillingMode.Subscription || isEditing) {
      return;
    }

    setValue("type", OfferingType.Individual, {
      shouldDirty: true,
      shouldValidate: true
    });
  }, [billingMode, isEditing, setValue]);

  function handlePackagesChange(packages: number[]) {
    setValue("packages", packages, {
      shouldDirty: true,
      shouldValidate: true
    });
  }

  function handleSubscriptionPlansChange(subscriptionPlans: SubscriptionPlanFormValue[]) {
    setValue("subscriptionPlans", subscriptionPlans, {
      shouldDirty: true,
      shouldValidate: true
    });
  }

  async function handleFormSubmit(values: OfferingFormValues) {
    setIsSubmitting(true);

    try {
      if (values.id) {
        const updatedOffering = await updateOffering(
          values.id,
          offeringFormMapper.toUpdateDto(values)
        );
        onSaved(updatedOffering, "updated");
      } else {
        const createdOffering = await createOffering(offeringFormMapper.toCreateDto(values));
        onSaved(createdOffering, "created");
      }

      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save offering", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-8 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold text-popup-foreground">
            {initialValues.id
              ? m.lesson_types_dialog_edit_title()
              : m.lesson_types_dialog_new_title()}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
          <Input
            {...register("title")}
            label={m.common_title()}
            labelClassName="text-popup-foreground"
            aria-invalid={Boolean(errors.title)}
            placeholder={m.lesson_types_title_placeholder()}
            variant="dark"
          />

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-popup-foreground">
              {m.common_description()}
            </span>
            <Textarea
              {...register("description")}
              aria-invalid={Boolean(errors.description)}
              className="min-h-24"
              variant="dark"
            />
          </label>

          {isEditing ? (
            <div>
              <span className="mb-2 block text-sm font-semibold text-popup-foreground">
                {m.lesson_types_type_label()}
              </span>
              <div className="rounded-2xl bg-popup-muted px-4 py-3 text-sm font-medium text-popup-foreground cursor-not-allowed">
                {initialValues.type === OfferingType.Group
                  ? m.lesson_types_type_group()
                  : m.lesson_types_type_individual()}
              </div>
            </div>
          ) : (
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-popup-foreground">
                {m.lesson_types_type_label()}
              </span>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger variant="dark">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={OfferingType.Individual}>
                        {m.lesson_types_type_individual()}
                      </SelectItem>
                      <SelectItem value={OfferingType.Group}>
                        {m.lesson_types_type_group()}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </label>
          )}

          {isEditing ? (
            <div>
              <span className="mb-2 block text-sm font-semibold text-popup-foreground">
                {m.lesson_types_billing_mode_label()}
              </span>
              <div className="cursor-not-allowed rounded-2xl bg-popup-muted px-4 py-3 text-sm font-medium text-popup-foreground">
                {initialValues.billingMode === OfferingBillingMode.Subscription
                  ? m.lesson_types_billing_subscription()
                  : m.lesson_types_billing_package()}
              </div>
            </div>
          ) : (
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-popup-foreground">
                {m.lesson_types_billing_mode_label()}
              </span>
              <Controller
                name="billingMode"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger variant="dark">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={OfferingBillingMode.Package}>
                        {m.lesson_types_billing_package()}
                      </SelectItem>
                      <SelectItem value={OfferingBillingMode.Subscription}>
                        {m.lesson_types_billing_subscription()}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </label>
          )}

          <Controller
            name="isFree"
            control={control}
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                name={field.name}
                onBlur={field.onBlur}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                label={m.lesson_types_free()}
                text={m.lesson_types_free_hint()}
                className="rounded-2xl bg-popup-muted hover:bg-popup-muted/80 data-[state=checked]:border-transparent data-[state=checked]:bg-popup-muted"
                labelClassName="text-popup-foreground"
                textClassName="text-popup-text-muted"
              />
            )}
          />

          {isSubscription ? (
            <SubscriptionPlansField
              selectedPlans={selectedSubscriptionPlans}
              currency={currency}
              isFree={isFree}
              onChange={handleSubscriptionPlansChange}
              invalid={Boolean(errors.subscriptionPlans)}
            />
          ) : (
            <div className="rounded-3xl bg-popup-muted p-5 flex flex-col gap-5">
              {!isFree ? (
                <Input
                  {...register("price")}
                  label={m.lesson_types_price_per_lesson()}
                  labelClassName="text-popup-foreground"
                  aria-invalid={Boolean(errors.price)}
                  type="number"
                  min="0"
                  suffix={currency}
                  variant="dark"
                />
              ) : null}

              <Input
                {...register("duration")}
                label={m.common_duration()}
                labelClassName="text-popup-foreground"
                aria-invalid={Boolean(errors.duration)}
                type="number"
                min="1"
                suffix={m.common_minutes()}
                variant="dark"
              />

              <OfferingPackagesField
                packageOptions={PACKAGE_OPTIONS}
                selectedPackages={selectedPackages}
                onChange={handlePackagesChange}
              />
            </div>
          )}

          {isEditing ? (
            <Controller
              name="isActive"
              control={control}
              render={({ field }) => (
                <Checkbox
                  checked={field.value}
                  name={field.name}
                  onBlur={field.onBlur}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  label={m.lesson_types_show_on_profile()}
                  className="rounded-2xl bg-popup-muted hover:bg-popup-muted/80 data-[state=checked]:border-transparent data-[state=checked]:bg-popup-muted"
                  labelClassName="text-popup-foreground"
                />
              )}
            />
          ) : null}

          <Controller
            name="isFeatured"
            control={control}
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                name={field.name}
                onBlur={field.onBlur}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                label={m.lesson_types_featured_on_profile()}
                text={m.lesson_types_featured_on_profile_hint()}
                className="rounded-2xl bg-popup-muted hover:bg-popup-muted/80 data-[state=checked]:border-transparent data-[state=checked]:bg-popup-muted"
                labelClassName="text-popup-foreground"
                textClassName="text-popup-text-muted"
              />
            )}
          />

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="light" disabled={isSubmitting || !isValid}>
              {isSubmitting
                ? m.common_saving()
                : initialValues.id
                  ? m.common_update()
                  : m.common_create()}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface SubscriptionPlansFieldProps {
  selectedPlans: SubscriptionPlanFormValue[];
  currency: Currency;
  isFree: boolean;
  invalid: boolean;
  onChange: (plans: SubscriptionPlanFormValue[]) => void;
}

function SubscriptionPlansField({
  selectedPlans,
  currency,
  isFree,
  invalid,
  onChange
}: SubscriptionPlansFieldProps) {
  const selectedPlanByDays = new Map(selectedPlans.map((plan) => [plan.days, plan]));
  const optionDays = new Set<number>(SUBSCRIPTION_PLAN_OPTIONS);
  const options = SUBSCRIPTION_PLAN_OPTIONS.map((days) => ({
    value: String(days),
    label: formatSubscriptionPlanDays(days)
  }));

  function handlePeriodsChange(values: string[]) {
    const nextPlans = values
      .map(Number)
      .filter((days) => optionDays.has(days))
      .sort((left, right) => left - right)
      .map((days) => selectedPlanByDays.get(days) ?? { days, price: "" });

    onChange(nextPlans);
  }

  function handlePriceChange(days: number, price: string) {
    onChange(selectedPlans.map((plan) => (plan.days === days ? { ...plan, price } : plan)));
  }

  return (
    <div>
      <span className="mb-2 block text-sm font-semibold text-popup-foreground">
        {m.lesson_types_subscription_plans()}
      </span>
      <div className="space-y-3" aria-invalid={invalid}>
        <ComboboxMultiple
          options={options}
          value={selectedPlans.map((plan) => String(plan.days))}
          placeholder={m.lesson_types_subscription_period_placeholder()}
          searchPlaceholder={m.lesson_types_subscription_period_search()}
          onChange={handlePeriodsChange}
        />

        {selectedPlans.length > 0 ? (
          <div className="space-y-2 rounded-2xl bg-popup-muted/70 p-3">
            {selectedPlans.map((plan) => {
              const monthlyPrice = Number(plan.price) || 0;
              const planTotal = getSubscriptionPlanTotalFromMonthly(monthlyPrice, plan.days);

              return (
                <div key={plan.days} className="grid gap-2 sm:grid-cols-[7rem_1fr] sm:items-center">
                  <span className="text-sm font-medium text-popup-foreground">
                    {formatSubscriptionPlanDays(plan.days)}
                  </span>
                  {!isFree ? (
                    <div className="space-y-1">
                      <Input
                        value={plan.price}
                        onChange={(event) => handlePriceChange(plan.days, event.target.value)}
                        aria-invalid={invalid}
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        placeholder={m.lesson_types_subscription_price_per_month()}
                        suffix={currency}
                        variant="dark"
                        className="h-9"
                      />
                      <p className="text-xs text-popup-text-muted">
                        {m.lesson_types_subscription_plan_total({
                          rate: formatSubscriptionMonthlyRate(monthlyPrice, currency),
                          period: formatSubscriptionPlanDays(plan.days),
                          price: formatPrice(planTotal, currency)
                        })}
                      </p>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
