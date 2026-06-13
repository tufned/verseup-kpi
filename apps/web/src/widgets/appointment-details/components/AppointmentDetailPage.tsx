import { useCallback, useEffect, useState } from "react";
import { Cancel01Icon, Clock01Icon, SparklesIcon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { Dialog as DialogPrimitive } from "radix-ui";
import { AppointmentChargeIndicator, AppointmentPaymentIndicator } from "~/entities/appointment";
import { AppointmentCardAvatars } from "~/entities/appointment/components/appointments-card/AppointmentCardAvatars";
import { AppointmentStatusPopover } from "~/entities/appointment/components/appointment-status/AppointmentStatusPopover";
import { OfferingBillingMode } from "@verseup/core";
import { formatPrice } from "~/entities/offering";
import { StaffAvatar } from "~/entities/staff";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";
import { cn } from "~/shared/lib/utils/cn";
import type { AppointmentDetailOptions } from "../model/appointment-detail.types";
import { useAppointmentDetailPage } from "../model/use-appointment-detail-page";
import { AppointmentNotes } from "./AppointmentNotes";
import { AppointmentParticipantsList } from "./AppointmentParticipantsList";
import { AppointmentTopicEditor } from "./AppointmentTopicEditor";
import { AppointmentVocabulary } from "./AppointmentVocabulary";
import { PublicAppointmentVocabulary } from "./PublicAppointmentVocabulary";
import { AppointmentDetailDialogs } from "./AppointmentDetailDialogs";

interface AppointmentDetailPageProps {
  appointmentId: number;
  options?: AppointmentDetailOptions;
  onClose?: () => void;
}

export function AppointmentDetailPage({
  appointmentId,
  options,
  onClose
}: AppointmentDetailPageProps) {
  const [open, setOpen] = useState(false);
  const {
    mode,
    appointment,
    loading,
    cancellationPolicyHours,
    timeZone,
    meta,
    topic,
    notes,
    dialogs,
    actions
  } = useAppointmentDetailPage(appointmentId, options);

  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const canClientManageIndividualAppointment =
    mode === "publicClient" && meta ? !meta.isGroup : false;
  const canStaffManageAppointment = mode === "publicStaff";
  const canManageAppointment =
    mode === "private" || canStaffManageAppointment || canClientManageIndividualAppointment;
  const canManageStaffScopedAppointment = mode === "private" || canStaffManageAppointment;

  const handleOpenChange = useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next) {
        setTimeout(() => {
          onClose?.();
        }, 200);
      }
    },
    [onClose]
  );

  const showPrice = Boolean(
    meta &&
    meta.billingMode === OfferingBillingMode.Package &&
    (mode !== "publicStaff" || meta.staffCompensation !== null)
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange} modal={false}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onInteractOutside={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-none flex-col border-l border-input bg-background shadow-2xl shadow-black/15 outline-none",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
            "data-[state=open]:duration-300 data-[state=closed]:duration-200",
            "lg:w-[620px] xl:w-[700px]"
          )}
        >
          <DialogPrimitive.Title className="sr-only">
            {meta?.topic || m.appointment_detail_untitled()}
          </DialogPrimitive.Title>

          {loading ? (
            <div className="flex h-full items-center justify-center">
              <Loader />
            </div>
          ) : !appointment || !meta ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="text-sm text-text-secondary">{m.page_student_not_found()}</p>
              <Button variant="ghost" onClick={() => handleOpenChange(false)}>
                {m.appointment_detail_back()}
              </Button>
            </div>
          ) : (
            <div className="flex h-full min-h-0 flex-col">
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border/70 bg-background/85 px-4 py-2 backdrop-blur-md md:px-6">
                <button
                  type="button"
                  onClick={() => handleOpenChange(false)}
                  aria-label={m.appointment_detail_close()}
                  className="grid size-11 place-items-center rounded-2xl corner-superellipse/1.125 cursor-pointer text-text-secondary transition-colors hover:bg-background-secondary hover:text-primary"
                >
                  <Icon icon={Cancel01Icon} size={22} strokeWidth={2.5} />
                </button>

                <div className="flex items-center gap-2">
                  {topic.isSaving && (
                    <span className="hidden items-center gap-1.5 text-xs text-text-tertiary sm:flex">
                      <span
                        className="size-1.5 animate-pulse rounded-full bg-text-accent"
                        aria-hidden
                      />
                      {m.common_saving()}
                    </span>
                  )}
                  {meta.isCharged && <AppointmentChargeIndicator />}
                  <AppointmentPaymentIndicator paymentStatus={meta.paymentStatus} />
                  <AppointmentStatusPopover
                    status={meta.displayStatus}
                    onCancel={
                      meta.isScheduled && canManageAppointment
                        ? actions.openCancelDialog
                        : undefined
                    }
                    onUncancel={
                      canManageStaffScopedAppointment && meta.isCancelled
                        ? actions.handleUncancel
                        : undefined
                    }
                    onComplete={meta.canComplete ? actions.handleComplete : undefined}
                    onReschedule={
                      (meta.isScheduled || meta.isCancelled) && canManageAppointment
                        ? actions.openRescheduleDialog
                        : undefined
                    }
                    onUndoCharge={meta.canUndoCharge ? actions.openUndoChargeDialog : undefined}
                    onUncomplete={
                      canManageStaffScopedAppointment && meta.isCompleted
                        ? actions.handleUncomplete
                        : undefined
                    }
                    onDelete={
                      canManageStaffScopedAppointment && (meta.isScheduled || meta.isCancelled)
                        ? actions.openDeleteDialog
                        : undefined
                    }
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="mx-auto flex max-w-[640px] flex-col gap-6 px-5 pt-6 pb-12 md:px-8 md:pt-8 md:pb-16">
                  <section className="flex flex-col gap-4">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold tracking-[0.18em] text-text-tertiary uppercase">
                      <span>{meta.weekday}</span>
                      <span aria-hidden className="size-1 rounded-full bg-text-tertiary/70" />
                      <span>
                        {meta.day} {meta.month} {meta.year}
                      </span>
                      <span aria-hidden className="size-1 rounded-full bg-text-tertiary/70" />
                      <span className="text-primary">{meta.timeRange}</span>
                    </p>

                    <AppointmentTopicEditor controller={topic} />

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-text-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon icon={Clock01Icon} size={14} />
                        {meta.duration}m
                      </span>
                      <span aria-hidden className="size-1 rounded-full bg-border" />
                      <span className="inline-flex items-center gap-1.5">
                        <Icon icon={UserGroupIcon} size={14} />
                        {meta.isGroup
                          ? m.appointment_detail_session_group()
                          : m.appointment_detail_session_individual()}
                      </span>
                    </div>
                  </section>

                  <section className="flex items-center gap-4 rounded-[28px] bg-background-secondary/70 px-5 py-4 corner-superellipse/1.5">
                    <AppointmentCardAvatars appointment={appointment} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] font-semibold text-primary">
                        {meta.displayName}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-text-secondary">
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <Icon icon={SparklesIcon} size={12} className="text-text-tertiary" />
                          <span className="truncate">{appointment.offering.title}</span>
                        </span>
                        {showPrice && (
                          <>
                            <span aria-hidden className="size-1 rounded-full bg-border" />
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 font-medium",
                                meta.hasCustomPrice ? "text-text-accent" : "text-primary"
                              )}
                              title={
                                meta.hasCustomPrice
                                  ? `${m.appointment_detail_list_price()} ${formatPrice(meta.price, meta.currency)}`
                                  : undefined
                              }
                            >
                              {formatPrice(meta.effectivePrice, meta.currency)}
                              {meta.hasCustomPrice && (
                                <span className="text-[10px] tracking-wide text-text-tertiary uppercase">
                                  {m.appointment_detail_custom_price_badge()}
                                </span>
                              )}
                            </span>
                          </>
                        )}
                        {options?.showStaffAssignment !== false && appointment.staff ? (
                          <>
                            <span aria-hidden className="size-1 rounded-full bg-border" />
                            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-primary">
                              <StaffAvatar
                                avatar={appointment.staff.avatar}
                                name={appointment.staff.name}
                                className="size-5 bg-background"
                              />
                              <span className="max-w-[11rem] truncate">
                                {appointment.staff.name}
                              </span>
                            </span>
                          </>
                        ) : null}
                      </span>
                    </div>
                  </section>

                  <AppointmentParticipantsList
                    participants={appointment.participants}
                    linkParticipants={mode === "private"}
                    staffToken={
                      mode === "publicStaff" ? options?.publicStaff?.staffToken : undefined
                    }
                    showBalance={canManageStaffScopedAppointment}
                  />

                  <div className="h-px bg-border/60" aria-hidden />

                  {mode === "private" && (
                    <>
                      <AppointmentVocabulary appointmentId={appointment.id} />
                      <div className="h-px bg-border/60" aria-hidden />
                    </>
                  )}

                  {mode === "publicClient" && options?.publicClient?.clientToken && (
                    <PublicAppointmentVocabulary
                      token={options.publicClient.clientToken}
                      appointmentId={appointment.id}
                    />
                  )}

                  <AppointmentNotes notes={notes} />
                </div>
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>

      {appointment && meta && (
        <AppointmentDetailDialogs
          appointment={appointment}
          mode={mode}
          cancellationPolicyHours={cancellationPolicyHours}
          timeZone={timeZone}
          meta={meta}
          dialogs={dialogs}
          actions={actions}
        />
      )}
    </DialogPrimitive.Root>
  );
}
