export function doesCancellationPolicyApply(
  startsAt: Date,
  cancellationPolicyHours: number | null,
  now: Date = new Date()
): boolean {
  if (cancellationPolicyHours === null) {
    return false;
  }

  const thresholdMs = cancellationPolicyHours * 60 * 60 * 1000;
  const timeUntilStartMs = startsAt.getTime() - now.getTime();

  return timeUntilStartMs < thresholdMs;
}
