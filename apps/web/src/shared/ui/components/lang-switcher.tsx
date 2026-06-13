import { useState } from "react";
import { Icon } from "~/shared/ui/components/icon";
import { ArrowDown01Icon, GlobalIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import { cn } from "~/shared/lib/utils/cn";
import { getLocale, setLocale } from "~/paraglide/runtime";
import {
  LOCALES,
  LOCALE_LABELS,
  LOCALE_SHORT_LABELS,
  Locale
} from "~/shared/config/constants/locales";

export default function LanguageSwitcher() {
  const [open, setOpen] = useState(false);
  const current = getLocale() as Locale;

  const handleSelect = (locale: Locale) => {
    setOpen(false);
    if (locale === current) return;
    setLocale(locale);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full corner-superellipse/1.25",
          "px-3 h-9 text-sm font-medium text-text-secondary",
          "bg-background-secondary hover:text-primary transition-colors cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        )}
        aria-label="Language"
      >
        <Icon icon={GlobalIcon} size={16} />
        <span>{LOCALE_SHORT_LABELS[current]}</span>
        <Icon
          icon={ArrowDown01Icon}
          size={14}
          className={cn("transition-transform duration-200", open && "rotate-180")}
        />
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={6} className="min-w-44 p-1.5">
        <ul className="flex flex-col gap-0.5">
          {LOCALES.map((locale) => {
            const isActive = locale === current;
            return (
              <li key={locale}>
                <button
                  type="button"
                  onClick={() => handleSelect(locale)}
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3 py-2 rounded-2xl corner-superellipse/1.25",
                    "text-sm font-medium text-left transition-colors cursor-pointer",
                    isActive
                      ? "bg-popup-muted text-popup-foreground"
                      : "text-popup-text-muted hover:bg-popup-muted/60 hover:text-popup-foreground"
                  )}
                >
                  <span>{LOCALE_LABELS[locale]}</span>
                  {isActive && <Icon icon={Tick02Icon} size={16} />}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
