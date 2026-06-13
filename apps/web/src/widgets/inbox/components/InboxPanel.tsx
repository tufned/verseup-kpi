import { Link } from "@tanstack/react-router";
import {
  NotificationType,
  OfferingBillingMode,
  TransactionStatus,
  type ClientJoinedInboxItemDto,
  type InboxItemDto,
  type PaymentInboxItemDto
} from "@verseup/core";
import { TickDouble01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useState } from "react";
import { ClientAvatar } from "~/entities/client/components/ClientAvatar";
import { formatPrice } from "~/entities/offering";
import { usePaymentInboxStore } from "~/features/payment";
import { useTutorTimeZone } from "~/features/session";
import { useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { formatZonedDateTime } from "~/shared/lib/time-zone";
import { cn } from "~/shared/lib/utils/cn";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";

export interface InboxPanelController {
  items: InboxItemDto[];
  isLoading: boolean;
  loadInbox: () => Promise<void>;
  approve?: (paymentTransactionId: number) => Promise<void>;
  decline?: (paymentTransactionId: number) => Promise<void>;
  markReadMany: (notificationIds: number[]) => Promise<void>;
}

interface InboxPanelProps {
  className?: string;
  controller?: InboxPanelController;
  onNavigate?: () => void;
  timeZone?: string;
}

export function InboxPanel({ className, controller, onNavigate, timeZone }: InboxPanelProps) {
  const accessToken = useSessionStore((state) => state.accessToken);
  const tutorTimeZone = useTutorTimeZone();
  const privateController = usePaymentInboxStore();
  const hasExternalController = controller !== undefined;
  const { items, isLoading, loadInbox, approve, decline, markReadMany }: InboxPanelController =
    controller ?? privateController;
  const [processingPaymentId, setProcessingPaymentId] = useState<number | null>(null);
  const [processingAction, setProcessingAction] = useState<"approve" | "decline" | null>(null);
  const [isMarkingReadable, setIsMarkingReadable] = useState(false);
  const [paymentToApprove, setPaymentToApprove] = useState<PaymentInboxItemDto | null>(null);
  const [paymentToDecline, setPaymentToDecline] = useState<PaymentInboxItemDto | null>(null);

  useEffect(() => {
    if (!hasExternalController && !accessToken) {
      return;
    }

    void loadInbox().catch((error) => {
      logger.error(error);
    });
  }, [accessToken, hasExternalController, loadInbox]);

  const groupedItems = useMemo(() => {
    const active: InboxItemDto[] = [];
    const archived: InboxItemDto[] = [];

    for (const item of items) {
      if (isInboxItemDimmed(item)) {
        archived.push(item);
      } else {
        active.push(item);
      }
    }

    return { active, archived };
  }, [items]);

  const readableNotificationIds = useMemo(
    () =>
      items
        .filter((item) => !item.isRead && !requiresConfirmation(item))
        .map((item) => item.notificationId),
    [items]
  );
  const unreadCount = items.filter((item) => !item.isRead).length;
  const formatTimestamp = useMemo(
    () => (date: Date | string) => formatZonedDateTime(date, timeZone ?? tutorTimeZone),
    [timeZone, tutorTimeZone]
  );
  const isDeclineConfirmationLoading =
    processingPaymentId === paymentToDecline?.paymentTransactionId &&
    processingAction === "decline";
  const isApproveConfirmationLoading =
    processingPaymentId === paymentToApprove?.paymentTransactionId &&
    processingAction === "approve";

  async function handleAction(
    action: "approve" | "decline",
    paymentTransactionId: number
  ): Promise<boolean> {
    const handler = action === "approve" ? approve : decline;

    if (!handler) {
      return false;
    }

    setProcessingPaymentId(paymentTransactionId);
    setProcessingAction(action);

    try {
      await handler(paymentTransactionId);

      return true;
    } catch (error) {
      logger.error(error);

      return false;
    } finally {
      setProcessingPaymentId(null);
      setProcessingAction(null);
    }
  }

  async function handleMarkReadableRead(): Promise<void> {
    if (readableNotificationIds.length === 0) {
      return;
    }

    setIsMarkingReadable(true);

    try {
      await markReadMany(readableNotificationIds);
    } catch (error) {
      logger.error(error);
    } finally {
      setIsMarkingReadable(false);
    }
  }

  function renderItem(item: InboxItemDto) {
    if (item.type === NotificationType.PaymentConfirmationRequested) {
      const isProcessing = processingPaymentId === item.paymentTransactionId;
      const canProcessPayment = Boolean(approve && decline);

      return (
        <InboxItemCard
          key={item.notificationId}
          item={item}
          formatTimestamp={formatTimestamp}
          isProcessing={isProcessing}
          processingAction={processingAction}
          onApprove={canProcessPayment ? () => setPaymentToApprove(item) : undefined}
          onDecline={canProcessPayment ? () => setPaymentToDecline(item) : undefined}
        />
      );
    }

    return (
      <InboxItemCard
        key={item.notificationId}
        item={item}
        formatTimestamp={formatTimestamp}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div
      className={cn(
        "flex h-[calc(100dvh-1.5rem)] w-[min(400px,calc(100vw-1rem))] flex-col overflow-hidden p-4 pb-0 text-popup-foreground",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 className="truncate text-xl font-medium">{m.page_inbox_title()}</h2>
          {unreadCount > 0 && (
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[#f05154] text-sm font-semibold text-white">
              {unreadCount}
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="outline-dark"
          size="sm"
          disabled={readableNotificationIds.length === 0 || isMarkingReadable}
          aria-label={m.inbox_mark_read()}
          onClick={() => void handleMarkReadableRead()}
          className="text-popup-foreground disabled:opacity-40"
        >
          {isMarkingReadable ? (
            <Loader size="sm" />
          ) : (
            <Icon icon={TickDouble01Icon} className="size-5" />
          )}
          <span>{m.inbox_mark_read()}</span>
        </Button>
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader size="lg" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-8 text-center">
            <p className="text-base font-medium">{m.inbox_empty_title()}</p>
            <p className="mt-2 text-sm leading-6 text-popup-text-muted">
              {m.inbox_empty_description()}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {groupedItems.active.map(renderItem)}

            {groupedItems.archived.length > 0 && (
              <div className="pt-5">
                <p className="px-1 text-sm font-medium text-popup-text-muted">
                  {m.inbox_this_week()}
                </p>
                <div className="mt-3 space-y-3 pb-5">{groupedItems.archived.map(renderItem)}</div>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={paymentToApprove !== null}
        title={m.inbox_payment_approve_confirm_title()}
        description={m.inbox_payment_approve_confirm_description()}
        confirmLabel={m.inbox_payment_approve_confirm_action()}
        isLoading={isApproveConfirmationLoading}
        onOpenChange={(open) => {
          if (isApproveConfirmationLoading) {
            return;
          }

          if (!open) {
            setPaymentToApprove(null);
          }
        }}
        onConfirm={async () => {
          if (!paymentToApprove) {
            return;
          }

          const approved = await handleAction("approve", paymentToApprove.paymentTransactionId);

          if (approved) {
            setPaymentToApprove(null);
          }
        }}
      />

      <ConfirmDialog
        open={paymentToDecline !== null}
        title={m.inbox_payment_decline_confirm_title()}
        description={m.inbox_payment_decline_confirm_description()}
        confirmLabel={m.inbox_payment_decline_confirm_action()}
        variant="destructive"
        isLoading={isDeclineConfirmationLoading}
        onOpenChange={(open) => {
          if (isDeclineConfirmationLoading) {
            return;
          }

          if (!open) {
            setPaymentToDecline(null);
          }
        }}
        onConfirm={async () => {
          if (!paymentToDecline) {
            return;
          }

          const declined = await handleAction("decline", paymentToDecline.paymentTransactionId);

          if (declined) {
            setPaymentToDecline(null);
          }
        }}
      />
    </div>
  );
}

function InboxItemCard({
  item,
  formatTimestamp,
  isProcessing = false,
  processingAction = null,
  onApprove,
  onDecline,
  onNavigate
}: {
  item: InboxItemDto;
  formatTimestamp: (date: Date | string) => string;
  isProcessing?: boolean;
  processingAction?: "approve" | "decline" | null;
  onApprove?: () => void;
  onDecline?: () => void;
  onNavigate?: () => void;
}) {
  const isDimmed = isInboxItemDimmed(item);
  const title = getInboxItemTitle(item);
  const detail = getInboxItemDetail(item, formatTimestamp);
  const cardContent = (
    <>
      <div className="flex items-start gap-2.5">
        <ClientAvatar
          avatar={item.client.avatar}
          name={item.client.name}
          seed={item.client.id}
          className={cn("mt-0.5 size-8 shrink-0 rounded-full", isDimmed && "opacity-70")}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2.5">
            <p
              className={cn(
                "min-w-0 text-[15px] font-semibold leading-5",
                isDimmed ? "text-popup-foreground/75" : "text-foreground"
              )}
            >
              {title}
            </p>
            <span
              className={cn(
                "shrink-0 pt-0.5 text-xs font-medium",
                isDimmed ? "text-popup-foreground/40" : "text-text-secondary"
              )}
            >
              {formatInboxAge(item.createdAt)}
            </span>
          </div>

          {detail}
        </div>
      </div>

      {item.type === NotificationType.PaymentConfirmationRequested &&
        requiresConfirmation(item) &&
        onApprove &&
        onDecline && (
          <div className="mt-3 flex flex-wrap gap-2 pl-[42px]">
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={isProcessing}
              onClick={onDecline}
              className="border-black/10 text-foreground hover:bg-black/5"
            >
              {isProcessing && processingAction === "decline"
                ? m.common_saving()
                : m.inbox_payment_decline()}
            </Button>
            <Button type="button" size="xs" disabled={isProcessing} onClick={onApprove}>
              {isProcessing && processingAction === "approve"
                ? m.common_saving()
                : m.inbox_payment_approve()}
            </Button>
          </div>
        )}
    </>
  );

  const className = cn(
    "rounded-[20px] px-3.5 py-3 corner-superellipse/1.25 transition-colors",
    isDimmed ? "bg-white/12 text-popup-foreground" : "bg-white text-foreground"
  );

  if (item.type === NotificationType.ClientJoinedFromPublicProfile) {
    return (
      <Link
        to={ROUTES.clients}
        params={{ id: String(item.client.id) }}
        onClick={onNavigate}
        className={cn(className, "block hover:bg-white/90", isDimmed && "hover:bg-white/16")}
      >
        {cardContent}
      </Link>
    );
  }

  if (item.type !== NotificationType.PaymentConfirmationRequested) {
    return (
      <Link
        to="."
        search={(previous: Record<string, unknown> | undefined) => ({
          ...(previous ?? {}),
          appointment: item.appointment.id
        })}
        onClick={onNavigate}
        className={cn(className, "block hover:bg-white/90", isDimmed && "hover:bg-white/16")}
      >
        {cardContent}
      </Link>
    );
  }

  return <article className={className}>{cardContent}</article>;
}

function getInboxItemDetail(item: InboxItemDto, formatTimestamp: (date: Date | string) => string) {
  const isDimmed = isInboxItemDimmed(item);

  if (item.type === NotificationType.PaymentConfirmationRequested) {
    return <PaymentInboxDetail item={item} isDimmed={isDimmed} />;
  }

  if (item.type === NotificationType.ClientJoinedFromPublicProfile) {
    return <ClientRequestInboxDetail item={item} isDimmed={isDimmed} />;
  }

  const appointmentTitle = item.appointment.topic.trim() || item.appointment.offeringTitle;
  const replacementStartsAt = item.appointment.replacementStartsAt;
  const replacementEndsAt = item.appointment.replacementEndsAt;
  const hasReplacement = replacementStartsAt !== null && replacementEndsAt !== null;
  const clientComment = item.appointment.clientComment?.trim() ?? "";

  return (
    <div className="mt-2.5 space-y-1">
      <p
        className={cn(
          "text-xs font-medium",
          isDimmed ? "text-popup-foreground/60" : "text-foreground"
        )}
      >
        {appointmentTitle}
      </p>
      <p className={cn("text-xs", isDimmed ? "text-popup-foreground/45" : "text-text-secondary")}>
        {hasReplacement
          ? m.inbox_appointment_previous_time({
              date: formatTimestamp(item.appointment.startsAt)
            })
          : m.inbox_appointment_time({
              date: formatTimestamp(item.appointment.startsAt)
            })}
      </p>
      {hasReplacement ? (
        <p className={cn("text-xs", isDimmed ? "text-popup-foreground/45" : "text-text-secondary")}>
          {m.inbox_appointment_new_time({
            date: formatTimestamp(replacementStartsAt)
          })}
        </p>
      ) : null}
      {clientComment.length > 0 ? (
        <div className="pt-1.5">
          <p
            className={cn(
              "text-xs font-semibold",
              isDimmed ? "text-popup-foreground/55" : "text-text-secondary"
            )}
          >
            {m.inbox_appointment_client_comment_label()}
          </p>
          <p
            className={cn(
              "mt-1 whitespace-pre-wrap break-words rounded-2xl px-2.5 py-2 text-xs leading-5",
              isDimmed
                ? "bg-white/10 text-popup-foreground/55"
                : "bg-background-secondary text-foreground"
            )}
          >
            {clientComment}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function PaymentInboxDetail({ item, isDimmed }: { item: PaymentInboxItemDto; isDimmed: boolean }) {
  const statusLabel = getPaymentStatusLabel(item);

  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-2">
      <span
        className={cn(
          "inline-flex h-7 items-center rounded-full px-2.5 text-sm font-semibold",
          isDimmed
            ? "bg-white/10 text-popup-foreground/65"
            : "bg-[#e5f0ff] text-accent-secondary-color"
        )}
      >
        + {formatPrice(item.amount, item.currency)}
      </span>
      {statusLabel ? (
        <span
          className={cn(
            "inline-flex h-7 items-center rounded-full px-2.5 text-xs font-semibold",
            isDimmed
              ? "bg-white/10 text-popup-foreground/55"
              : "bg-background-secondary text-foreground"
          )}
        >
          {statusLabel}
        </span>
      ) : null}
    </div>
  );
}

function ClientRequestInboxDetail({
  item,
  isDimmed
}: {
  item: ClientJoinedInboxItemDto;
  isDimmed: boolean;
}) {
  const contacts = getClientRequestContacts(item);
  const hasMessage = Boolean(item.message?.trim());
  const labelClassName = cn(
    "text-xs font-semibold",
    isDimmed ? "text-popup-foreground/45" : "text-text-secondary"
  );

  return (
    <div className="mt-2.5 space-y-3">
      <div className="flex flex-wrap gap-2">
        <span
          className={cn(
            "inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold",
            isDimmed
              ? "bg-white/10 text-popup-foreground/60"
              : "bg-background-secondary text-foreground"
          )}
        >
          {item.offering?.title ?? m.inbox_client_request_general()}
        </span>
      </div>

      {contacts.length > 0 && (
        <div className="space-y-1.5">
          <p className={labelClassName}>{m.inbox_client_request_contacts()}</p>
          <div className="flex flex-wrap gap-1.5">
            {contacts.map((contact) => (
              <span
                key={`${contact.label}:${contact.value}`}
                className={cn(
                  "inline-flex max-w-full items-baseline gap-1 rounded-full px-2 py-1 text-[11px] leading-4",
                  isDimmed
                    ? "bg-white/10 text-popup-foreground/60"
                    : "bg-background-secondary text-foreground"
                )}
              >
                <span className={cn(isDimmed ? "text-popup-foreground/40" : "text-text-secondary")}>
                  {contact.label}:
                </span>
                <span className="min-w-0 break-all">{contact.value}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {hasMessage && (
        <div className="space-y-1.5">
          <p className={labelClassName}>{m.inbox_client_request_message()}</p>
          <p
            className={cn(
              "whitespace-pre-wrap break-words rounded-2xl px-2.5 py-2 text-xs leading-5",
              isDimmed
                ? "bg-white/10 text-popup-foreground/55"
                : "bg-background-secondary text-foreground"
            )}
          >
            {item.message}
          </p>
        </div>
      )}
    </div>
  );
}

function getClientRequestContacts(item: ClientJoinedInboxItemDto): Array<{
  label: string;
  value: string;
}> {
  const contacts = [
    { label: m.common_email(), value: item.contacts.email },
    { label: m.social_telegram(), value: item.contacts.telegram },
    { label: m.social_instagram(), value: item.contacts.instagram },
    { label: m.social_whatsapp(), value: item.contacts.whatsapp }
  ];

  return contacts.flatMap((contact) => {
    if (!contact.value) {
      return [];
    }

    return [{ label: contact.label, value: contact.value }];
  });
}

function getInboxItemTitle(item: InboxItemDto): string {
  if (item.type === NotificationType.PaymentConfirmationRequested) {
    if (item.offering.billingMode === OfferingBillingMode.Subscription) {
      return m.inbox_payment_title_days({
        client: item.client.name,
        count: item.unitsCount
      });
    }

    return m.inbox_payment_title_appointments({
      client: item.client.name,
      count: item.unitsCount
    });
  }

  if (item.type === NotificationType.ClientJoinedFromPublicProfile) {
    return m.inbox_client_request_title({ client: item.client.name });
  }

  if (item.type === NotificationType.AppointmentScheduledByClient) {
    return m.inbox_appointment_scheduled_title({ client: item.client.name });
  }

  if (item.type === NotificationType.AppointmentRescheduledByClient) {
    return m.inbox_appointment_rescheduled_title({ client: item.client.name });
  }

  return m.inbox_appointment_cancelled_title({ client: item.client.name });
}

function getPaymentStatusLabel(item: PaymentInboxItemDto): string | null {
  if (item.status === TransactionStatus.Succeeded) {
    return m.inbox_payment_status_approved();
  }

  if (item.status === TransactionStatus.Failed) {
    return m.inbox_payment_status_declined();
  }

  return null;
}

function requiresConfirmation(item: InboxItemDto): boolean {
  return (
    item.type === NotificationType.PaymentConfirmationRequested &&
    item.status === TransactionStatus.Pending
  );
}

function isInboxItemDimmed(item: InboxItemDto): boolean {
  if (requiresConfirmation(item)) {
    return false;
  }

  return item.isRead;
}

function formatInboxAge(date: Date | string): string {
  const timestamp = date instanceof Date ? date.getTime() : new Date(date).getTime();
  const diffMs = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(diffMs / 60_000);

  if (minutes < 1) {
    return m.inbox_time_now();
  }

  if (minutes < 60) {
    return m.inbox_time_minutes({ count: minutes });
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return m.inbox_time_hours({ count: hours });
  }

  return m.inbox_time_days({ count: Math.floor(hours / 24) });
}
