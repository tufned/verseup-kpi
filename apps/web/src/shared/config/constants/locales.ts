export enum Locale {
  EN = "en",
  UK = "uk"
}

export const LOCALES: readonly Locale[] = [Locale.EN, Locale.UK] as const;

export const LOCALE_LABELS: Record<Locale, string> = {
  [Locale.EN]: "English",
  [Locale.UK]: "Українська"
};

export const LOCALE_SHORT_LABELS: Record<Locale, string> = {
  [Locale.EN]: "EN",
  [Locale.UK]: "UK"
};

export const LOCALE_FLAGS: Record<Locale, string> = {
  [Locale.EN]: "🇬🇧",
  [Locale.UK]: "🇺🇦"
};
