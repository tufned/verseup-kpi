import { Link } from "@tanstack/react-router";
import {
  Calendar03Icon,
  CalendarSyncIcon,
  Invoice02Icon,
  Money03Icon,
  SparklesIcon
} from "@hugeicons/core-free-icons";
import {
  APP_ACCESS_OFFER_KEYS,
  UserAppAccessStatus,
  UserAppAccessType,
  getAppAccessSubscriptionSnapshot,
  type AuthMeDto
} from "@verseup/core";
import { useMemo } from "react";
import { selectSessionUser, useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { formatLongDate } from "~/shared/lib/utils/date.utils";
import { Badge } from "~/shared/ui/components/badge";
import { Button } from "~/shared/ui/components/button";
import { Icon, type IconSvgElement } from "~/shared/ui/components/icon";

interface SubscriptionSettingsPageProps {
  initialUser: AuthMeDto["user"];
}

export function SubscriptionSettingsPage({ initialUser }: SubscriptionSettingsPageProps) {
  const sessionUser = useSessionStore(selectSessionUser);
  const user = sessionUser ?? initialUser;
  const subscription = useMemo(
    () => getAppAccessSubscriptionSnapshot(user.appAccess),
    [user.appAccess]
  );
  const planName = getPlanName(subscription.offerKey, subscription.accessType);
  const statusLabel = getStatusLabel(subscription.status);
  const renewsAtLabel = formatNullableDate(subscription.renewsAt);
  const daysUntilRenewalLabel =
    subscription.daysUntilRenewal === null
      ? m.subscription_no_renewal_date()
      : formatDaysLeft(subscription.daysUntilRenewal);
  const currentPriceLabel =
    subscription.currentPeriodPriceCents === null
      ? m.subscription_no_current_price()
      : subscription.currentPeriodPriceCents === 0
        ? m.subscription_current_price_free()
        : formatRecurringPrice(
            subscription.currentPeriodPriceCents,
            subscription.billingPeriodDays
          );
  const renewalPriceLabel =
    subscription.renewalPriceCents === null
      ? m.subscription_no_current_price()
      : formatRecurringPrice(subscription.renewalPriceCents, subscription.billingPeriodDays);
  const renewalPriceAfterPromoLabel =
    subscription.renewalPriceAfterPromoCents === null
      ? null
      : formatRecurringPrice(
          subscription.renewalPriceAfterPromoCents,
          subscription.billingPeriodDays
        );
  const renewalDescription =
    subscription.renewsAt && subscription.renewalPriceCents !== null
      ? renewalPriceAfterPromoLabel && subscription.promoEndsAt
        ? m.subscription_renews_for_until_promo({
            price: renewalPriceLabel,
            date: renewsAtLabel,
            afterPrice: renewalPriceAfterPromoLabel,
            promoDate: formatNullableDate(subscription.promoEndsAt)
          })
        : m.subscription_renews_for({
            price: renewalPriceLabel,
            date: renewsAtLabel
          })
      : m.subscription_no_renewal_date();
  const showUpgradeAction =
    user.appAccess?.status !== UserAppAccessStatus.Active &&
    user.appAccess?.status !== UserAppAccessStatus.PendingManualReview;

  return (
    <div>
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              {m.page_subscription_title()}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">
              {m.subscription_page_subtitle()}
            </p>
          </div>

          <Badge
            variant="outline"
            className="border-input bg-background-secondary px-3 py-1.5 text-xs font-semibold"
          >
            {statusLabel}
          </Badge>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <section className="rounded-[32px] border border-input bg-background px-5 py-5 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background-secondary corner-superellipse/1.25">
                  <Icon icon={Invoice02Icon} size={22} className="text-foreground" />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-secondary">
                    {m.subscription_plan_label()}
                  </p>
                  <h2 className="mt-2 text-lg font-semibold text-foreground">{planName}</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">
                    {m.subscription_current_period_description()}
                  </p>
                </div>
              </div>
            </div>

            <dl className="mt-6 grid gap-3 sm:grid-cols-3">
              <InfoBlock
                icon={Calendar03Icon}
                label={m.subscription_starts_at()}
                value={formatNullableDate(subscription.startsAt, m.subscription_no_start_date())}
              />
              <InfoBlock
                icon={CalendarSyncIcon}
                label={m.subscription_renews_on()}
                value={renewsAtLabel}
              />
              <InfoBlock
                icon={SparklesIcon}
                label={m.subscription_renews_in()}
                value={daysUntilRenewalLabel}
              />
            </dl>
          </section>

          <PricePanel
            icon={Money03Icon}
            label={m.subscription_current_price()}
            price={currentPriceLabel}
            description={m.subscription_current_price_description()}
          />

          <PricePanel
            icon={CalendarSyncIcon}
            label={m.subscription_renewal_price()}
            price={renewalPriceLabel}
            description={renewalDescription}
          />

          {showUpgradeAction && (
            <section className="rounded-[32px] border border-input bg-background px-5 py-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    {m.subscription_no_access_title()}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">
                    {m.subscription_no_access_description()}
                  </p>
                </div>
                <Button asChild>
                  <Link to={ROUTES.upgrade}>{m.subscription_upgrade_action()}</Link>
                </Button>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoBlock({ icon, label, value }: { icon: IconSvgElement; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-background-secondary px-4 py-3">
      <dt className="text-xs font-medium text-text-secondary">{label}</dt>
      <dd className="mt-2 flex items-center gap-2 text-sm font-semibold text-foreground">
        <Icon icon={icon} size={16} />
        <span>{value}</span>
      </dd>
    </div>
  );
}

function PricePanel({
  icon,
  label,
  price,
  originalPrice,
  description
}: {
  icon: IconSvgElement;
  label: string;
  price: string;
  originalPrice?: string | null;
  description: string;
}) {
  return (
    <section className="rounded-[32px] border border-input bg-background px-5 py-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-foreground">{label}</p>
          <p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p>
        </div>
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background-secondary corner-superellipse/1.25">
          <Icon icon={icon} size={20} className="text-foreground" />
        </div>
      </div>

      <p className="mt-6 flex flex-wrap items-end gap-2">
        {originalPrice && (
          <span className="pb-1 text-xl font-medium text-text-tertiary line-through">
            {originalPrice}
          </span>
        )}
        <span className="text-3xl leading-none font-semibold text-foreground">{price}</span>
      </p>
    </section>
  );
}

function getPlanName(
  offerKey: string | null,
  accessType: UserAppAccessType | `${UserAppAccessType}`
): string {
  switch (offerKey) {
    case APP_ACCESS_OFFER_KEYS.ProMonthly:
      return m.subscription_plan_monthly();
    case APP_ACCESS_OFFER_KEYS.ProAnnual:
      return m.subscription_plan_annual();
    case APP_ACCESS_OFFER_KEYS.TeamsMonthly:
      return `${m.pricing_teams_plan_name()} ${m.pricing_monthly_label().toLowerCase()}`;
    case APP_ACCESS_OFFER_KEYS.TeamsAnnual:
      return `${m.pricing_teams_plan_name()} ${m.pricing_yearly_label().toLowerCase()}`;
    case APP_ACCESS_OFFER_KEYS.LifetimeDiscount60:
      return m.subscription_plan_lifetime_discount();
    case APP_ACCESS_OFFER_KEYS.TeamsLifetimeDiscount60:
      return `${m.pricing_teams_plan_name()} ${m.pricing_monthly_label().toLowerCase()}`;
    default:
      return accessType === UserAppAccessType.Teams
        ? m.pricing_teams_plan_name()
        : m.subscription_plan_standard();
  }
}

function getStatusLabel(status: UserAppAccessStatus | `${UserAppAccessStatus}`): string {
  switch (status) {
    case UserAppAccessStatus.Active:
      return m.subscription_status_active();
    case UserAppAccessStatus.Trialing:
      return m.subscription_status_trialing();
    case UserAppAccessStatus.PendingManualReview:
      return m.subscription_status_pending_manual_review();
    case UserAppAccessStatus.PaymentRequired:
    default:
      return m.subscription_status_payment_required();
  }
}

function formatNullableDate(
  date: Date | null,
  fallback = m.subscription_no_renewal_date()
): string {
  return date ? formatLongDate(date) : fallback;
}

function formatDaysLeft(count: number): string {
  return count === 1
    ? m.subscription_days_left_one({ count })
    : m.subscription_days_left_other({ count });
}

function formatRecurringPrice(valueCents: number, billingPeriodDays: number): string {
  if (billingPeriodDays >= 365) {
    return m.subscription_price_per_year({
      price: formatMoney(valueCents),
      monthlyPrice: formatMoney(Math.round(valueCents / 12))
    });
  }

  return m.subscription_price_per_month({ price: formatMoney(valueCents) });
}

function formatMoney(valueCents: number): string {
  const amount = valueCents / 100;

  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}
