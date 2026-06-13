import { OfferingBillingMode, type ClientOfferingDetailsDto } from "@verseup/core";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/shared/ui/components/tooltip";
import clientOfferingFormMapper from "../mappers/client-offering-form.mapper";
import { addExtraUnits } from "../service/client-offering.service";
import type { ClientOfferingAddAppointmentsFormValues } from "../types/client-offering.types";
import { clientOfferingAddAppointmentsFormSchema } from "../validations/client-offering-form.schema";

interface ClientOfferingAddAppointmentsDialogProps {
  clientOffering: ClientOfferingDetailsDto;
  onSaved: (clientOffering: ClientOfferingDetailsDto) => void;
  trigger: ReactNode;
  triggerTooltip?: ReactNode;
}

const EMPTY_VALUES: ClientOfferingAddAppointmentsFormValues = {
  operation: "add",
  unitsCount: "1"
};
const UNITS_COUNT_OPTIONS = Array.from({ length: 100 }, (_, index) => String(index + 1));

export function ClientOfferingAddAppointmentsDialog({
  clientOffering,
  onSaved,
  trigger,
  triggerTooltip
}: ClientOfferingAddAppointmentsDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] =
    useState<ClientOfferingAddAppointmentsFormValues | null>(null);

  const initialValues = useMemo(() => EMPTY_VALUES, []);

  const {
    control,
    formState: { errors, isValid },
    handleSubmit,
    reset
  } = useForm<ClientOfferingAddAppointmentsFormValues>({
    resolver: zodResolver(clientOfferingAddAppointmentsFormSchema),
    mode: "onChange",
    defaultValues: initialValues
  });

  const unitsCountValue =
    useWatch({
      control,
      name: "unitsCount"
    }) ?? "";
  const operationValue =
    useWatch({
      control,
      name: "operation"
    }) ?? "add";

  useEffect(() => {
    if (isOpen) {
      reset(initialValues);
    }
  }, [initialValues, isOpen, reset]);

  function handleConfirmOpenChange(open: boolean) {
    setIsConfirmOpen(open);

    if (!open) {
      setPendingValues(null);
    }
  }

  async function handleConfirmAddAppointments() {
    if (!pendingValues) {
      return;
    }

    setIsSubmitting(true);

    try {
      const updatedClientOffering = await addExtraUnits(
        clientOffering.id,
        clientOfferingFormMapper.toAddUnitsDto(pendingValues)
      );

      onSaved(updatedClientOffering);
      setIsConfirmOpen(false);
      setPendingValues(null);
      setIsOpen(false);
      logger.success(
        getSuccessMessage(
          clientOffering.offering.billingMode === OfferingBillingMode.Subscription,
          pendingValues.operation
        )
      );
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  const isSubscription = clientOffering.offering.billingMode === OfferingBillingMode.Subscription;
  const unitsCount = Number(unitsCountValue);
  const unitsDelta = operationValue === "subtract" ? -unitsCount : unitsCount;
  const nextBalance =
    Number.isInteger(unitsCount) && unitsCount > 0
      ? clientOffering.balance + unitsDelta
      : clientOffering.balance;
  const popoverTitle = isSubscription
    ? m.student_client_offering_add_days_title()
    : m.student_client_offering_add_appointments_title();

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        {triggerTooltip ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="top">{triggerTooltip}</TooltipContent>
          </Tooltip>
        ) : (
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        )}
        <PopoverContent
          align="end"
          className="w-[min(calc(100vw-2rem),320px)] p-4"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <div className="mb-4 space-y-1">
            <p className="text-sm font-semibold text-popup-foreground">{popoverTitle}</p>
            <p className="truncate text-xs font-medium text-popup-text-muted">
              {clientOffering.offering.title}
            </p>
          </div>

          <form
            onSubmit={handleSubmit((values) => {
              setPendingValues(values);
              setIsConfirmOpen(true);
            })}
            className="space-y-5"
          >
            <Controller
              control={control}
              name="operation"
              render={({ field }) => (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-popup-foreground">
                    {m.student_client_offering_operation_label()}
                  </p>
                  <div className="grid grid-cols-2 rounded-[20px] bg-popup-muted p-1">
                    {(["add", "subtract"] as const).map((operation) => (
                      <button
                        key={operation}
                        type="button"
                        className={cn(
                          "h-9 rounded-2xl text-sm font-medium text-popup-text-muted transition-colors",
                          field.value === operation && "bg-background text-foreground"
                        )}
                        onClick={() => field.onChange(operation)}
                      >
                        {operation === "add"
                          ? m.student_client_offering_operation_add()
                          : m.student_client_offering_operation_subtract()}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            />

            <div className="space-y-2">
              <p className="text-sm font-medium text-popup-foreground">
                {isSubscription
                  ? m.student_client_offering_add_days_label()
                  : m.student_client_offering_add_appointments_label()}
              </p>
              <Controller
                control={control}
                name="unitsCount"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger variant="dark" aria-invalid={Boolean(errors.unitsCount)}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {UNITS_COUNT_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <p className="mt-2 text-xs text-popup-text-muted">
                {isSubscription
                  ? m.student_client_offering_add_days_hint()
                  : m.student_client_offering_add_appointments_hint()}
              </p>
            </div>

            <div className="rounded-2xl bg-popup-muted/70 p-4">
              <p className="text-sm font-medium text-popup-foreground">
                {isSubscription
                  ? m.student_client_offering_add_days_new_balance({ count: nextBalance })
                  : m.student_client_offering_add_appointments_new_balance({
                      count: nextBalance
                    })}
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="light" disabled={!isValid || isSubmitting}>
                {getSubmitLabel(isSubscription, operationValue)}
              </Button>
            </div>
          </form>
        </PopoverContent>
      </Popover>

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={handleConfirmOpenChange}
        title={
          pendingValues
            ? getConfirmTitle(isSubscription, pendingValues.operation)
            : getConfirmTitle(isSubscription, "add")
        }
        description={
          pendingValues
            ? getConfirmDescription(
                isSubscription,
                pendingValues.operation,
                Number(pendingValues.unitsCount)
              )
            : getConfirmDescription(isSubscription, "add", 0)
        }
        confirmLabel={
          pendingValues
            ? getConfirmLabel(isSubscription, pendingValues.operation)
            : getConfirmLabel(isSubscription, "add")
        }
        isLoading={isSubmitting}
        onConfirm={handleConfirmAddAppointments}
      />
    </>
  );
}

function getSubmitLabel(isSubscription: boolean, operation: "add" | "subtract") {
  if (operation === "subtract") {
    return isSubscription
      ? m.student_client_offering_action_subtract_days()
      : m.student_client_offering_action_subtract_appointments();
  }

  return isSubscription
    ? m.student_client_offering_action_add_days()
    : m.student_client_offering_action_add_appointments();
}

function getConfirmTitle(isSubscription: boolean, operation: "add" | "subtract") {
  if (operation === "subtract") {
    return isSubscription
      ? m.student_client_offering_subtract_days_confirm_title()
      : m.student_client_offering_subtract_appointments_confirm_title();
  }

  return isSubscription
    ? m.student_client_offering_add_days_confirm_title()
    : m.student_client_offering_add_appointments_confirm_title();
}

function getConfirmDescription(
  isSubscription: boolean,
  operation: "add" | "subtract",
  count: number
) {
  if (operation === "subtract") {
    return isSubscription
      ? m.student_client_offering_subtract_days_confirm_description({ count })
      : m.student_client_offering_subtract_appointments_confirm_description({ count });
  }

  return isSubscription
    ? m.student_client_offering_add_days_confirm_description({ count })
    : m.student_client_offering_add_appointments_confirm_description({ count });
}

function getConfirmLabel(isSubscription: boolean, operation: "add" | "subtract") {
  if (operation === "subtract") {
    return isSubscription
      ? m.student_client_offering_subtract_days_confirm_action()
      : m.student_client_offering_subtract_appointments_confirm_action();
  }

  return isSubscription
    ? m.student_client_offering_add_days_confirm_action()
    : m.student_client_offering_add_appointments_confirm_action();
}

function getSuccessMessage(isSubscription: boolean, operation: "add" | "subtract") {
  if (operation === "subtract") {
    return isSubscription
      ? m.student_client_offering_subtract_days_success()
      : m.student_client_offering_subtract_appointments_success();
  }

  return isSubscription
    ? m.student_client_offering_add_days_success()
    : m.student_client_offering_add_appointments_success();
}
