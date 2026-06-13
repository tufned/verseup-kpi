import { useEffect, useMemo, useState } from "react";
import { useWatch, type Control, type UseFormSetValue } from "react-hook-form";
import { Delete02Icon, PencilEdit02Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import {
  OfferingBillingMode,
  OfferingType,
  type ClientDetailDto,
  type ClientOfferingDetailsDto,
  type OfferingDto
} from "@verseup/core";
import { ClientOfferingDialog, getClientOfferingIcon } from "~/entities/client-offerings";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { Icon } from "~/shared/ui/components/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import type { ClientFormValues } from "../../types/client.types";
import type { ClientDialogGroupOption } from "./use-client-group-selections";

type OfferingSummary = Pick<OfferingDto, "id" | "title" | "type" | "billingMode" | "duration">;

interface ClientOfferingsFieldProps {
  control: Control<ClientFormValues>;
  setValue: UseFormSetValue<ClientFormValues>;
  availableOfferings: OfferingSummary[];
  clientDetail: ClientDetailDto | null;
  existingOfferingIds: number[];
  groupsByOfferingId: Map<number, ClientDialogGroupOption[]>;
  resolvedGroupIdByOfferingId: Record<number, number | null>;
  onGroupSelectionChange: (offeringId: number, groupId: number | null) => void;
  onClientOfferingUpdated?: (clientOffering: ClientOfferingDetailsDto) => void;
  maxOfferings?: number;
  requireGroupSelectionForGroupOfferings?: boolean;
  disabled?: boolean;
  disableCustomization?: boolean;
}

interface PendingRemoval {
  offeringId: number;
  title: string;
  hasNonZeroBalance: boolean;
  balanceLabel: string;
}

interface RemovedNonZeroOffering {
  offeringId: number;
  title: string;
  balanceLabel: string;
}

interface SelectedOfferingBlock {
  offering: OfferingSummary;
  existingClientOffering: ClientOfferingDetailsDto | null;
}

export function ClientOfferingsField({
  control,
  setValue,
  availableOfferings,
  clientDetail,
  existingOfferingIds,
  groupsByOfferingId,
  resolvedGroupIdByOfferingId,
  onGroupSelectionChange,
  onClientOfferingUpdated,
  maxOfferings,
  requireGroupSelectionForGroupOfferings = false,
  disabled = false,
  disableCustomization = false
}: ClientOfferingsFieldProps) {
  const [selectedOfferingToAdd, setSelectedOfferingToAdd] = useState("");
  const [customizingClientOffering, setCustomizingClientOffering] =
    useState<ClientOfferingDetailsDto | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval | null>(null);
  const [removedNonZeroOfferings, setRemovedNonZeroOfferings] = useState<RemovedNonZeroOffering[]>(
    []
  );
  const rawWatchedOfferingIds = useWatch({ control, name: "offerings" });
  const watchedOfferingIds = useMemo(() => rawWatchedOfferingIds ?? [], [rawWatchedOfferingIds]);
  const hasOfferings = availableOfferings.length > 0;
  const existingOfferingIdSet = useMemo(() => new Set(existingOfferingIds), [existingOfferingIds]);
  const offeringById = useMemo(
    () => new Map(availableOfferings.map((offering) => [offering.id, offering])),
    [availableOfferings]
  );
  const existingClientOfferingByOfferingId = useMemo(
    () =>
      new Map(
        (clientDetail?.clientOfferings ?? []).map((clientOffering) => [
          clientOffering.offeringId,
          clientOffering
        ])
      ),
    [clientDetail]
  );
  const selectedOfferings = useMemo(
    () =>
      watchedOfferingIds.reduce<SelectedOfferingBlock[]>((accumulator, offeringId) => {
        const existingClientOffering = existingClientOfferingByOfferingId.get(offeringId) ?? null;
        const offering = offeringById.get(offeringId) ?? existingClientOffering?.offering ?? null;

        if (offering === null) {
          return accumulator;
        }

        accumulator.push({ offering, existingClientOffering });
        return accumulator;
      }, []),
    [existingClientOfferingByOfferingId, offeringById, watchedOfferingIds]
  );
  const addableOfferings = useMemo(
    () => availableOfferings.filter((offering) => !watchedOfferingIds.includes(offering.id)),
    [availableOfferings, watchedOfferingIds]
  );
  const hasReachedOfferingLimit =
    typeof maxOfferings === "number" && watchedOfferingIds.length >= maxOfferings;
  const existingOfferingIdsKey = useMemo(
    () => existingOfferingIds.join(","),
    [existingOfferingIds]
  );

  useEffect(() => {
    setSelectedOfferingToAdd("");
    setPendingRemoval(null);
    setRemovedNonZeroOfferings([]);
  }, [clientDetail?.id, existingOfferingIdsKey]);

  function updateOfferingIds(nextOfferingIds: number[]) {
    if (disabled) {
      return;
    }

    setValue("offerings", nextOfferingIds, {
      shouldDirty: true,
      shouldValidate: true
    });
  }

  function handleAddOffering(value: string) {
    if (disabled) {
      return;
    }

    const offeringId = Number(value);

    if (!Number.isInteger(offeringId) || offeringId <= 0) {
      return;
    }

    updateOfferingIds([...watchedOfferingIds, offeringId]);
    setRemovedNonZeroOfferings((current) =>
      current.filter((offering) => offering.offeringId !== offeringId)
    );
    setSelectedOfferingToAdd("");
  }

  function handleConfirmRemoveOffering() {
    if (disabled) {
      setPendingRemoval(null);
      return;
    }

    if (pendingRemoval === null) {
      return;
    }

    removeOffering(pendingRemoval);
    setPendingRemoval(null);
  }

  function removeOffering(offeringToRemove: PendingRemoval) {
    updateOfferingIds(
      watchedOfferingIds.filter((offeringId) => offeringId !== offeringToRemove.offeringId)
    );
    onGroupSelectionChange(offeringToRemove.offeringId, null);

    if (offeringToRemove.hasNonZeroBalance) {
      setRemovedNonZeroOfferings((current) => [
        ...current.filter((offering) => offering.offeringId !== offeringToRemove.offeringId),
        {
          offeringId: offeringToRemove.offeringId,
          title: offeringToRemove.title,
          balanceLabel: offeringToRemove.balanceLabel
        }
      ]);
    }
  }

  function getBalanceLabel(clientOffering: ClientOfferingDetailsDto | null): string {
    if (clientOffering === null) {
      return m.student_client_offering_new_balance();
    }

    if (clientOffering.offering.billingMode === OfferingBillingMode.Subscription) {
      return m.student_client_offering_days_left({ count: clientOffering.balance });
    }

    return m.student_client_offering_balance_left({ count: clientOffering.balance });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-popup-foreground">{m.student_offerings_label()}</p>
      </div>

      {!hasOfferings ? (
        <div className="rounded-2xl bg-popup-muted/70 p-4">
          <p className="text-base font-medium text-popup-foreground">
            {m.student_offerings_empty_title()}
          </p>
          <p className="mt-1 text-sm text-popup-text-muted">
            {m.student_offerings_empty_description()}
          </p>
        </div>
      ) : null}

      <div className="space-y-3">
        {selectedOfferings.map(({ offering, existingClientOffering }) => {
          const isExisting = existingOfferingIdSet.has(offering.id);
          const isExistingBalanceLoading = isExisting && existingClientOffering === null;
          const balanceLabel = isExistingBalanceLoading
            ? m.student_client_offering_balance_loading()
            : getBalanceLabel(existingClientOffering);
          const hasNonZeroBalance =
            existingClientOffering !== null && existingClientOffering.balance !== 0;
          const isGroupPackage =
            offering.type === OfferingType.Group &&
            offering.billingMode === OfferingBillingMode.Package;
          const offeringGroups = groupsByOfferingId.get(offering.id) ?? [];
          const selectedGroupId = resolvedGroupIdByOfferingId[offering.id] ?? null;
          const OfferingIcon = getClientOfferingIcon(offering);

          return (
            <div key={offering.id} className="space-y-4 rounded-2xl bg-popup-muted/60 p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-popup-muted text-popup-foreground">
                  <Icon icon={OfferingIcon} size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-popup-foreground">
                    {offering.title}
                  </p>
                  <p className="mt-1 text-xs font-medium text-popup-text-muted">{balanceLabel}</p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {existingClientOffering && !disableCustomization ? (
                    <Button
                      type="button"
                      variant="ghost-dark"
                      size="icon-sm"
                      aria-label={m.student_client_offering_action_customize()}
                      disabled={disabled}
                      onClick={() => setCustomizingClientOffering(existingClientOffering)}
                    >
                      <Icon icon={PencilEdit02Icon} size={16} />
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    variant="ghost-dark"
                    size="icon-sm"
                    aria-label={m.common_remove()}
                    disabled={disabled || isExistingBalanceLoading}
                    onClick={() => {
                      setPendingRemoval({
                        offeringId: offering.id,
                        title: offering.title,
                        hasNonZeroBalance,
                        balanceLabel
                      });
                    }}
                  >
                    <Icon icon={Delete02Icon} size={16} />
                  </Button>
                </div>
              </div>

              {isGroupPackage ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase text-popup-text-muted">
                    <Icon icon={UserGroupIcon} size={14} />
                    {m.student_group_label()}
                  </div>

                  {offeringGroups.length > 0 ? (
                    <Select
                      value={
                        selectedGroupId === null && requireGroupSelectionForGroupOfferings
                          ? undefined
                          : selectedGroupId === null
                            ? "none"
                            : String(selectedGroupId)
                      }
                      disabled={disabled}
                      onValueChange={(value) =>
                        onGroupSelectionChange(offering.id, value === "none" ? null : Number(value))
                      }
                    >
                      <SelectTrigger variant="dark">
                        <SelectValue placeholder={m.student_group_placeholder()} />
                      </SelectTrigger>
                      <SelectContent>
                        {!requireGroupSelectionForGroupOfferings ? (
                          <SelectItem value="none">{m.student_group_none()}</SelectItem>
                        ) : null}
                        {offeringGroups.map((group) => (
                          <SelectItem key={group.id} value={String(group.id)}>
                            {group.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm text-popup-text-muted">{m.student_groups_empty()}</p>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {removedNonZeroOfferings.length > 0 ? (
        <div className="rounded-2xl border border-destructive/25 bg-destructive/10 p-3">
          <p className="text-xs leading-5 text-destructive">
            {m.student_client_offering_removed_non_zero_warning()}
          </p>
          <div className="mt-2 space-y-1">
            {removedNonZeroOfferings.map((offering) => (
              <p key={offering.offeringId} className="text-xs font-medium text-destructive">
                {offering.title} · {offering.balanceLabel}
              </p>
            ))}
          </div>
        </div>
      ) : null}

      {hasOfferings ? (
        <Select
          value={selectedOfferingToAdd}
          onValueChange={handleAddOffering}
          disabled={disabled || addableOfferings.length === 0 || hasReachedOfferingLimit}
        >
          <SelectTrigger variant="dark">
            <SelectValue placeholder={m.student_offering_placeholder()} />
          </SelectTrigger>
          <SelectContent>
            {addableOfferings.map((offering) => (
              <SelectItem key={offering.id} value={String(offering.id)}>
                {offering.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}

      <ConfirmDialog
        open={pendingRemoval !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setPendingRemoval(null);
          }
        }}
        title={m.student_client_offering_remove_block_confirm_title()}
        description={
          pendingRemoval?.hasNonZeroBalance
            ? m.student_client_offering_remove_block_non_zero_confirm_description({
                title: pendingRemoval.title
              })
            : m.student_client_offering_remove_block_confirm_description({
                title: pendingRemoval?.title ?? ""
              })
        }
        confirmLabel={m.common_remove()}
        variant="destructive"
        onConfirm={handleConfirmRemoveOffering}
      />

      {!disableCustomization ? (
        <ClientOfferingDialog
          isOpen={customizingClientOffering !== null}
          clientOffering={customizingClientOffering}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              setCustomizingClientOffering(null);
            }
          }}
          onSaved={(updatedClientOffering) => {
            onClientOfferingUpdated?.(updatedClientOffering);
            setCustomizingClientOffering(null);
          }}
        />
      ) : null}
    </div>
  );
}
