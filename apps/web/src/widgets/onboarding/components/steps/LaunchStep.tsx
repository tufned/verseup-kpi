import { Rocket01Icon } from "@hugeicons/core-free-icons";
import confetti from "canvas-confetti";
import { useEffect } from "react";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { StepFrame } from "../StepFrame";

interface LaunchStepProps {
  canCompleteOnboarding: boolean;
  isCompleting: boolean;
  onComplete: () => void | Promise<void>;
}

function fireConfettiBurst() {
  confetti({
    particleCount: 70,
    spread: 70,
    startVelocity: 28,
    origin: { y: 0.7 }
  });

  confetti({
    particleCount: 44,
    angle: 60,
    spread: 55,
    origin: { x: 0.15, y: 0.72 }
  });

  confetti({
    particleCount: 44,
    angle: 120,
    spread: 55,
    origin: { x: 0.85, y: 0.72 }
  });
}

export function LaunchStep({ canCompleteOnboarding, isCompleting, onComplete }: LaunchStepProps) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    fireConfettiBurst();
    const timeoutId = window.setTimeout(() => {
      fireConfettiBurst();
    }, 350);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  return (
    <StepFrame
      title={m.onboarding_launch_title()}
      description={m.onboarding_launch_description()}
      footer={
        <Button
          type="button"
          onClick={() => {
            void onComplete();
          }}
          disabled={!canCompleteOnboarding || isCompleting}
        >
          {isCompleting ? m.common_saving() : m.onboarding_launch_cta()}
          <Icon icon={Rocket01Icon} size={18} />
        </Button>
      }
    >
      <div className="overflow-hidden rounded-[32px] bg-background-secondary corner-superellipse/1.5 max-w-sm mx-auto">
        <img src="/images/cute-puppy.jpeg" alt="" className="aspect-square w-full object-cover" />
      </div>
    </StepFrame>
  );
}
