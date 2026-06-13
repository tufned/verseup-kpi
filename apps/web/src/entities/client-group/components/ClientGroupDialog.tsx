import {
  OfferingBillingMode,
  OfferingType,
  type ClientDto,
  type ClientGroupWithMembersDto,
  type OfferingDto
} from "@verseup/core";
import { useEffect, useMemo, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Add01Icon, Delete02Icon, Link04Icon } from "@hugeicons/core-free-icons";
import { ClientAvatar } from "~/entities/client/components/ClientAvatar";
import { useMyOfferings } from "~/entities/offering/lib/use-my-offerings";
import { cn } from "~/shared/lib/utils/cn";
import { requestSetupChecklistRefresh } from "~/shared/lib/setup-checklist-events";
import { Button } from "~/shared/ui/components/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/shared/ui/components/dialog";
import { Input } from "~/shared/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { Icon } from "~/shared/ui/components/icon";
import { saveClientGroupFromForm } from "../service/client-group.service";
import type { SavedClientGroupResult } from "../service/client-group.service";
import { clientGroupFormSchema } from "../validations/client-group-form.schema";
import clientGroupFormMapper from "../mappers/client-group-form.mapper";
import type { ClientGroupFormValues } from "../types/client-group.types";
import { m } from "~/paraglide/messages";

type ClientGroupDialogClientOption = Pick<ClientDto, "id" | "name" | "avatar">;

interface ClientGroupDialogGroupOption {
  id: number;
  offeringId: number | null;
  members: Array<{ id: number }>;
}

type ClientGroupDialogOfferingOption = Pick<OfferingDto, "id" | "title" | "type" | "billingMode">;

interface ClientGroupDialogProps {
  isOpen: boolean;
  group: ClientGroupWithMembersDto | null;
  allClients: ClientGroupDialogClientOption[];
  allGroups: ClientGroupDialogGroupOption[];
  initialOfferingId?: number | null;
  availableOfferings?: ClientGroupDialogOfferingOption[];
  disableOfferingChange?: boolean;
  saveGroup?: (
    values: ClientGroupFormValues,
    group: ClientGroupWithMembersDto | null,
    selectedClientIds: ReadonlySet<number>
  ) => Promise<SavedClientGroupResult>;
  onOpenChange: (isOpen: boolean) => void;
  onSaved: (group: ClientGroupWithMembersDto, action: "created" | "updated") => void;
  onDelete?: () => void;
}

function buildClientsBlockedByOtherGroup(
  allGroups: ClientGroupDialogGroupOption[],
  currentGroup: ClientGroupWithMembersDto | null,
  offeringId: number | null
): Set<number> {
  if (offeringId === null) {
    return new Set<number>();
  }

  const blocked = new Set<number>();

  for (const otherGroup of allGroups) {
    if (otherGroup.offeringId !== offeringId) continue;
    if (currentGroup && otherGroup.id === currentGroup.id) continue;
    for (const member of otherGroup.members) {
      blocked.add(member.id);
    }
  }

  return blocked;
}

