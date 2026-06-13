import { doesCancellationPolicyApply } from "@verseup/core";

export function isWithinCancellationPolicyWindow(
  startsAt: Date,
  cancellationPolicyHours: number | null,
  now: Date
): boolean {
  return doesCancellationPolicyApply(startsAt, cancellationPolicyHours, now);
}

export function resolveShouldApplyCancellationPolicy(params: {
  isWithinPolicyWindow: boolean;
  hasExistingPolicyCharge: boolean;
  override: boolean | undefined;
}): boolean {
  const { isWithinPolicyWindow, hasExistingPolicyCharge, override } = params;
  const isPolicyRelevant = isWithinPolicyWindow || hasExistingPolicyCharge;

  if (!isPolicyRelevant) {
    return false;
  }

  return override ?? true;
}
