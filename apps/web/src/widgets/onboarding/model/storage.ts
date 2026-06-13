import { ONBOARDING_STEPS, type OnboardingStep } from "./constants";

function getStepStorageKey(userId: number): string {
  return `verseup:onboarding-step:${userId}`;
}

function getCompletedStepsStorageKey(userId: number): string {
  return `verseup:onboarding-completed-steps:${userId}`;
}

function isOnboardingStep(value: unknown): value is OnboardingStep {
  return typeof value === "string" && ONBOARDING_STEPS.includes(value as OnboardingStep);
}

export function readStoredStep(userId: number): OnboardingStep | null {
  if (typeof window === "undefined") {
    return null;
  }

  const value = window.localStorage.getItem(getStepStorageKey(userId));

  return isOnboardingStep(value) ? value : null;
}

export function readStoredCompletedSteps(userId: number): Set<OnboardingStep> {
  if (typeof window === "undefined") {
    return new Set();
  }

  try {
    const value = JSON.parse(
      window.localStorage.getItem(getCompletedStepsStorageKey(userId)) ?? "[]"
    );

    if (!Array.isArray(value)) {
      return new Set();
    }

    return new Set(value.filter(isOnboardingStep));
  } catch {
    return new Set();
  }
}

export function writeStoredStep(userId: number, step: OnboardingStep): void {
  window.localStorage.setItem(getStepStorageKey(userId), step);
}

export function writeStoredCompletedSteps(userId: number, steps: Set<OnboardingStep>): void {
  window.localStorage.setItem(getCompletedStepsStorageKey(userId), JSON.stringify([...steps]));
}

export function clearOnboardingStorage(userId: number): void {
  window.localStorage.removeItem(getStepStorageKey(userId));
  window.localStorage.removeItem(getCompletedStepsStorageKey(userId));
}
