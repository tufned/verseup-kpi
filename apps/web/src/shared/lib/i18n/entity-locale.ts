import { LANGUAGE } from "@verseup/core";
import { useEffect, useState } from "react";
import { getLocale, serverAsyncLocalStorage, setLocale } from "~/paraglide/runtime";
import { Locale } from "~/shared/config/constants/locales";

export function languageToLocale(language: LANGUAGE | string | null | undefined): Locale {
  return language === LANGUAGE.EN ? Locale.EN : Locale.UK;
}

export function applyEntityLocale(language: LANGUAGE | string | null | undefined): Locale {
  const locale = languageToLocale(language);

  void setLocale(locale, { reload: false });

  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
  }

  return locale;
}

export function setServerLocaleFromLanguage(language: LANGUAGE | string | null | undefined): void {
  if (typeof window !== "undefined") {
    return;
  }

  const store = serverAsyncLocalStorage?.getStore();

  if (store) {
    store.locale = languageToLocale(language);
  }
}

export function useSyncedEntityLocale(language: LANGUAGE | string | null | undefined): Locale {
  const [appliedLocale, setAppliedLocale] = useState(() => {
    if (language !== null && language !== undefined && typeof window !== "undefined") {
      return applyEntityLocale(language);
    }

    try {
      return getLocale() as Locale;
    } catch {
      return languageToLocale(language);
    }
  });

  useEffect(() => {
    if (language === null || language === undefined) {
      return;
    }

    const locale = applyEntityLocale(language);
    setAppliedLocale(locale);
  }, [language]);

  return appliedLocale;
}
