import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Archive02Icon, Delete02Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import {
  type ClientDetailDto,
  type ClientDto,
  type ClientOfferingDetailsDto,
  type OfferingDto
} from "@verseup/core";
import { useClientsStore } from "~/entities/client/model/clients.store";
import { useMyOfferings } from "~/entities/offering/lib/use-my-offerings";
import { useTutorTimeZone } from "~/features/session";
import { Button } from "~/shared/ui/components/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/shared/ui/components/dialog";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { requestSetupChecklistRefresh } from "~/shared/lib/setup-checklist-events";
import { m } from "~/paraglide/messages";
import { ClientAvatar } from "../ClientAvatar";
import { generateRandomClientAvatar } from "../../lib/client-avatar";
import clientFormMapper from "../../mappers/client-form.mapper";
import {
  fetchClientById,
  saveClientFromForm,
  type SavedClientResult
} from "../../service/client.service";
import type { ClientFormValues } from "../../types/client.types";
import { clientFormSchema } from "../../validations/client-form.schema";
import { ClientContactFields } from "./ClientContactFields";
import { ClientOfferingsField } from "./ClientOfferingsField";
import {
  useClientGroupSelections,
  type ClientDialogGroupOption
} from "./use-client-group-selections";

type ClientDialogOfferingOption = Pick<
  OfferingDto,
  "id" | "title" | "type" | "billingMode" | "duration"
>;

export interface ClientDialogSaveContext {
  groupSelections: ReturnType<typeof useClientGroupSelections>["groupSelections"];
  groups: ClientDialogGroupOption[];
}

interface ClientDialogProps {
  isOpen: boolean;
  client: ClientDto | null;
  initialOfferingId?: number | null;
  initialGroupId?: number | null;
  availableOfferings?: ClientDialogOfferingOption[];
  groups?: ClientDialogGroupOption[];
  disableIdentityFields?: boolean;
  disableOfferings?: boolean;
  disableOfferingCustomization?: boolean;
  requireGroupSelectionForGroupOfferings?: boolean;
  maxOfferings?: number;
  loadClientDetail?: (clientId: number) => Promise<ClientDetailDto>;
  saveClient?: (
    values: ClientFormValues,
    client: ClientDto | null,
    context: ClientDialogSaveContext
  ) => Promise<SavedClientResult>;
  onOpenChange: (isOpen: boolean) => void;
  onSaved: (client: ClientDto, action: "created" | "updated") => void;
  onClientOfferingUpdated?: (clientOffering: ClientOfferingDetailsDto) => void;
  onArchive?: () => void;
  onDelete?: () => void;
}

