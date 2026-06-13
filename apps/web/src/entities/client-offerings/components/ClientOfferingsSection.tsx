import { PlusMinus02Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { OfferingBillingMode, type ClientOfferingDetailsDto, type Currency } from "@verseup/core";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ClientAvatar } from "~/entities/client";
import { formatPrice } from "~/entities/offering";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { Icon } from "~/shared/ui/components/icon";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";
import { cn } from "~/shared/lib/utils/cn";
import { ClientOfferingAddAppointmentsDialog } from "./ClientOfferingAddAppointmentsDialog";
import { getClientOfferingIcon } from "../utils/client-offering-icon.utils";

interface ClientOfferingsSectionClient {
  id: number;
  clientOfferings: ClientOfferingDetailsDto[];
}

interface ClientOfferingsSectionGroup {
  id: number;
  title: string;
  offeringId: number | null;
  staff?: {
    id: number;
    name: string;
    avatar: string | null;
  } | null;
  links?: string[];
  members: Array<{ id: number }>;
}

interface ClientOfferingsSectionProps {
  client: ClientOfferingsSectionClient;
  groups?: ClientOfferingsSectionGroup[];
  className?: string;
  emptyMessage?: string;
  renderAction?: (clientOffering: ClientOfferingDetailsDto) => ReactNode;
  renderPrice?: (
    clientOffering: ClientOfferingDetailsDto,
    price: number,
    currency: Currency
  ) => ReactNode;
  renderDetails?: (
    clientOffering: ClientOfferingDetailsDto,
    relatedGroup: ClientOfferingsSectionGroup | null
  ) => ReactNode;
  showMoreAction?: boolean;
  showStaffAssignments?: boolean;
  linkGroups?: boolean;
  priceMultiplier?: number;
  onClientOfferingUpdated?: (clientOffering: ClientOfferingDetailsDto) => void;
}

function getClientGroup(
  clientId: number,
  offeringId: number,
  groups: ClientOfferingsSectionGroup[]
): ClientOfferingsSectionGroup | null {
  return (
    groups.find(
      (group) =>
        group.offeringId === offeringId && group.members.some((member) => member.id === clientId)
    ) ?? null
  );
}

