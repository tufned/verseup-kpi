import {
  ArrowRight01Icon,
  ArrowRight02Icon,
  Calendar03Icon,
  CoinsDollarIcon,
  Home03Icon,
  InstagramIcon,
  Mail01Icon,
  PackageIcon,
  PencilEdit02Icon,
  ScreenAddToHome02Icon,
  SentIcon,
  TelegramIcon,
  UserGroupIcon,
  WhatsappIcon
} from "@hugeicons/core-free-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, createFileRoute, getRouteApi } from "@tanstack/react-router";
import {
  Currency,
  OfferingBillingMode,
  OfferingType,
  type OfferingDto,
  type TestimonialDto
} from "@verseup/core";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  createPublicProfileOfferingRequest,
  createPublicProfileRequest,
  generateRandomClientAvatar
} from "~/entities/client";
import { PublicOfferingCard, formatPrice } from "~/entities/offering";
import { getSocialLinks, ProfileNotFound, UserAvatar } from "~/entities/user";
import { selectSessionUser, useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "~/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { FAQAccordion } from "~/shared/ui/components/faq-accordion";
import { Icon, type IconSvgElement } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { Textarea } from "~/shared/ui/components/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";

const SERVICES_SECTION_ID = "services";
const FAQ_SECTION_ID = "questions";

export const Route = createFileRoute("/me/$publicSlug/")({
  component: ProfilePage
});

const publicProfileRouteApi = getRouteApi("/me/$publicSlug");

const publicOfferingRequestFormSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    email: z.email().or(z.literal("")).nullable(),
    telegram: z.string().trim().max(64).or(z.literal("")).nullable(),
    instagram: z.string().trim().max(64).or(z.literal("")).nullable(),
    whatsapp: z.string().trim().max(64).or(z.literal("")).nullable(),
    avatar: z.string().min(1).nullable(),
    message: z.string().trim().max(10_000).or(z.literal("")).nullable()
  })
  .superRefine((value, context) => {
    const hasContact =
      Boolean(value.email?.trim()) ||
      Boolean(value.telegram?.trim()) ||
      Boolean(value.instagram?.trim()) ||
      Boolean(value.whatsapp?.trim());

    if (!hasContact) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "contact-required"
      });
    }
  });

type PublicOfferingRequestFormValues = z.infer<typeof publicOfferingRequestFormSchema>;

const PUBLIC_OFFERING_REQUEST_DEFAULT_VALUES: PublicOfferingRequestFormValues = {
  name: "",
  email: "",
  telegram: "",
  instagram: "",
  whatsapp: "",
  avatar: null,
  message: ""
};

