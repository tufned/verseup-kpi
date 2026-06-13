export interface TranslationLanguage {
  /** ISO 639-1 code sent to the ML / MyMemory translation service. */
  code: string;
  /** Endonym (native name) — language-neutral, so it needs no i18n. */
  label: string;
}

/**
 * Curated set of MyMemory-supported languages offered for the
 * "Generate from text" translation direction. Endonyms keep labels readable
 * regardless of the app UI locale.
 */
export const TRANSLATION_LANGUAGES: TranslationLanguage[] = [
  { code: "en", label: "English" },
  { code: "uk", label: "Українська" },
  { code: "pl", label: "Polski" },
  { code: "de", label: "Deutsch" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Português" },
  { code: "nl", label: "Nederlands" },
  { code: "cs", label: "Čeština" },
  { code: "tr", label: "Türkçe" },
  { code: "ar", label: "العربية" },
  { code: "ja", label: "日本語" },
  { code: "zh", label: "中文" },
  { code: "ko", label: "한국어" }
];

export const DEFAULT_SOURCE_LANGUAGE = "en";
export const DEFAULT_TARGET_LANGUAGE = "uk";
