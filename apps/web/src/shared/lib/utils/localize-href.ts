import { localizeHref as paraglideLocalizeHref } from "~/paraglide/runtime";
import { LOCALIZED_ROUTES } from "~/shared/config/app/routes.config";

export const localizeHref = (path: (typeof LOCALIZED_ROUTES)[keyof typeof LOCALIZED_ROUTES]) => {
  return paraglideLocalizeHref(path);
};