export function ClientDialog({
  isOpen,
  client,
  initialOfferingId,
  initialGroupId,
  availableOfferings: availableOfferingsOverride,
  groups: groupsOverride,
  disableIdentityFields = false,
  disableOfferings = false,
  disableOfferingCustomization = false,
  requireGroupSelectionForGroupOfferings = false,
  maxOfferings,
  loadClientDetail = fetchClientById,
  saveClient,
  onOpenChange,
  onSaved,
  onClientOfferingUpdated,
  onArchive,
  onDelete
}: ClientDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasRequestedGroupsRef = useRef(false);
  const [groupSelectionOverrides, setGroupSelectionOverrides] = useState<
    Record<number, number | null>
  >({});
  const [clientDetail, setClientDetail] = useState<ClientDetailDto | null>(null);
  const tutorTimeZone = useTutorTimeZone();

  const { offerings: tutorOfferings, isLoading: isLoadingTutorOfferings } = useMyOfferings(
    isOpen && availableOfferingsOverride === undefined
  );
  const storeGroups = useClientsStore((state) => state.groups);
  const loadGroups = useClientsStore((state) => state.loadGroups);
  const isLoadingGroups = useClientsStore((state) => state.isLoadingGroups);
  const availableOfferings = availableOfferingsOverride ?? tutorOfferings;
  const groups = groupsOverride ?? storeGroups;
  const isLoadingOfferings =
    availableOfferingsOverride === undefined ? isLoadingTutorOfferings : false;
  const shouldLoadGroups = groupsOverride === undefined;
  const isLoadingDialogGroups = shouldLoadGroups ? isLoadingGroups : false;

  const isEditing = client !== null;

  const {
    control,
    formState: { errors, isValid },
    handleSubmit,
    register,
    reset,
    setValue
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    mode: "onChange",
    defaultValues: clientFormMapper.toFormValues(client, clientDetail)
  });

  const rawWatchedOfferings = useWatch({ control, name: "offerings" });
  const watchedAvatar = useWatch({ control, name: "avatar" });
  const watchedOfferingIds = useMemo(() => rawWatchedOfferings ?? [], [rawWatchedOfferings]);
  const { groupsByOfferingId, resolvedGroupIdByOfferingId, groupSelections } =
    useClientGroupSelections({
      clientId: client?.id ?? null,
      groups,
      availableOfferings,
      watchedOfferingIds,
      overrides: groupSelectionOverrides
    });
  useEffect(() => {
    if (!isOpen) return;

    const defaults = clientFormMapper.toFormValues(client);

    if (!client && typeof initialOfferingId === "number") {
      defaults.offerings = [initialOfferingId];
    }

    if (!client) {
      defaults.avatar = generateRandomClientAvatar();
      defaults.timeZone = tutorTimeZone;
    }

    reset(defaults);

    if (!client && typeof initialOfferingId === "number" && typeof initialGroupId === "number") {
      setGroupSelectionOverrides({ [initialOfferingId]: initialGroupId });
    } else {
      setGroupSelectionOverrides({});
    }
  }, [client, initialOfferingId, initialGroupId, isOpen, reset, tutorTimeZone]);

  useEffect(() => {
    if (!isOpen || !client) {
      setClientDetail(null);
      return;
    }

    let cancelled = false;
    loadClientDetail(client.id)
      .then((detail) => {
        if (!cancelled) setClientDetail(detail);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [client, isOpen, loadClientDetail]);

  useEffect(() => {
    if (!isOpen) {
      hasRequestedGroupsRef.current = false;
      return;
    }

    if (
      !shouldLoadGroups ||
      hasRequestedGroupsRef.current ||
      groups.length > 0 ||
      isLoadingDialogGroups
    ) {
      return;
    }

    hasRequestedGroupsRef.current = true;
    void loadGroups();
  }, [groups.length, isLoadingDialogGroups, isOpen, loadGroups, shouldLoadGroups]);

  async function handleFormSubmit(values: ClientFormValues): Promise<void> {
    setIsSubmitting(true);
    try {
      const { client: saved, action } = saveClient
        ? await saveClient(values, client, {
            groupSelections,
            groups
          })
        : await saveClientFromForm(values, client, {
            groupSelections,
            groups: storeGroups
          });
      onSaved(saved, action);
      if (action === "created") {
        requestSetupChecklistRefresh();
      }
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save client", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleGroupSelectionChange(offeringId: number, groupId: number | null): void {
    setGroupSelectionOverrides((current) => ({ ...current, [offeringId]: groupId }));
  }

  function handleGenerateAvatar(): void {
    setValue("avatar", generateRandomClientAvatar(), {
      shouldDirty: true,
      shouldValidate: true
    });
  }

  function handleClientOfferingUpdated(updatedClientOffering: ClientOfferingDetailsDto): void {
    setClientDetail((currentDetail) =>
      currentDetail
        ? {
            ...currentDetail,
            clientOfferings: currentDetail.clientOfferings.map((clientOffering) =>
              clientOffering.id === updatedClientOffering.id
                ? updatedClientOffering
                : clientOffering
            )
          }
        : currentDetail
    );
    onClientOfferingUpdated?.(updatedClientOffering);
  }

  const hasOfferings = availableOfferings.length > 0;
  const hasMissingRequiredGroupSelection =
    requireGroupSelectionForGroupOfferings &&
    groupSelections.some((selection) => selection.groupId === null);
  const isSubmitDisabled =
    isSubmitting ||
    !isValid ||
    isLoadingOfferings ||
    isLoadingDialogGroups ||
    !hasOfferings ||
    watchedOfferingIds.length === 0 ||
    hasMissingRequiredGroupSelection;

  function getSubmitLabel(): string {
    if (isSubmitting) return m.common_saving();
    if (isEditing) return m.common_save();
    return m.common_create();
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-6 p-8 sm:max-w-lg"
        onOpenAutoFocus={isEditing ? (event) => event.preventDefault() : undefined}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {isEditing ? m.student_edit_title({ name: client.name }) : m.student_new()}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
          <div className="flex items-center gap-4">
            <ClientAvatar
              avatar={watchedAvatar}
              name={client?.name ?? m.student_new()}
              seed={client?.id ?? "new-client"}
              className="size-16 bg-popup-muted"
            />
            <Button
              type="button"
              variant="outline-dark"
              size="sm"
              onClick={handleGenerateAvatar}
              disabled={disableIdentityFields}
              className="h-8"
            >
              <Icon icon={RefreshIcon} size={14} />
              {m.student_avatar_generate()}
            </Button>
          </div>

          <Input
            {...register("name")}
            label={m.common_name()}
            labelClassName="text-popup-foreground"
            aria-invalid={Boolean(errors.name)}
            placeholder={m.common_name_placeholder()}
            variant="dark"
            disabled={disableIdentityFields}
          />

          <ClientOfferingsField
            control={control}
            setValue={setValue}
            availableOfferings={availableOfferings}
            clientDetail={clientDetail}
            existingOfferingIds={client?.offerings ?? []}
            groupsByOfferingId={groupsByOfferingId}
            resolvedGroupIdByOfferingId={resolvedGroupIdByOfferingId}
            onGroupSelectionChange={handleGroupSelectionChange}
            onClientOfferingUpdated={handleClientOfferingUpdated}
            maxOfferings={maxOfferings}
            requireGroupSelectionForGroupOfferings={requireGroupSelectionForGroupOfferings}
            disabled={disableOfferings}
            disableCustomization={disableOfferingCustomization}
          />

          <ClientContactFields register={register} />

          <div className="flex justify-end pt-2 gap-2">
            <Button type="button" variant="ghost-dark" onClick={() => onOpenChange(false)}>
              {m.common_cancel()}
            </Button>
            <Button type="submit" variant="light" disabled={isSubmitDisabled}>
              {getSubmitLabel()}
            </Button>
          </div>

          {isEditing && (onArchive || onDelete) ? (
            <div className="space-y-3 border-t border-popup-muted pt-5">
              {onArchive ? (
                <div className="rounded-2xl border border-popup-muted bg-popup-muted/40 p-4 corner-superellipse/1.25">
                  <p className="text-sm font-semibold text-popup-foreground">
                    {m.student_archive_zone_title()}
                  </p>
                  <p className="mt-1 text-sm text-popup-text-muted">
                    {m.student_archive_zone_description()}
                  </p>
                  <Button
                    type="button"
                    variant="outline-dark"
                    size="sm"
                    className="mt-4"
                    onClick={onArchive}
                  >
                    <Icon icon={Archive02Icon} size={16} />
                    {m.common_archive()}
                  </Button>
                </div>
              ) : null}

              {onDelete ? (
                <div className="rounded-2xl border border-destructive/25 bg-destructive/8 p-4 corner-superellipse/1.25">
                  <p className="text-sm font-semibold text-destructive">
                    {m.student_danger_zone_title()}
                  </p>
                  <p className="mt-1 text-sm text-popup-text-muted">
                    {m.student_danger_zone_description()}
                  </p>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="mt-4"
                    onClick={onDelete}
                  >
                    <Icon icon={Delete02Icon} size={16} />
                    {m.common_delete()}
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}
