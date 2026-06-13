import { CalendarSyncIcon, UserFullViewIcon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { OfferingBillingMode, OfferingType } from "@verseup/core";
import type { IconSvgElement } from "~/shared/ui/components/icon";

interface ClientOfferingIconSource {
  billingMode: OfferingBillingMode;
  type: OfferingType;
}

export function getClientOfferingIcon(offering: ClientOfferingIconSource): IconSvgElement {
  if (offering.billingMode === OfferingBillingMode.Subscription) {
    return CalendarSyncIcon;
  }

  if (offering.type === OfferingType.Group) {
    return UserGroupIcon;
  }

  return UserFullViewIcon;
}
