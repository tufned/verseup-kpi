import { createHash, timingSafeEqual } from "node:crypto";

const DURATION_UNITS_IN_MS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000
};

export function parseDurationToMs(rawValue: string): number {
  const value = rawValue.trim();
  const match = value.match(/^(\d+)(ms|s|m|h|d)$/i);

  if (!match) {
    throw new Error(`Unsupported duration value: ${rawValue}`);
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multiplier = DURATION_UNITS_IN_MS[unit];

  return amount * multiplier;
}

export function parseDurationToSeconds(rawValue: string): number {
  return Math.floor(parseDurationToMs(rawValue) / 1000);
}

export function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function safeEqualHex(left: string, right: string): boolean {
  try {
    return timingSafeEqual(Buffer.from(left, "hex"), Buffer.from(right, "hex"));
  } catch {
    return false;
  }
}
