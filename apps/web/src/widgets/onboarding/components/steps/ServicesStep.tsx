import { ArrowRight01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { Currency, type OfferingDto } from "@verseup/core";
import { OfferingDialog } from "~/entities/offering";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { Icon } from "~/shared/ui/components/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { OfferingSummaryCard } from "../OfferingSummaryCard";
import { QuestionGroup } from "../QuestionGroup";
import { StepFrame } from "../StepFrame";

interface ServicesStepProps {
  offerings: OfferingDto[];
  hasOfferings: boolean;
  currency: Currency;
  isSavingCurrency: boolean;
  onCurrencyChange: (currency: Currency) => void;
  isOfferingDialogOpen: boolean;
  editingOffering: OfferingDto | null;
  offeringToDelete: OfferingDto | null;
  isDeletingOffering: boolean;
  isDeleteBlockedDialogOpen: boolean;
  onOfferingDialogOpenChange: (isOpen: boolean) => void;
  onCreateOffering: () => void;
  onEditOffering: (offering: OfferingDto) => void;
  onOfferingSaved: (savedOffering: OfferingDto, action: "created" | "updated") => void;
  onDeleteOfferingRequest: (offering: OfferingDto) => void;
  onDeleteOfferingConfirmOpenChange: (isOpen: boolean) => void;
  onDeleteOfferingConfirm: () => Promise<void> | void;
  onDeleteBlockedDialogOpenChange: (isOpen: boolean) => void;
  onContinue: () => void;
}

export function ServicesStep({
  offerings,
  hasOfferings,
  currency,
  isSavingCurrency,
  onCurrencyChange,
  isOfferingDialogOpen,
  editingOffering,
  offeringToDelete,
  isDeletingOffering,
  isDeleteBlockedDialogOpen,
  onOfferingDialogOpenChange,
  onCreateOffering,
  onEditOffering,
  onOfferingSaved,
  onDeleteOfferingRequest,
  onDeleteOfferingConfirmOpenChange,
  onDeleteOfferingConfirm,
  onDeleteBlockedDialogOpenChange,
  onContinue
}: ServicesStepProps) {
  return (
    <StepFrame
      title={m.onboarding_services_title()}
      description={m.onboarding_services_description()}
      footer={
        <Button type="button" onClick={onContinue} disabled={!hasOfferings}>
          {m.onboarding_continue()}
          <Icon icon={ArrowRight01Icon} size={16} />
        </Button>
      }
    >
      <QuestionGroup title={m.settings_currency_label()} description={m.settings_currency_hint()}>
        <Select
          value={currency}
          onValueChange={(nextCurrency) => onCurrencyChange(nextCurrency as Currency)}
          disabled={isSavingCurrency}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.values(Currency).map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </QuestionGroup>

      <QuestionGroup
        title={
          hasOfferings ? m.onboarding_services_ready_title() : m.onboarding_services_empty_title()
        }
        description={
          hasOfferings
            ? m.onboarding_services_ready_description({ count: offerings.length })
            : m.onboarding_services_empty_description()
        }
      >
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={onCreateOffering}>
            <Icon icon={PlusSignIcon} size={16} />
            {m.lesson_types_new()}
          </Button>
        </div>

        {hasOfferings ? (
          <div className="mt-8 grid gap-5">
            {offerings.map((offering) => (
              <OfferingSummaryCard
                key={offering.id}
                offering={offering}
                onEdit={onEditOffering}
                onDelete={() => onDeleteOfferingRequest(offering)}
              />
            ))}
          </div>
        ) : null}
      </QuestionGroup>

      <OfferingDialog
        isOpen={isOfferingDialogOpen}
        offering={editingOffering}
        onOpenChange={onOfferingDialogOpenChange}
        onSaved={onOfferingSaved}
      />

      <ConfirmDialog
        open={offeringToDelete !== null}
        onOpenChange={onDeleteOfferingConfirmOpenChange}
        title={m.offering_delete_confirm_title()}
        description={m.offering_delete_confirm_description()}
        confirmLabel={m.common_delete()}
        variant="destructive"
        isLoading={isDeletingOffering}
        onConfirm={onDeleteOfferingConfirm}
      />

      <Dialog open={isDeleteBlockedDialogOpen} onOpenChange={onDeleteBlockedDialogOpenChange}>
        <DialogContent className="gap-5 p-8 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-popup-foreground">
              {m.offering_delete_blocked_title()}
            </DialogTitle>
            <DialogDescription className="text-sm leading-6 text-popup-text-muted">
              {m.offering_delete_blocked_description()}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-2">
            <Button variant="light" onClick={() => onDeleteBlockedDialogOpenChange(false)}>
              {m.common_close()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </StepFrame>
  );
}
