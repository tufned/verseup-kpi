import { Link, useNavigate } from "@tanstack/react-router";
import {
  SUPPORT_EMAIL,
  UserAppAccessStatus,
  appAccessRequestDtoSchema,
  getUserAppAccessState,
  type AuthMeDto
} from "@verseup/core";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Logout03Icon,
  Mail01Icon
} from "@hugeicons/core-free-icons";
import { useMemo, useState, type FormEvent } from "react";
import { requestAppAccess } from "~/features/app-access";
import { selectSessionUser, useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import logger from "~/shared/lib/utils/logger";
import { Badge } from "~/shared/ui/components/badge";
import { Button } from "~/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { Icon, type IconSvgElement } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { Logo } from "~/shared/ui/components/logo";
import {
  BillingTabs,
  PricingPlans,
  type BillingCycle,
  type PricingPlanKey
} from "~/widgets/pricing/PricingPage";
import { getUpgradeOfferKey } from "../model/upgrade-offers";

interface UpgradePageProps {
  initialUser: AuthMeDto["user"];
}

export function UpgradePage({ initialUser }: UpgradePageProps) {
  const navigate = useNavigate();
  const sessionUser = useSessionStore(selectSessionUser);
  const updateUser = useSessionStore((state) => state.updateUser);
  const logout = useSessionStore((state) => state.logout);
  const user = sessionUser ?? initialUser;
  const access = useMemo(() => getUserAppAccessState(user), [user]);
  const [contactEmail, setContactEmail] = useState(user.email);
  const [contactTelegram, setContactTelegram] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("yearly");
  const [selectedPlan, setSelectedPlan] = useState<PricingPlanKey>("pro");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const isPending = user.appAccess?.status === UserAppAccessStatus.PendingManualReview;
  const isActive = user.appAccess?.status === UserAppAccessStatus.Active;
  const canReturnToApp = access.hasAccess;
  const showRequestFlow = !isActive && !isPending;

  function handleSelectPlan(plan: PricingPlanKey) {
    setSelectedPlan(plan);
    setFormError(null);
    setIsDialogOpen(true);
  }

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      await navigate({ href: localizeHref(ROUTES.landing), replace: true });
    } catch (error) {
      logger.error(error);
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = appAccessRequestDtoSchema.safeParse({
      offerKey: getUpgradeOfferKey(selectedPlan, billingCycle),
      contactEmail: contactEmail.trim() || null,
      contactTelegram: contactTelegram.trim() || null
    });

    if (!parsed.success) {
      setFormError(m.app_access_contact_required());
      return;
    }

    setIsSubmitting(true);

    try {
      const updatedUser = await requestAppAccess(parsed.data);
      updateUser(updatedUser);
      setIsDialogOpen(false);
      logger.success(m.app_access_request_success());
    } catch (error) {
      setFormError(m.app_access_request_error());
      logger.error(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <header className="flex min-h-14 items-center gap-6 pb-5">
          {canReturnToApp ? (
            <Button asChild variant="outline" size="sm">
              <Link to={ROUTES.appointments.index}>
                <Icon icon={ArrowLeft01Icon} size={16} />
                {m.common_back()}
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void handleLogout();
              }}
              disabled={isLoggingOut}
            >
              <Icon icon={Logout03Icon} size={16} />
              {m.app_user_logout()}
            </Button>
          )}
          <Logo />
          <Badge className="py-2 px-4 bg-accent-secondary-color/9 font-semibold text-accent-secondary-color text-sm">
            {access.trialDaysLeft > 0
              ? m.app_access_trial_days_left({ count: access.trialDaysLeft })
              : m.app_access_trial_finished()}
          </Badge>
        </header>

        <div className="py-8 lg:py-10">
          {!showRequestFlow && (
            <div className="mx-auto mb-8 max-w-md rounded-3xl border border-input p-6 corner-superellipse/1.5">
              {isActive ? (
                <StatusPanel
                  icon={CheckmarkCircle02Icon}
                  title={m.app_access_active_panel_title()}
                  description={m.app_access_active_panel_description()}
                />
              ) : (
                <StatusPanel
                  icon={Mail01Icon}
                  title={m.app_access_pending_panel_title()}
                  description={m.app_access_pending_panel_description()}
                />
              )}
            </div>
          )}

          <div className="flex flex-col items-center gap-6">
            <div className="flex flex-col items-center">
              <BillingTabs value={billingCycle} onChange={setBillingCycle} />

              <p className="mt-4 text-sm font-medium text-text-secondary">
                <span className="font-semibold text-accent-secondary-color">
                  {m.pricing_savings_prefix()}
                </span>{" "}
                {m.pricing_savings_suffix()}
              </p>
            </div>

            <PricingPlans
              billingCycle={billingCycle}
              {...(showRequestFlow ? { onSelectPlan: handleSelectPlan } : { hideCta: true })}
            />
          </div>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="gap-5 p-8 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-popup-foreground">
              {selectedPlan === "teams" ? m.pricing_switch_to_teams() : m.pricing_switch_to_pro()}
            </DialogTitle>
            <DialogDescription className="text-sm leading-6 text-popup-text-muted">
              {m.app_access_contact_description()}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label={m.common_email()}
              type="email"
              value={contactEmail}
              variant="dark"
              labelClassName="text-white"
              onChange={(event) => setContactEmail(event.target.value)}
              placeholder={m.common_email_placeholder()}
              aria-invalid={Boolean(formError)}
            />

            <Input
              label={m.app_access_telegram_whatsapp_label()}
              value={contactTelegram}
              variant="dark"
              labelClassName="text-white"
              onChange={(event) => setContactTelegram(event.target.value)}
              placeholder="@username"
              aria-invalid={Boolean(formError)}
            />

            {formError && <p className="text-sm text-destructive">{formError}</p>}

            <Button type="submit" variant="light" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? m.common_saving() : m.app_access_submit()}
              <Icon icon={ArrowRight01Icon} size={16} />
            </Button>

            <div className="rounded-xl bg-popup-muted p-3 text-sm leading-6 text-popup-text-muted corner-superellipse/1.25">
              <p>{m.app_access_support_text()}</p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="mt-1 inline-flex items-center gap-2 font-medium text-white hover:underline"
              >
                <Icon icon={Mail01Icon} size={16} />
                {SUPPORT_EMAIL}
              </a>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function StatusPanel({
  icon,
  title,
  description
}: {
  icon: IconSvgElement;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-start">
      <div className="flex size-11 items-center justify-center rounded-lg bg-background-secondary corner-superellipse/1.25">
        <Icon icon={icon} size={22} className="text-foreground" />
      </div>
      <h2 className="mt-5 text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p>
      <a
        href={`mailto:${SUPPORT_EMAIL}`}
        className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-foreground hover:underline"
      >
        <Icon icon={Mail01Icon} size={16} />
        {SUPPORT_EMAIL}
      </a>
    </div>
  );
}
