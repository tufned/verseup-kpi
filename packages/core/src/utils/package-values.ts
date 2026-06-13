export function parsePackageValues(value: string | null | undefined): number[] {
  if (!value) {
    return [];
  }

  return [
    ...new Set(
      value
        .split(",")
        .map((item) => Number(item.trim()))
        .filter((item) => Number.isInteger(item) && item > 0)
    )
  ].sort((left, right) => left - right);
}

export function serializePackageValues(values: number[]): string {
  return [...new Set(values)].sort((left, right) => left - right).join(",");
}

export function normalizePackageValues(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  return serializePackageValues(parsePackageValues(value));
}
