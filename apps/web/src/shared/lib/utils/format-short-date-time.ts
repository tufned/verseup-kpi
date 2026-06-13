import { getLocale } from "~/paraglide/runtime";

interface FormatShortDateTimeOptions {
  locale?: string;
  now?: Date;
}

function toDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value);
}

function resolveLocale(locale?: string): string {
  if (locale) {
    return locale;
  }

  return getLocale() === "uk" ? "uk-UA" : "en-US";
}

function formatTime(date: Date, locale?: string): string {
  const parts = new Intl.DateTimeFormat(resolveLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
    hour12: false
  }).formatToParts(date);

  return parts
    .map((part) => {
      if (part.type !== "hour") {
        return part.value;
      }

      return part.value.replace(/^0+/, "") || "0";
    })
    .join("");
}

export function formatShortDateTime(
  value: Date | string | number,
  options: FormatShortDateTimeOptions = {}
): string {
  const date = toDate(value);
  const locale = resolveLocale(options.locale);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const currentYear = (options.now ?? new Date()).getFullYear();
  const shouldIncludeYear = date.getFullYear() !== currentYear;

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    ...(shouldIncludeYear ? { year: "numeric" } : {})
  });

  return `${dateFormatter.format(date)}, ${formatTime(date, locale)}`;
}
