import { useOnboardingPage } from "../model/use-onboarding-page";
import { OnboardingHeader } from "./OnboardingChrome";
import { CancellationStep } from "./steps/CancellationStep";
import { LaunchStep } from "./steps/LaunchStep";
import { PaymentsStep } from "./steps/PaymentsStep";
import { ProfileStep } from "./steps/ProfileStep";
import { ReferralStep } from "./steps/ReferralStep";
import { ScheduleStep } from "./steps/ScheduleStep";
import { ServicesStep } from "./steps/ServicesStep";

export function OnboardingPage() {
  const onboarding = useOnboardingPage();

  if (onboarding.isLoading || !onboarding.profile) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="min-h-screen bg-background">
      <OnboardingHeader {...onboarding.header} progress={onboarding.progress} />

      <main className="mx-auto max-w-4xl px-5 py-12 sm:pt-4 sm:pb-12">
        {onboarding.currentStep === "referral" ? (
          <ReferralStep {...onboarding.referralStep} />
        ) : null}

        {onboarding.currentStep === "profile" ? <ProfileStep {...onboarding.profileStep} /> : null}

        {onboarding.currentStep === "services" ? (
          <ServicesStep {...onboarding.servicesStep} />
        ) : null}

        {onboarding.currentStep === "schedule" ? (
          <ScheduleStep {...onboarding.scheduleStep} />
        ) : null}

        {onboarding.currentStep === "payments" ? (
          <PaymentsStep {...onboarding.paymentsStep} />
        ) : null}

        {onboarding.currentStep === "cancellation" ? (
          <CancellationStep {...onboarding.cancellationStep} />
        ) : null}

        {onboarding.currentStep === "launch" ? <LaunchStep {...onboarding.launchStep} /> : null}
      </main>
    </div>
  );
}
