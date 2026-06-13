import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { StaffEarningDto } from "@verseup/core";
import { Button } from "~/shared/ui/components/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/shared/ui/components/dialog";
import { Input } from "~/shared/ui/components/input";
import { m } from "~/paraglide/messages";
import { createStaffEarning } from "../service/staff.service";

const earningFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .refine((value) => value.length > 0 && !Number.isNaN(Number(value)) && Number(value) > 0, {
      message: "Invalid amount"
    }),
  note: z.string().max(255).or(z.literal("")).nullable()
});

type EarningFormValues = z.infer<typeof earningFormSchema>;

const EMPTY_VALUES: EarningFormValues = { amount: "", note: "" };

interface StaffEarningDialogProps {
  isOpen: boolean;
  staffId: number;
  onOpenChange: (isOpen: boolean) => void;
  onSaved: (earnings: StaffEarningDto[]) => void;
}

export function StaffEarningDialog({
  isOpen,
  staffId,
  onOpenChange,
  onSaved
}: StaffEarningDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    formState: { errors, isValid },
    handleSubmit,
    register,
    reset
  } = useForm<EarningFormValues>({
    resolver: zodResolver(earningFormSchema),
    mode: "onChange",
    defaultValues: EMPTY_VALUES
  });

  useEffect(() => {
    if (isOpen) reset(EMPTY_VALUES);
  }, [isOpen, reset]);

  async function handleFormSubmit(values: EarningFormValues): Promise<void> {
    setIsSubmitting(true);
    try {
      const earnings = await createStaffEarning(staffId, {
        amount: values.amount,
        note: values.note
      });
      onSaved(earnings);
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to add earning", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-8 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {m.staff_earning_add_title()}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <Input
            {...register("amount")}
            type="number"
            step="0.01"
            min={0}
            label={m.staff_earning_amount_label()}
            labelClassName="text-popup-foreground"
            aria-invalid={Boolean(errors.amount)}
            placeholder="0"
            variant="dark"
          />

          <Input
            {...register("note")}
            label={m.staff_earning_note_label()}
            labelClassName="text-popup-foreground"
            placeholder={m.staff_earning_note_placeholder()}
            variant="dark"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost-dark" onClick={() => onOpenChange(false)}>
              {m.common_cancel()}
            </Button>
            <Button type="submit" variant="light" disabled={isSubmitting || !isValid}>
              {isSubmitting ? m.common_saving() : m.staff_earning_add()}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