export function ClientOfferingsSection({
  client,
  groups = [],
  className,
  emptyMessage = m.student_client_offerings_empty(),
  renderAction,
  renderPrice,
  renderDetails,
  showMoreAction = true,
  showStaffAssignments = true,
  linkGroups = true,
  priceMultiplier = 1,
  onClientOfferingUpdated
}: ClientOfferingsSectionProps) {
  if (client.clientOfferings.length === 0) {
    return (
      <div className={cn("px-8 pb-8", className)}>
        <p className="text-sm text-text-secondary">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <section className={cn("px-8 pb-8", className)} aria-labelledby="student-offerings-heading">
      <h2 id="student-offerings-heading" className="sr-only">
        {m.student_offerings_label()}
      </h2>

      <div className="space-y-4">
        {client.clientOfferings.map((clientOffering) => {
          const relatedGroup = getClientGroup(client.id, clientOffering.offeringId, groups);
          const isSubscription =
            clientOffering.offering.billingMode === OfferingBillingMode.Subscription;
          const subscriptionPlans =
            clientOffering.customSubscriptionPlans ?? clientOffering.offering.subscriptionPlans;
          const price = isSubscription
            ? Math.min(
                ...subscriptionPlans.map((plan) => plan.price),
                clientOffering.offering.price
              ) * priceMultiplier
            : (clientOffering.customPrice ?? clientOffering.offering.price) * priceMultiplier;
          const currency = clientOffering.customCurrency ?? clientOffering.offering.currency;
          const hasBalance = clientOffering.balance > 0;
          const action = renderAction?.(clientOffering);
          const details = renderDetails?.(clientOffering, relatedGroup);
          const OfferingIcon = getClientOfferingIcon(clientOffering.offering);
          const assignedStaff = showStaffAssignments
            ? (clientOffering.staff ?? relatedGroup?.staff ?? null)
            : null;
          const balanceLabel = isSubscription
            ? m.student_client_offering_days_left({
                count: clientOffering.balance
              })
            : m.student_client_offering_balance_left({
                count: clientOffering.balance
              });
          const adjustActionLabel = isSubscription
            ? m.student_client_offering_add_days_title()
            : m.student_client_offering_add_appointments_title();

          return (
            <div key={clientOffering.id} className="w-full sm:w-fit">
              <TooltipProvider>
                <div className="group flex w-full flex-wrap items-center justify-end gap-1 sm:w-fit sm:justify-start">
                  <div className="flex w-full flex-col gap-3 rounded-[28px] bg-background-secondary px-3 py-3 corner-superellipse/1.25 sm:w-fit sm:flex-row sm:items-center sm:gap-6">
                    <div className="flex min-w-0 flex-1 items-center gap-4 pl-1 pr-1 sm:gap-5 sm:pl-3 sm:pr-0">
                      <Icon
                        icon={OfferingIcon}
                        className="mt-0.5 shrink-0 text-primary sm:mt-0"
                        size={22}
                      />
                      <div className="flex min-w-0 flex-col gap-1">
                        <p className="truncate font-medium text-primary">
                          {clientOffering.offering.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-sm font-medium text-text-secondary">
                            {renderPrice
                              ? renderPrice(clientOffering, price, currency)
                              : formatPrice(price, currency)}
                          </span>
                          {assignedStaff ? (
                            <span className="inline-flex min-w-0 items-center gap-1 rounded-full border border-input px-2 py-1 text-sm font-medium text-primary corner-superellipse/1.25">
                              <ClientAvatar
                                avatar={assignedStaff.avatar}
                                name={assignedStaff.name}
                                seed={assignedStaff.id}
                                className="size-4 bg-background"
                              />
                              <span className="max-w-[9rem] truncate">{assignedStaff.name}</span>
                            </span>
                          ) : null}
                          {relatedGroup && linkGroups ? (
                            <Link
                              to={ROUTES.groups}
                              params={{ id: String(relatedGroup.id) }}
                              className="inline-flex items-center gap-1 rounded-full border border-input px-2 py-1 text-sm font-medium text-primary transition-all corner-superellipse/1.25 hover:text-primary/70"
                            >
                              <Icon icon={UserGroupIcon} size={16} />
                              {relatedGroup.title}
                            </Link>
                          ) : null}
                          {relatedGroup && !linkGroups ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-input px-2 py-1 text-sm font-medium text-primary corner-superellipse/1.25">
                              <Icon icon={UserGroupIcon} size={16} />
                              {relatedGroup.title}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex w-full shrink-0 items-center justify-end gap-2 pl-10 sm:w-auto sm:pl-0">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span
                            tabIndex={0}
                            aria-label={balanceLabel}
                            className={cn(
                              "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full px-3 text-lg font-semibold tabular-nums corner-superellipse/1.25",
                              hasBalance
                                ? "bg-accent-secondary-color/12 text-accent-secondary-color"
                                : "bg-destructive/12 text-destructive"
                            )}
                          >
                            {clientOffering.balance}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="top">{balanceLabel}</TooltipContent>
                      </Tooltip>

                      {action && (
                        <div className="min-w-0 flex-1 sm:flex-none *:w-full sm:*:w-auto">
                          {action}
                        </div>
                      )}

                      {showMoreAction && (
                        <ClientOfferingAddAppointmentsDialog
                          clientOffering={clientOffering}
                          onSaved={(updatedClientOffering) => {
                            onClientOfferingUpdated?.(updatedClientOffering);
                          }}
                          triggerTooltip={adjustActionLabel}
                          trigger={
                            <button
                              type="button"
                              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full transition-colors corner-superellipse/1.25 hover:bg-background-secondary-hover hover:text-primary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={adjustActionLabel}
                            >
                              <Icon icon={PlusMinus02Icon} size={18} />
                            </button>
                          }
                        />
                      )}
                    </div>
                  </div>
                </div>
              </TooltipProvider>
              {details && <div className="mt-2">{details}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