export function ClientGroupDialog({
  isOpen,
  group,
  allClients,
  allGroups,
  initialOfferingId,
  availableOfferings: availableOfferingsOverride,
  disableOfferingChange,
  saveGroup = saveClientGroupFromForm,
  onOpenChange,
  onSaved,
  onDelete
}: ClientGroupDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { offerings: tutorOfferings, isLoading: isLoadingTutorOfferings } = useMyOfferings(
    isOpen && availableOfferingsOverride === undefined
  );
  const availableOfferings = availableOfferingsOverride ?? tutorOfferings;
  const isLoadingOfferings =
    availableOfferingsOverride === undefined ? isLoadingTutorOfferings : false;
  const [selectedClientIds, setSelectedClientIds] = useState<Set<number>>(new Set());
  const isEditing = group !== null;
  const isOfferingSelectDisabled = disableOfferingChange ?? group !== null;

  const {
    control,
    formState: { errors, isValid },
    handleSubmit,
    register,
    reset
  } = useForm<ClientGroupFormValues>({
    resolver: zodResolver(clientGroupFormSchema),
    mode: "onChange",
    defaultValues: clientGroupFormMapper.toFormValues(group)
  });
  const {
    append: appendLink,
    fields: linkFields,
    remove: removeLink
  } = useFieldArray({
    control,
    name: "links"
  });

  const selectedOfferingId =
    useWatch({
      control,
      name: "offeringId"
    }) ?? null;

  const groupOfferings = useMemo(
    () =>
      availableOfferings.filter(
        (offering) =>
          offering.type === OfferingType.Group &&
          offering.billingMode === OfferingBillingMode.Package
      ),
    [availableOfferings]
  );

  const clientsInOtherGroupForOffering = useMemo(
    () => buildClientsBlockedByOtherGroup(allGroups, group, selectedOfferingId),
    [allGroups, group, selectedOfferingId]
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const defaults = clientGroupFormMapper.toFormValues(group);

    if (!group && typeof initialOfferingId === "number") {
      defaults.offeringId = initialOfferingId;
    }

    reset(defaults);
    setSelectedClientIds(new Set(group?.members.map((member) => member.id) ?? []));
  }, [group, initialOfferingId, isOpen, reset]);

  useEffect(() => {
    if (!isOpen) return;

    setSelectedClientIds((previous) => {
      let changed = false;
      const next = new Set<number>();

      previous.forEach((clientId) => {
        if (clientsInOtherGroupForOffering.has(clientId)) {
          changed = true;
          return;
        }
        next.add(clientId);
      });

      return changed ? next : previous;
    });
  }, [clientsInOtherGroupForOffering, isOpen]);

  function toggleClient(clientId: number) {
    setSelectedClientIds((prev) => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  }

  async function handleFormSubmit(values: ClientGroupFormValues) {
    if (values.offeringId === null) {
      return;
    }

    setIsSubmitting(true);
    try {
      const { group: saved, action } = await saveGroup(values, group, selectedClientIds);
      onSaved(saved, action);
      if (action === "created") {
        requestSetupChecklistRefresh();
      }
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save group", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  const selectableClients = useMemo(
    () => allClients.filter((client) => !clientsInOtherGroupForOffering.has(client.id)),
    [allClients, clientsInOtherGroupForOffering]
  );

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-6 p-8 sm:max-w-sm"
        onOpenAutoFocus={isEditing ? (event) => event.preventDefault() : undefined}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {isEditing ? m.group_edit() : m.group_new()}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
          <Input
            {...register("title")}
            label={m.group_name_label()}
            labelClassName="text-popup-foreground"
            aria-invalid={Boolean(errors.title)}
            placeholder={m.group_name_placeholder()}
            variant="dark"
          />

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-popup-foreground">
              {m.group_offering_label()}
            </span>
            <Controller
              name="offeringId"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value === null ? undefined : String(field.value)}
                  onValueChange={(value) => field.onChange(Number(value))}
                  disabled={isOfferingSelectDisabled}
                >
                  <SelectTrigger variant="dark">
                    <SelectValue placeholder={m.group_offering_placeholder()} />
                  </SelectTrigger>
                  <SelectContent>
                    {groupOfferings.map((offering) => (
                      <SelectItem key={offering.id} value={String(offering.id)}>
                        {offering.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </label>

          <div className="space-y-2">
            <div className="space-y-2">
              <p className="text-sm font-medium text-popup-text-muted">
                {m.student_links_optional()}
              </p>
              <Button
                type="button"
                variant="outline-dark"
                size="sm"
                onClick={() => appendLink({ url: "" })}
              >
                <Icon icon={Add01Icon} size={16} />
                {m.student_links_add()}
              </Button>
            </div>

            {linkFields.map((field, index) => {
              const linkRegister = register(`links.${index}.url`);

              return (
                <div key={field.id} className="flex items-center gap-2">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-popup-muted text-popup-foreground">
                    <Icon icon={Link04Icon} size={18} />
                  </div>
                  <Input
                    {...linkRegister}
                    onBlur={(event) => {
                      void linkRegister.onBlur(event);
                      if (event.currentTarget.value.trim() === "") {
                        removeLink(index);
                      }
                    }}
                    placeholder={m.student_links_placeholder()}
                    variant="dark"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost-dark"
                    size="icon-sm"
                    aria-label={m.common_remove()}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => removeLink(index)}
                  >
                    <Icon icon={Delete02Icon} size={16} />
                  </Button>
                </div>
              );
            })}
          </div>

          {groupOfferings.length === 0 ? (
            <div className="rounded-2xl bg-popup-muted/70 p-4">
              <p className="text-base font-medium text-popup-foreground">
                {m.group_no_group_offerings_title()}
              </p>
              <p className="mt-1 text-sm text-popup-text-muted">
                {m.group_no_group_offerings_description()}
              </p>
            </div>
          ) : (
            <div>
              <p className="mb-3 text-sm font-medium text-popup-foreground">
                {m.group_members_label()}
              </p>
              {selectableClients.length === 0 ? (
                <div className="rounded-2xl bg-popup-muted/70 p-4 text-sm text-popup-text-muted">
                  {m.group_members_empty()}
                </div>
              ) : (
                <div className="max-h-52 space-y-1 overflow-y-auto">
                  {selectableClients.map((clientItem) => {
                    const isSelected = selectedClientIds.has(clientItem.id);

                    return (
                      <button
                        key={clientItem.id}
                        type="button"
                        onClick={() => toggleClient(clientItem.id)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors",
                          isSelected
                            ? "bg-popup-accent text-foreground"
                            : "bg-popup-muted text-popup-foreground hover:bg-popup-muted/80"
                        )}
                      >
                        <ClientAvatar
                          avatar={clientItem.avatar}
                          name={clientItem.name}
                          seed={clientItem.id}
                          className="size-7 bg-popup-muted"
                        />
                        <span className="flex-1">{clientItem.name}</span>
                        <div
                          className={cn(
                            "size-4 shrink-0 rounded-full border-2 transition-colors",
                            isSelected
                              ? "border-foreground bg-foreground"
                              : "border-popup-text-muted"
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="button" variant="ghost-dark" onClick={() => onOpenChange(false)}>
              {m.common_cancel()}
            </Button>
            <Button
              type="submit"
              variant="light"
              disabled={
                isSubmitting || !isValid || isLoadingOfferings || groupOfferings.length === 0
              }
            >
              {isSubmitting ? m.common_saving() : isEditing ? m.common_save() : m.common_create()}
            </Button>
          </div>

          {isEditing && onDelete ? (
            <div className="border-t border-destructive/20 pt-5">
              <div className="rounded-2xl border border-destructive/25 bg-destructive/8 p-4 corner-superellipse/1.25">
                <p className="text-sm font-semibold text-destructive">
                  {m.group_danger_zone_title()}
                </p>
                <p className="mt-1 text-sm text-popup-text-muted">
                  {m.group_danger_zone_description()}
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
            </div>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}
