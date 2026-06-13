import { CheckmarkCircle02Icon, CoinsDollarIcon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { Checkbox } from "~/shared/ui/components/checkbox";
import { Icon } from "~/shared/ui/components/icon";

interface CancellationPolicyNoticeProps {
  allowAppliedPolicyToggle?: boolean;
  applyCancellationPolicy: boolean;
  cancellationPolicyApplied: boolean;
  cancellationPolicyHours: number | null;
  copy?: "cancel" | "reschedule";
  onApplyCancellationPolicyChange: (applyCancellationPolicy: boolean) => void;
  readOnly?: boolean;
  shouldOfferCancellationPolicy: boolean;
}

export default function CancellationPolicyNotice({
  allowAppliedPolicyToggle = false,
  applyCancellationPolicy,
  cancellationPolicyApplied,
  cancellationPolicyHours,
  copy = "reschedule",
  onApplyCancellationPolicyChange,
  readOnly,
  shouldOfferCancellationPolicy
}: CancellationPolicyNoticeProps) {
  const text = getCancellationPolicyNoticeText(copy, cancellationPolicyHours);

  if (cancellationPolicyApplied) {
    if (allowAppliedPolicyToggle && !readOnly) {
      return (
        <Checkbox
          checked={applyCancellationPolicy}
          onCheckedChange={(checked) => onApplyCancellationPolicyChange(checked === true)}
          className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition-all ${applyCancellationPolicy ? "border-status-rescheduled/60 bg-bg-status-rescheduled hover:border-status-rescheduled/50 hover:bg-bg-status-rescheduled/70 data-[state=checked]:border-status-rescheduled/60 data-[state=checked]:bg-bg-status-rescheduled" : "border-transparent bg-transparent hover:bg-bg-status-rescheduled/30"}`}
          controlClassName="mt-0.5 border-status-rescheduled group-data-[state=checked]/checkbox:border-status-rescheduled group-data-[state=checked]/checkbox:bg-status-rescheduled group-data-[state=checked]/checkbox:text-white"
          label={text.existingPolicyTitle}
          labelClassName="text-popup-foreground"
          text={text.existingPolicyDescription}
          textClassName="text-popup-text-muted"
        />
      );
    }

    return (
      <div className="flex items-start gap-3 rounded-2xl border border-status-rescheduled/30 bg-bg-status-rescheduled px-4 py-3">
        <Icon
          icon={CheckmarkCircle02Icon}
          className="mt-0.5 shrink-0 text-status-rescheduled"
          size={24}
        />
        <CancellationPolicyNoticeText
          title={text.existingPolicyTitle}
          description={
            readOnly ? text.existingPolicyReadonlyDescription : text.existingPolicyDescription
          }
        />
      </div>
    );
  }

  if (shouldOfferCancellationPolicy) {
    if (readOnly) {
      return (
        <div className="flex items-start gap-3 rounded-2xl border border-status-canceled/30 bg-bg-status-canceled px-4 py-3">
          <Icon icon={CoinsDollarIcon} className="mt-0.5 shrink-0 text-status-canceled" size={24} />
          <CancellationPolicyNoticeText
            title={text.policyReadonlyTitle}
            description={text.policyReadonlyDescription}
          />
        </div>
      );
    }

    return (
      <Checkbox
        checked={applyCancellationPolicy}
        onCheckedChange={(checked) => onApplyCancellationPolicyChange(checked === true)}
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3 cursor-pointer transition-all ${applyCancellationPolicy ? "border-status-canceled/60 bg-bg-status-canceled hover:bg-bg-status-canceled/70 hover:border-status-canceled/50 data-[state=checked]:border-status-canceled/60 data-[state=checked]:bg-bg-status-canceled" : "border-transparent bg-transparent hover:bg-bg-status-canceled/30"}`}
        controlClassName="mt-0.5 border-status-canceled group-data-[state=checked]/checkbox:border-status-canceled group-data-[state=checked]/checkbox:bg-status-canceled group-data-[state=checked]/checkbox:text-white"
        label={text.policyTitle}
        labelClassName="text-popup-foreground"
        text={text.policyDescription}
        textClassName="text-popup-text-muted"
      />
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-status-done/25 bg-bg-status-done px-4 py-3">
      <Icon icon={CheckmarkCircle02Icon} className="mt-0.5 shrink-0 text-status-done" size={24} />
      <CancellationPolicyNoticeText
        title={readOnly ? text.noPolicyReadonlyTitle : text.noPolicyTitle}
        description={readOnly ? text.noPolicyReadonlyDescription : text.noPolicyDescription}
      />
    </div>
  );
}

function getCancellationPolicyNoticeText(
  copy: "cancel" | "reschedule",
  cancellationPolicyHours: number | null
) {
  const hours = String(cancellationPolicyHours);

  if (copy === "cancel") {
    return {
      existingPolicyTitle: m.appointment_cancel_existing_policy_dialog_title(),
      existingPolicyDescription: m.appointment_cancel_existing_policy_dialog_description(),
      existingPolicyReadonlyDescription:
        m.appointment_cancel_existing_policy_readonly_description(),
      policyTitle: m.appointment_cancel_policy_notice_title(),
      policyDescription: m.appointment_cancel_policy_notice_description({ hours }),
      policyReadonlyTitle: m.appointment_cancel_policy_readonly_title(),
      policyReadonlyDescription: m.appointment_cancel_policy_readonly_description({ hours }),
      noPolicyTitle: m.appointment_cancel_no_policy_notice_title(),
      noPolicyDescription: m.appointment_cancel_no_policy_dialog_description(),
      noPolicyReadonlyTitle: m.appointment_cancel_no_policy_notice_title(),
      noPolicyReadonlyDescription: m.appointment_cancel_no_policy_dialog_description()
    };
  }

  return {
    existingPolicyTitle: m.appointment_reschedule_existing_policy_title(),
    existingPolicyDescription: m.appointment_reschedule_existing_policy_description(),
    existingPolicyReadonlyDescription:
      m.appointment_reschedule_existing_policy_readonly_description(),
    policyTitle: m.appointment_reschedule_policy_title(),
    policyDescription: m.appointment_reschedule_policy_description({ hours }),
    policyReadonlyTitle: m.appointment_reschedule_policy_readonly_title(),
    policyReadonlyDescription: m.appointment_reschedule_policy_readonly_description({ hours }),
    noPolicyTitle: m.appointment_reschedule_no_policy_title(),
    noPolicyDescription: m.appointment_reschedule_no_policy_description(),
    noPolicyReadonlyTitle: m.appointment_reschedule_no_policy_readonly_title(),
    noPolicyReadonlyDescription: m.appointment_reschedule_no_policy_readonly_description()
  };
}

interface CancellationPolicyNoticeTextProps {
  description: string;
  title: string;
}

function CancellationPolicyNoticeText({ description, title }: CancellationPolicyNoticeTextProps) {
  return (
    <span className="block space-y-1">
      <span className="block text-sm font-medium text-popup-foreground">{title}</span>
      <span className="block text-sm leading-6 text-popup-text-muted">{description}</span>
    </span>
  );
}