function ProfilePage() {
  const profile = publicProfileRouteApi.useLoaderData();
  const { clientToken } = publicProfileRouteApi.useSearch() ?? {};
  const [requestOffering, setRequestOffering] = useState<OfferingDto | null>(null);
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const currentUser = useSessionStore(selectSessionUser);

  if (!profile) {
    return <ProfileNotFound />;
  }

  const isOwnProfile = currentUser?.publicSlug === profile.user.publicSlug;
  const socialLinks = getSocialLinks(profile.user);
  const hasOfferings = profile.offerings.length > 0;
  const startingPrice = getStartingPrice(profile.offerings);
  const formatLabels = getFormatLabels(profile.offerings);

  function openGeneralRequest(): void {
    setRequestOffering(null);
    setIsRequestDialogOpen(true);
  }

  function openOfferingRequest(offering: OfferingDto): void {
    setRequestOffering(offering);
    setIsRequestDialogOpen(true);
  }

  return (
    <div className="flex flex-col gap-40 pb-10">
      {isOwnProfile ? <OwnProfileFloatingActions /> : null}

      <section className="relative overflow-hidden">
        <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center gap-10 px-6 py-16 sm:px-10 lg:flex-row lg:gap-16 lg:py-0">
          <div className="lg:justify-self-start">
            <div className="mx-auto w-full max-w-[420px]">
              <UserAvatar
                avatarUrl={profile.user.avatarUrl}
                name={profile.user.displayName}
                className="aspect-square w-full rounded-[36px] text-7xl corner-superellipse/1.5"
                imageClassName="object-cover"
              />

              <ProfileStatsGrid
                className="mt-4 hidden lg:grid"
                serviceCount={profile.offerings.length}
                startingPrice={startingPrice}
                formatLabels={formatLabels}
                cancellationPolicyHours={profile.user.cancellationPolicyHours}
              />
            </div>
          </div>

          <div className="max-w-3xl">
            <h1
              className={cn(
                "text-4xl leading-[0.96] font-semibold tracking-normal text-foreground sm:text-5xl lg:text-6xl text-center lg:text-start",
                profile.user.hasActiveSubscription && "mt-6"
              )}
            >
              {profile.user.displayName}
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg ">
              {profile.user.bio || m.profile_public_default_bio({ name: profile.user.displayName })}
            </p>

            <ProfileStatsGrid
              className="mt-6 lg:hidden"
              serviceCount={profile.offerings.length}
              startingPrice={startingPrice}
              formatLabels={formatLabels}
              cancellationPolicyHours={profile.user.cancellationPolicyHours}
            />

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center justify-center lg:justify-start">
              <PrimaryProfileAction
                hasClientToken={Boolean(clientToken)}
                hasOfferings={hasOfferings}
                onRequest={openGeneralRequest}
              />
            </div>

            {socialLinks.length > 0 ? (
              <div className="mt-8 flex flex-col items-center lg:items-start">
                <p className="text-xs font-semibold tracking-wide text-text-secondary uppercase">
                  {m.profile_public_socials_label()}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {socialLinks.map((socialLink) => (
                    <a
                      key={socialLink.key}
                      href={socialLink.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${socialLink.label}: ${socialLink.value}`}
                      className="flex h-11 min-w-11 items-center justify-center gap-3 rounded-full border border-input bg-background px-3 text-sm font-semibold text-foreground transition-colors hover:bg-background-secondary corner-superellipse/1.25"
                    >
                      <Icon icon={socialLink.icon} size={22} />
                      <span className="hidden sm:inline">{socialLink.value}</span>
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-40 px-6 sm:px-10">
        <section className="flex gap-1 md:gap-3 justify-center items-center flex-col md:flex-row">
          <HowStep
            icon={PackageIcon}
            title={m.profile_public_how_choose_title()}
            description={m.profile_public_how_choose_description()}
          />
          <div className="h-full flex items-center">
            <Icon
              icon={ArrowRight02Icon}
              size={30}
              className="text-text-tertiary rotate-90 md:rotate-0"
            />
          </div>
          <HowStep
            icon={SentIcon}
            title={m.profile_public_how_message_title()}
            description={m.profile_public_how_message_description()}
          />
          <div className="h-full flex items-center">
            <Icon
              icon={ArrowRight02Icon}
              size={30}
              className="text-text-tertiary rotate-90 md:rotate-0"
            />
          </div>
          <HowStep
            icon={ScreenAddToHome02Icon}
            title={m.profile_public_how_agree_title()}
            description={m.profile_public_how_agree_description()}
          />
        </section>

        <section id={SERVICES_SECTION_ID} className="">
          <div className="mb-6 flex flex-col justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-text-secondary text-center">
                {m.profile_public_services_eyebrow()}
              </p>
              <h2 className="mt-2 text-3xl leading-tight font-semibold text-foreground text-center sm:text-4xl">
                {m.profile_public_services_title()}
              </h2>
            </div>
          </div>

          {hasOfferings ? (
            <div className="flex mx-auto max-w-4xl flex-col gap-7">
              {profile.offerings.map((offering) => (
                <PublicOfferingCard
                  key={offering.id}
                  offering={offering}
                  featured={offering.isFeatured}
                  action={getOfferingAction({
                    offering,
                    publicSlug: profile.user.publicSlug,
                    clientToken,
                    featured: offering.isFeatured,
                    onRequest: openOfferingRequest
                  })}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-[32px] border border-dashed border-input bg-background-secondary px-6 py-10 text-center corner-superellipse/1.5">
              <h3 className="text-2xl font-semibold text-foreground">
                {m.profile_public_no_services_title()}
              </h3>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-text-secondary">
                {m.profile_public_no_services_description({ name: profile.user.displayName })}
              </p>
            </div>
          )}
        </section>

        {profile.testimonials.length > 0 ? (
          <ProfileTestimonialsSection testimonials={profile.testimonials} />
        ) : null}

        <ProfileFaqSection
          displayName={profile.user.displayName}
          cancellationPolicyHours={profile.user.cancellationPolicyHours}
        />

        <FinalProfileCTA
          displayName={profile.user.displayName}
          hasOfferings={hasOfferings}
          onRequest={openGeneralRequest}
        />

        <PublicOfferingRequestDialog
          publicSlug={profile.user.publicSlug}
          offering={requestOffering}
          isOpen={isRequestDialogOpen}
          onOpenChange={(isOpen) => {
            setIsRequestDialogOpen(isOpen);

            if (!isOpen) {
              setRequestOffering(null);
            }
          }}
        />
      </div>
    </div>
  );
}

function OwnProfileFloatingActions() {
  return (
    <div className="fixed right-4 top-4 z-40 flex items-center gap-2 sm:right-6 sm:top-6">
      <Button asChild variant="ghost" size="lg" className="bg-glass-background backdrop-blur-xl">
        <Link to={ROUTES.appointments.index} aria-label={m.common_go_home()}>
          <Icon icon={Home03Icon} size={18} />
          <span className="hidden sm:inline">{m.common_go_home()}</span>
        </Link>
      </Button>
      <Button asChild size="lg" className="">
        <Link to={ROUTES.settings.profile} aria-label={m.common_edit()}>
          <Icon icon={PencilEdit02Icon} size={18} />
          <span className="hidden sm:inline">{m.common_edit()}</span>
        </Link>
      </Button>
    </div>
  );
}

interface PrimaryProfileActionProps {
  hasClientToken: boolean;
  hasOfferings: boolean;
  onRequest: () => void;
}

function PrimaryProfileAction({
  hasClientToken,
  hasOfferings,
  onRequest
}: PrimaryProfileActionProps) {
  return (
    <>
      <Button asChild size="lg" className="w-full sm:w-auto px-10 py-6">
        <a href={`#${SERVICES_SECTION_ID}`}>
          {hasClientToken && hasOfferings
            ? m.profile_public_primary_client_checkout()
            : m.profile_public_view_services()}
        </a>
      </Button>

      {!hasClientToken ? (
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full px-10 py-6 sm:w-auto"
          onClick={onRequest}
        >
          {m.profile_public_primary_custom_link()}
        </Button>
      ) : null}
    </>
  );
}

interface ProfileStatProps {
  icon: IconSvgElement;
  label: string;
  value: string;
}

interface ProfileStatsGridProps {
  serviceCount: number;
  startingPrice: StartingPrice | null;
  formatLabels: string[];
  cancellationPolicyHours: number | null;
  className?: string;
}

function ProfileStatsGrid({
  serviceCount,
  startingPrice,
  formatLabels,
  cancellationPolicyHours,
  className
}: ProfileStatsGridProps) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", className)}>
      <ProfileStat
        icon={PackageIcon}
        label={m.profile_public_services_stat_label()}
        value={getServiceCountLabel(serviceCount)}
      />
      <ProfileStat
        icon={CoinsDollarIcon}
        label={m.profile_public_starting_price_label()}
        value={
          startingPrice === null
            ? m.profile_public_stats_not_ready()
            : m.profile_public_starting_price({
                price: formatPrice(startingPrice.price, startingPrice.currency)
              })
        }
      />
      <ProfileStat
        icon={UserGroupIcon}
        label={m.profile_public_formats_label()}
        value={
          formatLabels.length > 0 ? formatLabels.join(", ") : m.profile_public_stats_not_ready()
        }
      />
      <ProfileStat
        icon={Calendar03Icon}
        label={m.profile_public_policy_label()}
        value={getCancellationPolicyLabel(cancellationPolicyHours)}
      />
    </div>
  );
}

function ProfileStat({ icon, label, value }: ProfileStatProps) {
  return (
    <div className="rounded-[24px] px-4 py-4 corner-superellipse/1.25 bg-background-secondary">
      <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
        <Icon icon={icon} size={16} />
        {label}
      </div>
      <p className="mt-3 text-base leading-tight font-semibold text-primary">{value}</p>
    </div>
  );
}

function getCancellationPolicyLabel(hours: number | null): string {
  if (!hours || hours <= 0) {
    return m.profile_public_policy_not_set();
  }

  return m.profile_public_policy_short({ hours });
}

interface HowStepProps {
  icon: IconSvgElement;
  title: string;
  description: string;
}

function HowStep({ icon, title, description }: HowStepProps) {
  return (
    <article className="rounded-[28px] px-5 py-5 corner-superellipse/1.25 max-w-[360px]">
      <div className="flex size-14 items-center justify-center rounded-[20px] corner-superellipse/1.25 bg-background-secondary text-foreground">
        <Icon icon={icon} size={28} />
      </div>
      <h3 className="mt-5 text-lg font-semibold text-foreground">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p>
    </article>
  );
}

interface ProfileTestimonialsSectionProps {
  testimonials: TestimonialDto[];
}

function ProfileTestimonialsSection({ testimonials }: ProfileTestimonialsSectionProps) {
  const [showAll, setShowAll] = useState(false);
  const visibleTestimonials = showAll ? testimonials : testimonials.slice(0, 3);

  return (
    <section>
      <p className="text-center text-sm font-semibold text-text-secondary">
        {m.profile_public_testimonials_eyebrow()}
      </p>
      <h2 className="mt-2 text-center text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
        {m.profile_public_testimonials_title()}
      </h2>

      <div className="mx-auto mt-9 grid max-w-5xl gap-5 lg:grid-cols-3">
        {visibleTestimonials.map((testimonial) => (
          <article
            key={testimonial.id}
            className="flex flex-col rounded-[28px] bg-background-secondary p-6 corner-superellipse/1.5"
          >
            <p className="flex-1 text-base leading-7 text-foreground">
              &ldquo;{testimonial.content}&rdquo;
            </p>
            <p className="mt-6 text-sm font-semibold text-foreground">{testimonial.authorName}</p>
            {testimonial.contact ? (
              <p className="mt-1 text-sm text-text-secondary">{testimonial.contact}</p>
            ) : null}
          </article>
        ))}
      </div>

      {!showAll && testimonials.length > 3 ? (
        <div className="mt-8 flex justify-center">
          <Button type="button" variant="outline" size="lg" onClick={() => setShowAll(true)}>
            {m.profile_public_testimonials_show_all()}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

interface ProfileFaqSectionProps {
  displayName: string;
  cancellationPolicyHours: number | null;
}

function ProfileFaqSection({ displayName, cancellationPolicyHours }: ProfileFaqSectionProps) {
  const faqItems = [
    {
      question: m.profile_public_faq_formats_question(),
      answer: m.profile_public_faq_formats_answer()
    },
    {
      question: m.profile_public_faq_request_question(),
      answer: m.profile_public_faq_request_answer({ name: displayName })
    },
    {
      question: m.profile_public_faq_portal_question(),
      answer: m.profile_public_faq_portal_answer()
    },
    {
      question: m.profile_public_faq_policy_question(),
      answer:
        cancellationPolicyHours && cancellationPolicyHours > 0
          ? m.profile_public_faq_policy_answer({ hours: cancellationPolicyHours })
          : m.profile_public_faq_policy_answer_unset()
    }
  ];

  return (
    <section
      id={FAQ_SECTION_ID}
      className="grid scroll-mt-28 gap-9 lg:grid-cols-[minmax(250px,0.75fr)_minmax(0,1fr)] lg:gap-16"
    >
      <div>
        <p className="text-sm font-semibold text-text-secondary">
          {m.profile_public_nav_questions()}
        </p>
        <h2 className="mt-2 text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
          {m.profile_public_faq_title()}
        </h2>
        <p className="mt-4 text-base leading-7 text-text-secondary">
          {m.profile_public_faq_description()}
        </p>
      </div>

      <FAQAccordion items={faqItems} valuePrefix="public-profile-question" />
    </section>
  );
}

interface FinalProfileCTAProps {
  displayName: string;
  hasOfferings: boolean;
  onRequest: () => void;
}

function FinalProfileCTA({ displayName, hasOfferings, onRequest }: FinalProfileCTAProps) {
  return (
    <section className="rounded-[36px] bg-background-secondary px-6 py-12 text-center corner-superellipse/1.5 sm:px-10">
      <h2 className="text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
        {m.profile_public_final_title({ name: displayName })}
      </h2>
      <p className="mx-auto mt-4 max-w-lg text-base leading-7 text-text-secondary">
        {hasOfferings
          ? m.profile_public_final_description()
          : m.profile_public_final_description_empty()}
      </p>
      {hasOfferings ? (
        <Button type="button" size="lg" className="mt-8 px-10 py-6" onClick={onRequest}>
          {m.profile_public_primary_custom_link()}
        </Button>
      ) : null}
    </section>
  );
}

interface OfferingActionParams {
  offering: OfferingDto;
  publicSlug: string;
  clientToken?: string;
  featured: boolean;
  onRequest: (offering: OfferingDto) => void;
}

function getOfferingAction({
  offering,
  publicSlug,
  clientToken,
  featured,
  onRequest
}: OfferingActionParams) {
  if (clientToken) {
    return (
      <Button
        asChild
        variant={featured ? "accent-secondary" : "default"}
        size="lg"
        className="w-full sm:w-auto"
      >
        <Link
          to={ROUTES.profile.checkout}
          params={{ publicSlug, offeringId: String(offering.id) }}
          search={{ clientToken }}
        >
          {m.profile_public_service_action_checkout()}
          <Icon icon={ArrowRight01Icon} />
        </Link>
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant={featured ? "accent-secondary" : "default"}
      size="lg"
      className="w-full sm:w-auto"
      onClick={() => onRequest(offering)}
    >
      {m.profile_reserve()}
      <Icon icon={ArrowRight01Icon} />
    </Button>
  );
}

interface PublicOfferingRequestDialogProps {
  publicSlug: string;
  offering: OfferingDto | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

function PublicOfferingRequestDialog({
  publicSlug,
  offering,
  isOpen,
  onOpenChange
}: PublicOfferingRequestDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    formState: { errors, isValid },
    handleSubmit,
    register,
    reset
  } = useForm<PublicOfferingRequestFormValues>({
    resolver: zodResolver(publicOfferingRequestFormSchema),
    mode: "onChange",
    defaultValues: PUBLIC_OFFERING_REQUEST_DEFAULT_VALUES
  });
  const isSubmitDisabled = isSubmitting || !isValid;
  const contactError = errors.email?.message === "contact-required";
  const contactFields = [
    {
      name: "email",
      icon: Mail01Icon,
      label: m.common_email(),
      placeholder: m.payment_email_placeholder(),
      type: "email"
    },
    {
      name: "telegram",
      icon: TelegramIcon,
      label: m.social_telegram(),
      placeholder: m.social_placeholder_handle(),
      type: "text"
    },
    {
      name: "instagram",
      icon: InstagramIcon,
      label: m.social_instagram(),
      placeholder: m.social_placeholder_handle(),
      type: "text"
    },
    {
      name: "whatsapp",
      icon: WhatsappIcon,
      label: m.social_whatsapp(),
      placeholder: m.social_placeholder_phone(),
      type: "text"
    }
  ] satisfies Array<{
    name: "email" | "telegram" | "instagram" | "whatsapp";
    icon: IconSvgElement;
    label: string;
    placeholder: string;
    type: string;
  }>;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    reset({
      ...PUBLIC_OFFERING_REQUEST_DEFAULT_VALUES,
      avatar: generateRandomClientAvatar()
    });
  }, [isOpen, offering?.id, reset]);

  function handleDialogOpenChange(nextIsOpen: boolean): void {
    if (!nextIsOpen && !isSubmitting) {
      reset(PUBLIC_OFFERING_REQUEST_DEFAULT_VALUES);
    }

    onOpenChange(nextIsOpen);
  }

  async function handleRequestSubmit(values: PublicOfferingRequestFormValues): Promise<void> {
    setIsSubmitting(true);

    try {
      const payload = {
        name: values.name.trim(),
        email: normalizeNullableFormValue(values.email),
        telegram: normalizeNullableFormValue(values.telegram),
        instagram: normalizeNullableFormValue(values.instagram),
        whatsapp: normalizeNullableFormValue(values.whatsapp),
        avatar: values.avatar ?? generateRandomClientAvatar(),
        message: normalizeNullableFormValue(values.message)
      };

      if (offering) {
        await createPublicProfileOfferingRequest(publicSlug, offering.id, payload);
      } else {
        await createPublicProfileRequest(publicSlug, payload);
      }

      toast.success(m.profile_public_request_success());
      reset(PUBLIC_OFFERING_REQUEST_DEFAULT_VALUES);
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to submit public offering request", error);
      toast.error(m.profile_public_request_error());
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-2xl leading-tight text-popup-foreground">
            {m.profile_public_request_title()}
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-popup-text-muted">
            {offering
              ? m.profile_public_request_description({ offering: offering.title })
              : m.profile_public_request_general_description()}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleRequestSubmit)} className="space-y-5">
          <Input
            {...register("name")}
            label={m.common_name()}
            labelClassName="text-popup-foreground"
            aria-invalid={Boolean(errors.name)}
            placeholder={m.common_name_placeholder()}
            variant="dark"
          />

          <div>
            <p className="mb-3 text-sm font-semibold text-popup-foreground">
              {m.profile_public_request_contacts_title()}
              <span className="ml-1 font-medium text-popup-text-muted">
                {m.profile_public_request_contacts_requirement()}
              </span>
            </p>
            <TooltipProvider>
              <div className="grid gap-3 sm:grid-cols-2">
                {contactFields.map((field) => (
                  <div key={field.name} className="flex items-center gap-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span
                          aria-label={field.label}
                          className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-popup-muted text-popup-foreground"
                        >
                          <Icon icon={field.icon} size={18} />
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>{field.label}</TooltipContent>
                    </Tooltip>
                    <Input
                      {...register(field.name)}
                      type={field.type}
                      placeholder={field.placeholder}
                      aria-label={field.label}
                      aria-invalid={Boolean(errors[field.name])}
                      className="flex-1"
                      variant="dark"
                    />
                  </div>
                ))}
              </div>
            </TooltipProvider>

            {contactError ? (
              <p className="mt-2 text-sm font-medium text-destructive">
                {m.profile_public_request_contact_required()}
              </p>
            ) : null}
          </div>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-popup-foreground">
              {m.profile_public_request_message_label()}
            </span>
            <Textarea
              {...register("message")}
              aria-invalid={Boolean(errors.message)}
              placeholder={m.profile_public_request_message_placeholder()}
              className="min-h-32"
              variant="dark"
            />
          </label>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline-dark"
              disabled={isSubmitting}
              onClick={() => handleDialogOpenChange(false)}
            >
              {m.common_cancel()}
            </Button>
            <Button type="submit" variant="light" disabled={isSubmitDisabled}>
              {isSubmitting ? m.common_saving() : m.profile_public_request_submit()}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function normalizeNullableFormValue(value: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

interface StartingPrice {
  price: number;
  currency: Currency;
}

function getStartingPrice(offerings: OfferingDto[]): StartingPrice | null {
  const prices = offerings.flatMap((offering) => {
    if (
      offering.billingMode === OfferingBillingMode.Subscription &&
      offering.subscriptionPlans.length > 0
    ) {
      return offering.subscriptionPlans.map((plan) => ({
        price: plan.price,
        currency: offering.currency
      }));
    }

    return [{ price: offering.price, currency: offering.currency }];
  });

  return (
    prices.reduce<StartingPrice | null>(
      (lowest, current) => (lowest === null || current.price < lowest.price ? current : lowest),
      null
    ) ?? null
  );
}

function getFormatLabels(offerings: OfferingDto[]): string[] {
  const labels = new Set<string>();

  for (const offering of offerings) {
    labels.add(
      offering.type === OfferingType.Group
        ? m.lesson_types_type_group()
        : m.lesson_types_type_individual()
    );
  }

  return [...labels];
}

function getServiceCountLabel(count: number): string {
  return count === 1
    ? m.profile_public_services_count_one({ count })
    : m.profile_public_services_count_other({ count });
}
