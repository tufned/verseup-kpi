import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import type { StaffDetailDto, StaffListItemDto } from "@verseup/core";
import { Button } from "~/shared/ui/components/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/shared/ui/components/dialog";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { m } from "~/paraglide/messages";
import { createStaff, updateStaff, updateStaffOfferingRate } from "../service/staff.service";
import type { StaffFormValues } from "../types/staff.types";
import { staffFormSchema } from "../validations/staff-form.schema";
import { StaffContactFields } from "./StaffContactFields";
import { StaffCompensationSection } from "./StaffCompensationSection";
import {
  buildStaffRateUpdate,
  createCompensationDrafts,
  type StaffCompensationDraft
} from "../utils/staff-compensation";

interface StaffDialogProps {
  isOpen: boolean;
  staff: StaffListItemDto | StaffDetailDto | null;
  onOpenChange: (isOpen: boolean) => void;
  onSaved: (staff: StaffDetailDto, action: "created" | "updated") => void;
  onDelete?: () => void;
}

function toFormValues(staff: StaffListItemDto | StaffDetailDto | null): StaffFormValues {
  return {
    avatar: staff?.avatar ?? null,
    name: staff?.name ?? "",
    email: staff?.email ?? "",
    telegram: staff?.telegram ?? "",
    instagram: staff?.instagram ?? "",
    whatsapp: staff?.whatsapp ?? ""
  };
}

export function StaffDialog({ isOpen, staff, onOpenChange, onSaved, onDelete }: StaffDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [compensationDrafts, setCompensationDrafts] = useState<
    Record<number, StaffCompensationDraft>
  >({});
  const isEditing = staff !== null;
  const staffWithCompensations = staff && "compensations" in staff ? staff : null;

  const {
    formState: { errors, isValid },
    handleSubmit,
    register,
    reset
  } = useForm<StaffFormValues>({
    resolver: zodResolver(staffFormSchema),
    mode: "onChange",
    defaultValues: toFormValues(staff)
  });

  useEffect(() => {
    if (!isOpen) return;

    const defaults = toFormValues(staff);
    reset(defaults);

    const withCompensations = staff && "compensations" in staff ? staff : null;
    setCompensationDrafts(
      withCompensations ? createCompensationDrafts(withCompensations.compensations) : {}
    );
  }, [isOpen, staff, reset]);

  async function handleFormSubmit(values: StaffFormValues): Promise<void> {
    setIsSubmitting(true);
    try {
      let saved = staff ? await updateStaff(staff.id, values) : await createStaff(values);

      if (staffWithCompensations) {
        for (const compensation of staffWithCompensations.compensations) {
          const draft = compensationDrafts[compensation.offeringId];
          if (!draft) continue;

          const isDirty =
            draft.mode !== compensation.mode || draft.value !== String(compensation.value);
          const update = buildStaffRateUpdate(draft);

          if (isDirty && update) {
            saved = await updateStaffOfferingRate(
              staffWithCompensations.id,
              compensation.offeringId,
              update
            );
          }
        }
      }

      onSaved(saved, staff ? "updated" : "created");
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save staff", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  function getSubmitLabel(): string {
    if (isSubmitting) return m.common_saving();
    if (isEditing) return m.common_save();
    return m.common_create();
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[calc(100vh-4rem)] gap-6 overflow-y-auto p-8 sm:max-w-2xl"
        onOpenAutoFocus={isEditing ? (event) => event.preventDefault() : undefined}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {isEditing ? m.staff_edit_title({ name: staff.name }) : m.staff_new()}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <Input
            {...register("name")}
            label={m.common_name()}
            labelClassName="text-popup-foreground"
            aria-invalid={Boolean(errors.name)}
            placeholder={m.common_name_placeholder()}
            variant="dark"
          />

          <StaffContactFields register={register} />

          {staffWithCompensations ? (
            <StaffCompensationSection
              compensations={staffWithCompensations.compensations}
              drafts={compensationDrafts}
              onDraftChange={(offeringId, draft) =>
                setCompensationDrafts((prev) => ({ ...prev, [offeringId]: draft }))
              }
              className="border-t border-white/10 pt-5"
            />
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost-dark" onClick={() => onOpenChange(false)}>
              {m.common_cancel()}
            </Button>
            <Button type="submit" variant="light" disabled={isSubmitting || !isValid}>
              {getSubmitLabel()}
            </Button>
          </div>

          {isEditing && onDelete ? (
            <div className="border-t border-destructive/20 pt-5">
              <div className="rounded-2xl border border-destructive/25 bg-destructive/8 p-4 corner-superellipse/1.25">
                <p className="text-sm font-semibold text-destructive">
                  {m.staff_danger_zone_title()}
                </p>
                <p className="mt-1 text-sm text-popup-text-muted">
                  {m.staff_danger_zone_description()}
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
