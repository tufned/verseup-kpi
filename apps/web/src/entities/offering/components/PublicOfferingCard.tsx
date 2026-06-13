import {
  Calendar03Icon,
  Clock01Icon,
  CoinsDollarIcon,
  PackageIcon,
  Tag01Icon,
  UserGroupIcon,
  UserIcon
} from "@hugeicons/core-free-icons";
import { OfferingBillingMode, OfferingType } from "@verseup/core";
import type { ReactNode } from "react";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "~/shared/ui/components/icon";
import type { PublicOffering } from "../types/offering.types";
import {
  formatPrice,
  getPackageSummary,
  getSubscriptionPlanSummary
} from "../utils/offering.utils";

interface PublicOfferingCardProps {
  offering: PublicOffering;
  action?: ReactNode;
  featured?: boolean;
}

export function PublicOfferingCard({
  offering,
  action,
  featured = false
}: PublicOfferingCardProps) {
  const isSubscription = offering.billingMode === OfferingBillingMode.Subscription;
  const isGroup = offering.type === OfferingType.Group;
  const description = offering.description.trim();
  const packageSummary = getPackageSummary(offering);
  const subscriptionSummary = getSubscriptionPlanSummary(offering);
  const metadata = [
    {
      key: "price",
      icon: CoinsDollarIcon,
      label: isSubscription ? m.profile_public_price_label() : m.lesson_types_price_per_lesson(),
      value: formatPrice(offering.price, offering.currency)
    },
    {
      key: "format",
      icon: isGroup ? UserGroupIcon : UserIcon,
      label: m.profile_public_offering_type_label(),
      value: isGroup ? m.lesson_types_type_group() : m.lesson_types_type_individual()
    },
    isSubscription
      ? {
          key: "subscription",
          icon: Calendar03Icon,
          label: m.profile_public_subscription_label(),
          value: subscriptionSummary
        }
      : {
          key: "packages",
          icon: PackageIcon,
          label: m.profile_public_package_label(),
          value: m.profile_public_package_values({ values: packageSummary })
        },
    !isSubscription && offering.duration !== null
      ? {
          key: "duration",
          icon: Clock01Icon,
          label: m.profile_public_duration_label(),
          value: m.profile_public_service_duration({ duration: offering.duration })
        }
      : null
  ].filter((item) => item !== null);

  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-[32px] bg-background-secondary p-5 corner-superellipse/1.5 transition-all sm:p-7",
        featured && "border border-accent-secondary-color/50 bg-accent-secondary-color/7"
      )}
    >
      <div className="min-w-0">
        {featured || isSubscription ? (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {featured ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-secondary-color px-3 py-1 text-xs font-semibold text-primary-foreground corner-superellipse/1.25">
                <Icon icon={Tag01Icon} size={14} />
                {m.profile_public_service_featured()}
              </span>
            ) : null}
            {isSubscription ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-background-secondary px-3 py-1 text-xs font-semibold text-text-secondary corner-superellipse/1.25">
                {m.lesson_types_billing_subscription()}
              </span>
            ) : null}
          </div>
        ) : null}

        <h2 className="text-xl leading-tight font-semibold text-foreground sm:text-2xl">
          {offering.title}
        </h2>

        <p className="mt-4 text-sm leading-6 text-text-secondary sm:text-base sm:leading-7">
          {description || m.profile_public_service_empty_description()}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-3">
        {metadata.map((item) => (
          <div key={item.key} className="flex items-start gap-3 px-4 py-3">
            <span className="flex shrink-0 items-center justify-center h-full px-1">
              <Icon icon={item.icon} size={22} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-medium text-text-secondary">{item.label}</span>
              <span className="mt-1 block text-sm leading-5 font-semibold text-foreground">
                {item.value}
              </span>
            </span>
          </div>
        ))}
      </div>

      {action ? <div className="mt-4 flex justify-end">{action}</div> : null}
    </article>
  );
}
