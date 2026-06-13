import { getRouteApi, useNavigate } from "@tanstack/react-router";
import {
  Currency,
  LANGUAGE,
  type OfferingDto,
  type UserDto,
  type WorkingHourDto
} from "@verseup/core";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { deleteOffering, fetchMyOfferings } from "~/entities/offering";
import {
  completeOnboarding,
  fetchMyProfile,
  normalizePublicSlug,
  updateMyProfile
} from "~/entities/user";
import {
  AVATAR_ACCEPTED_TYPES,
  AVATAR_MAX_FILE_SIZE,
  createAvatarDataUrl
} from "~/entities/user/lib/avatar-image";
import { getSocialFields, normalizeOptionalString } from "~/entities/user/utils/user.utils";
import { useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { getResponseStatus } from "~/shared/lib/http-errors";
import { applyEntityLocale } from "~/shared/lib/i18n/entity-locale";
import { resolveTimeZone } from "~/shared/lib/time-zone";
import logger from "~/shared/lib/utils/logger";
import { DEFAULT_WORKING_HOURS, ONBOARDING_STEPS, type OnboardingStep } from "./constants";
import {
  clearOnboardingStorage,
  readStoredCompletedSteps,
  readStoredStep,
  writeStoredCompletedSteps,
  writeStoredStep
} from "./storage";
import type { SocialValues } from "./types";
import { getSocialValues, parseCancellationPolicyHours } from "./utils";

const protectedRouteApi = getRouteApi("/_protected");

export function useOnboardingPage() {
  const { authMe } = protectedRouteApi.useRouteContext();
  const navigate = useNavigate();
  const updateUser = useSessionStore((state) => state.updateUser);
  const socialFields = getSocialFields();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [currentStep, setCurrentStep] = useState<OnboardingStep>("referral");
  const [completedSteps, setCompletedSteps] = useState<Set<OnboardingStep>>(() => new Set());
  const [hasLoadedStepPreference, setHasLoadedStepPreference] = useState(false);
  const [profile, setProfile] = useState<UserDto | null>(authMe.user);
  const [offerings, setOfferings] = useState<OfferingDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOfferingDialogOpen, setIsOfferingDialogOpen] = useState(false);
  const [editingOffering, setEditingOffering] = useState<OfferingDto | null>(null);
  const [offeringToDelete, setOfferingToDelete] = useState<OfferingDto | null>(null);
  const [isDeletingOffering, setIsDeletingOffering] = useState(false);
  const [isDeleteBlockedDialogOpen, setIsDeleteBlockedDialogOpen] = useState(false);
  const [referralSource, setReferralSource] = useState(authMe.user.onboardingReferralSource ?? "");
  const [savedReferralSource, setSavedReferralSource] = useState(
    authMe.user.onboardingReferralSource ?? ""
  );
  const [isSavingReferralSource, setIsSavingReferralSource] = useState(false);
  const [profileDisplayName, setProfileDisplayName] = useState(authMe.user.displayName);
  const [profileBio, setProfileBio] = useState(authMe.user.bio ?? "");
  const [profilePublicSlug, setProfilePublicSlug] = useState(authMe.user.publicSlug);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(authMe.user.avatarUrl);
  const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [socialValues, setSocialValues] = useState<SocialValues>(() =>
    getSocialValues(authMe.user)
  );
  const [workingHours, setWorkingHours] = useState<WorkingHourDto[]>(
    authMe.user.workingHours.length > 0 ? authMe.user.workingHours : DEFAULT_WORKING_HOURS
  );
  const [savedWorkingHours, setSavedWorkingHours] = useState<WorkingHourDto[]>(
    authMe.user.workingHours
  );
  const [timeZone, setTimeZone] = useState(resolveTimeZone(authMe.user.timeZone));
  const [savedTimeZone, setSavedTimeZone] = useState(resolveTimeZone(authMe.user.timeZone));
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [paymentInstructions, setPaymentInstructions] = useState(
    authMe.user.paymentInstructions ?? ""
  );
  const [savedPaymentInstructions, setSavedPaymentInstructions] = useState(
    authMe.user.paymentInstructions ?? ""
  );
  const [cancellationPolicyHours, setCancellationPolicyHours] = useState(
    authMe.user.cancellationPolicyHours === null ? "" : String(authMe.user.cancellationPolicyHours)
  );
  const [savedCancellationPolicyHours, setSavedCancellationPolicyHours] = useState(
    authMe.user.cancellationPolicyHours === null ? "" : String(authMe.user.cancellationPolicyHours)
  );
  const [isSavingPayments, setIsSavingPayments] = useState(false);
  const [language, setLanguage] = useState<LANGUAGE>(authMe.user.language);
  const [isSavingLanguage, setIsSavingLanguage] = useState(false);
  const [currency, setCurrency] = useState<Currency>(authMe.user.currency);
  const [isSavingCurrency, setIsSavingCurrency] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const currentStepIndex = ONBOARDING_STEPS.indexOf(currentStep);
  const hasOfferings = offerings.length > 0;
  const hasSavedSchedule = savedWorkingHours.length > 0;
  const canSaveReferralSource = referralSource.trim().length > 0;
  const hasReferralSourceChanges = referralSource.trim() !== savedReferralSource.trim();
  const canSaveProfile =
    profileDisplayName.trim().length > 0 && profilePublicSlug.trim().length > 0;
  const hasScheduleChanges =
    JSON.stringify(workingHours) !== JSON.stringify(savedWorkingHours) ||
    timeZone !== savedTimeZone;
  const hasPaymentChanges = paymentInstructions.trim() !== savedPaymentInstructions.trim();
  const hasCancellationPolicyChanges =
    cancellationPolicyHours.trim() !== savedCancellationPolicyHours.trim();
  const hasReadySchedule = hasSavedSchedule && !hasScheduleChanges;
  const hasReadyPayments = !hasPaymentChanges;
  const hasReadyCancellationPolicy = !hasCancellationPolicyChanges;
  const requiredStepsCompleted = ONBOARDING_STEPS.slice(0, -1).every((step) =>
    completedSteps.has(step)
  );
  const canCompleteOnboarding =
    hasOfferings &&
    hasReadySchedule &&
    hasReadyPayments &&
    hasReadyCancellationPolicy &&
    requiredStepsCompleted;
  const progressValue = ((currentStepIndex + 1) / ONBOARDING_STEPS.length) * 100;

  useEffect(() => {
    let isMounted = true;

    async function loadOnboardingData() {
      try {
        const [initialProfile, nextOfferings] = await Promise.all([
          fetchMyProfile(),
          fetchMyOfferings()
        ]);
        let nextProfile = initialProfile;

        if (initialProfile.workingHours.length === 0) {
          try {
            nextProfile = await updateMyProfile({
              workingHours: DEFAULT_WORKING_HOURS
            });
          } catch (error) {
            logger.error(error);
          }
        }

        if (!isMounted) {
          return;
        }

        const nextTimeZone = resolveTimeZone(nextProfile.timeZone);
        const nextCancellationPolicyHours =
          nextProfile.cancellationPolicyHours === null
            ? ""
            : String(nextProfile.cancellationPolicyHours);
        const nextReferralSource = nextProfile.onboardingReferralSource ?? "";
        const nextPaymentInstructions = nextProfile.paymentInstructions ?? "";
        const nextSocialValues = getSocialValues(nextProfile);

        setProfile(nextProfile);
        setOfferings(nextOfferings);
        setReferralSource(nextReferralSource);
        setSavedReferralSource(nextReferralSource);
        setProfileDisplayName(nextProfile.displayName);
        setProfileBio(nextProfile.bio ?? "");
        setProfilePublicSlug(nextProfile.publicSlug);
        setProfileAvatarUrl(nextProfile.avatarUrl);
        setAvatarError(null);
        setSocialValues(nextSocialValues);
        setWorkingHours(
          nextProfile.workingHours.length > 0 ? nextProfile.workingHours : DEFAULT_WORKING_HOURS
        );
        setSavedWorkingHours(nextProfile.workingHours);
        setTimeZone(nextTimeZone);
        setSavedTimeZone(nextTimeZone);
        setPaymentInstructions(nextPaymentInstructions);
        setSavedPaymentInstructions(nextPaymentInstructions);
        setCancellationPolicyHours(nextCancellationPolicyHours);
        setSavedCancellationPolicyHours(nextCancellationPolicyHours);
        setLanguage(nextProfile.language);
        setCurrency(nextProfile.currency);
        updateUser(nextProfile);
      } catch (error) {
        logger.error(error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadOnboardingData();

    return () => {
      isMounted = false;
    };
  }, [updateUser]);

  useEffect(() => {
    if (isLoading || hasLoadedStepPreference) {
      return;
    }

    const storedCompletedSteps = readStoredCompletedSteps(authMe.user.id);
    const storedStep = readStoredStep(authMe.user.id);
    const nextStep =
      storedStep && canEnterStep(storedStep, storedCompletedSteps)
        ? storedStep
        : getFirstIncompleteStep(storedCompletedSteps);

    setCompletedSteps(storedCompletedSteps);
    setCurrentStep(nextStep);
    setHasLoadedStepPreference(true);
  }, [authMe.user.id, hasLoadedStepPreference, isLoading]);

  useEffect(() => {
    if (!hasLoadedStepPreference || typeof window === "undefined") {
      return;
    }

    writeStoredStep(authMe.user.id, currentStep);
  }, [authMe.user.id, currentStep, hasLoadedStepPreference]);

  function goToStep(step: OnboardingStep) {
    setCurrentStep(step);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function canEnterStep(step: OnboardingStep, completed = completedSteps): boolean {
    if (step === "referral") {
      return true;
    }

    if (step === "profile") {
      return completed.has("referral");
    }

    if (step === "services") {
      return completed.has("profile");
    }

    if (step === "schedule") {
      return hasOfferings && completed.has("services");
    }

    if (step === "payments") {
      return hasOfferings && hasReadySchedule && completed.has("schedule");
    }

    if (step === "cancellation") {
      return hasOfferings && hasReadySchedule && hasReadyPayments && completed.has("payments");
    }

    return (
      hasOfferings &&
      hasReadySchedule &&
      hasReadyPayments &&
      hasReadyCancellationPolicy &&
      completed.has("referral") &&
      completed.has("profile") &&
      completed.has("services") &&
      completed.has("schedule") &&
      completed.has("payments") &&
      completed.has("cancellation")
    );
  }

  function getFirstIncompleteStep(completed = completedSteps): OnboardingStep {
    for (const step of ONBOARDING_STEPS) {
      if (!completed.has(step) && canEnterStep(step, completed)) {
        return step;
      }
    }

    return canEnterStep("launch", completed) ? "launch" : "referral";
  }

  function goToNextStep() {
    const nextStep = ONBOARDING_STEPS[currentStepIndex + 1];

    if (nextStep) {
      goToStep(nextStep);
    }
  }

  function goToPreviousStep() {
    const previousStep = ONBOARDING_STEPS[currentStepIndex - 1];

    if (previousStep) {
      goToStep(previousStep);
    }
  }

  function markStepCompleted(step: OnboardingStep) {
    setCompletedSteps((currentSteps) => {
      const nextSteps = new Set(currentSteps);
      nextSteps.add(step);

      if (typeof window !== "undefined") {
        writeStoredCompletedSteps(authMe.user.id, nextSteps);
      }

      return nextSteps;
    });
  }

  function completeCurrentStepAndGoNext() {
    markStepCompleted(currentStep);
    goToNextStep();
  }

  async function handleReferralContinue() {
    if (isSavingReferralSource || !canSaveReferralSource) {
      return;
    }

    if (!hasReferralSourceChanges) {
      markStepCompleted("referral");
      goToNextStep();
      return;
    }

    setIsSavingReferralSource(true);

    try {
      const updatedProfile = await updateMyProfile({
        onboardingReferralSource: normalizeOptionalString(referralSource)
      });
      const nextReferralSource = updatedProfile.onboardingReferralSource ?? "";

      setProfile(updatedProfile);
      setReferralSource(nextReferralSource);
      setSavedReferralSource(nextReferralSource);
      updateUser(updatedProfile);
      markStepCompleted("referral");
      goToNextStep();
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSavingReferralSource(false);
    }
  }

  async function handleAvatarFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";

    if (!file) {
      return;
    }

    if (!AVATAR_ACCEPTED_TYPES.has(file.type)) {
      setAvatarError(m.profile_photo_invalid_type());
      return;
    }

    if (file.size > AVATAR_MAX_FILE_SIZE) {
      setAvatarError(m.profile_photo_too_large());
      return;
    }

    setIsProcessingAvatar(true);
    setAvatarError(null);

    try {
      const nextAvatarUrl = await createAvatarDataUrl(file);
      setProfileAvatarUrl(nextAvatarUrl);
    } catch (error) {
      console.error("Failed to prepare avatar image", error);
      setAvatarError(m.profile_photo_upload_failed());
    } finally {
      setIsProcessingAvatar(false);
    }
  }

  function handleAvatarDelete() {
    setAvatarError(null);
    setProfileAvatarUrl(null);
  }

  async function handleProfileContinue() {
    if (isSavingProfile || isProcessingAvatar || !canSaveProfile) {
      return;
    }

    setIsSavingProfile(true);

    try {
      const updatedProfile = await updateMyProfile({
        displayName: profileDisplayName.trim(),
        bio: profileBio.trim() || null,
        publicSlug: normalizePublicSlug(profilePublicSlug),
        avatarUrl: profileAvatarUrl,
        telegram: normalizeOptionalString(socialValues.telegram),
        instagram: normalizeOptionalString(socialValues.instagram),
        tiktok: normalizeOptionalString(socialValues.tiktok),
        whatsapp: normalizeOptionalString(socialValues.whatsapp),
        threads: normalizeOptionalString(socialValues.threads)
      });
      const nextSocialValues = getSocialValues(updatedProfile);

      setProfile(updatedProfile);
      setProfileDisplayName(updatedProfile.displayName);
      setProfileBio(updatedProfile.bio ?? "");
      setProfilePublicSlug(updatedProfile.publicSlug);
      setProfileAvatarUrl(updatedProfile.avatarUrl);
      setAvatarError(null);
      setSocialValues(nextSocialValues);
      updateUser(updatedProfile);
      markStepCompleted("profile");
      goToNextStep();
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSavingProfile(false);
    }
  }

  function handleSocialValueChange(key: keyof SocialValues, value: string) {
    setSocialValues((currentValues) => ({
      ...currentValues,
      [key]: value
    }));
  }

  async function handleLanguageChange(nextLanguage: LANGUAGE) {
    if (nextLanguage === language || isSavingLanguage) {
      return;
    }

    const previousLanguage = language;
    setLanguage(nextLanguage);
    setIsSavingLanguage(true);

    try {
      const updatedProfile = await updateMyProfile({ language: nextLanguage });

      setProfile(updatedProfile);
      setLanguage(updatedProfile.language);
      updateUser(updatedProfile);
      applyEntityLocale(updatedProfile.language);
      logger.success(m.client_page_settings_saved());
    } catch (error) {
      setLanguage(previousLanguage);
      logger.error(error);
    } finally {
      setIsSavingLanguage(false);
    }
  }

  async function handleCurrencyChange(nextCurrency: Currency) {
    if (nextCurrency === currency || isSavingCurrency) {
      return;
    }

    const previousCurrency = currency;
    setCurrency(nextCurrency);
    setIsSavingCurrency(true);

    try {
      const updatedProfile = await updateMyProfile({ currency: nextCurrency });

      setProfile(updatedProfile);
      setCurrency(updatedProfile.currency);
      updateUser(updatedProfile);
      logger.success(m.client_page_settings_saved());
    } catch (error) {
      setCurrency(previousCurrency);
      logger.error(error);
    } finally {
      setIsSavingCurrency(false);
    }
  }

  function handleOfferingDialogOpenChange(isOpen: boolean) {
    setIsOfferingDialogOpen(isOpen);

    if (!isOpen) {
      setEditingOffering(null);
    }
  }

  function handleCreateOffering() {
    setEditingOffering(null);
    setIsOfferingDialogOpen(true);
  }

  function handleEditOffering(offering: OfferingDto) {
    setEditingOffering(offering);
    setIsOfferingDialogOpen(true);
  }

  function handleOfferingSaved(savedOffering: OfferingDto, action: "created" | "updated") {
    if (action === "updated") {
      setOfferings((currentOfferings) =>
        currentOfferings.map((offering) =>
          offering.id === savedOffering.id ? savedOffering : offering
        )
      );
      return;
    }

    setOfferings((currentOfferings) => [...currentOfferings, savedOffering]);
  }

  function handleDeleteOfferingRequest(offering: OfferingDto) {
    setOfferingToDelete(offering);
  }

  function handleDeleteOfferingConfirmOpenChange(isOpen: boolean) {
    if (!isOpen) {
      setOfferingToDelete(null);
    }
  }

  async function handleDeleteOfferingConfirm() {
    if (!offeringToDelete || isDeletingOffering) {
      return;
    }

    setIsDeletingOffering(true);

    try {
      await deleteOffering(offeringToDelete.id);
      setOfferings((currentOfferings) =>
        currentOfferings.filter((offering) => offering.id !== offeringToDelete.id)
      );
    } catch (error) {
      if (getResponseStatus(error) === 409) {
        setIsDeleteBlockedDialogOpen(true);
        return;
      }

      logger.error(error);
    } finally {
      setIsDeletingOffering(false);
      setOfferingToDelete(null);
    }
  }

  async function saveScheduleIfNeeded(): Promise<boolean> {
    if (isSavingSchedule) {
      return false;
    }

    if (!hasScheduleChanges && hasSavedSchedule) {
      return true;
    }

    setIsSavingSchedule(true);

    try {
      const updatedProfile = await updateMyProfile({
        timeZone,
        workingHours
      });
      const updatedTimeZone = resolveTimeZone(updatedProfile.timeZone);

      setProfile(updatedProfile);
      setWorkingHours(updatedProfile.workingHours);
      setSavedWorkingHours(updatedProfile.workingHours);
      setTimeZone(updatedTimeZone);
      setSavedTimeZone(updatedTimeZone);
      updateUser(updatedProfile);
      logger.success(m.settings_working_hours_saved());
      return true;
    } catch (error) {
      logger.error(error);
      return false;
    } finally {
      setIsSavingSchedule(false);
    }
  }

  async function handleScheduleContinue() {
    const wasSaved = await saveScheduleIfNeeded();

    if (wasSaved) {
      markStepCompleted("schedule");
      goToNextStep();
    }
  }

  async function savePaymentsIfNeeded(): Promise<boolean> {
    if (isSavingPayments) {
      return false;
    }

    if (!hasPaymentChanges) {
      return true;
    }

    setIsSavingPayments(true);

    try {
      const updatedProfile = await updateMyProfile({
        paymentInstructions: paymentInstructions.trim() || null
      });
      const updatedPaymentInstructions = updatedProfile.paymentInstructions ?? "";

      setProfile(updatedProfile);
      setPaymentInstructions(updatedPaymentInstructions);
      setSavedPaymentInstructions(updatedPaymentInstructions);
      updateUser(updatedProfile);
      logger.success(m.onboarding_payments_saved());
      return true;
    } catch (error) {
      logger.error(error);
      return false;
    } finally {
      setIsSavingPayments(false);
    }
  }

  async function handlePaymentsContinue() {
    const wasSaved = await savePaymentsIfNeeded();

    if (wasSaved) {
      markStepCompleted("payments");
      goToNextStep();
    }
  }

  async function saveCancellationPolicyIfNeeded(): Promise<boolean> {
    if (isSavingPayments) {
      return false;
    }

    if (!hasCancellationPolicyChanges) {
      return true;
    }

    setIsSavingPayments(true);

    try {
      const updatedProfile = await updateMyProfile({
        cancellationPolicyHours: parseCancellationPolicyHours(cancellationPolicyHours)
      });
      const updatedCancellationPolicyHours =
        updatedProfile.cancellationPolicyHours === null
          ? ""
          : String(updatedProfile.cancellationPolicyHours);

      setProfile(updatedProfile);
      setCancellationPolicyHours(updatedCancellationPolicyHours);
      setSavedCancellationPolicyHours(updatedCancellationPolicyHours);
      updateUser(updatedProfile);
      logger.success(m.settings_cancellation_policy_saved());
      return true;
    } catch (error) {
      logger.error(error);
      return false;
    } finally {
      setIsSavingPayments(false);
    }
  }

  async function handleCancellationPolicyContinue() {
    const wasSaved = await saveCancellationPolicyIfNeeded();

    if (wasSaved) {
      markStepCompleted("cancellation");
      goToNextStep();
    }
  }

  async function handleComplete() {
    if (isCompleting) {
      return;
    }

    setIsCompleting(true);

    try {
      const updatedUser = await completeOnboarding();
      updateUser(updatedUser);
      applyEntityLocale(updatedUser.language);
      if (typeof window !== "undefined") {
        clearOnboardingStorage(updatedUser.id);
      }
      await navigate({ to: ROUTES.appointments.index, replace: true });
    } catch (error) {
      logger.error(error);
    } finally {
      setIsCompleting(false);
    }
  }

  return {
    currentStep,
    currentStepIndex,
    progressValue,
    isLoading,
    profile,
    header: {
      language,
      isSavingLanguage,
      onLanguageChange: handleLanguageChange
    },
    progress: {
      currentStepIndex,
      progressValue,
      onBack: goToPreviousStep
    },
    referralStep: {
      referralSource,
      isSavingReferralSource,
      canSaveReferralSource,
      onReferralSourceChange: setReferralSource,
      onContinue: handleReferralContinue
    },
    profileStep: {
      profileDisplayName,
      profileBio,
      profilePublicSlug,
      profileAvatarUrl,
      socialFields,
      socialValues,
      avatarInputRef,
      avatarError,
      isProcessingAvatar,
      isSavingProfile,
      canSaveProfile,
      onAvatarFileChange: handleAvatarFileChange,
      onAvatarDelete: handleAvatarDelete,
      onDisplayNameChange: setProfileDisplayName,
      onBioChange: setProfileBio,
      onPublicSlugChange: setProfilePublicSlug,
      onSocialValueChange: handleSocialValueChange,
      onContinue: handleProfileContinue
    },
    servicesStep: {
      offerings,
      hasOfferings,
      currency,
      isSavingCurrency,
      onCurrencyChange: handleCurrencyChange,
      isOfferingDialogOpen,
      editingOffering,
      offeringToDelete,
      isDeletingOffering,
      isDeleteBlockedDialogOpen,
      onOfferingDialogOpenChange: handleOfferingDialogOpenChange,
      onCreateOffering: handleCreateOffering,
      onEditOffering: handleEditOffering,
      onOfferingSaved: handleOfferingSaved,
      onDeleteOfferingRequest: handleDeleteOfferingRequest,
      onDeleteOfferingConfirmOpenChange: handleDeleteOfferingConfirmOpenChange,
      onDeleteOfferingConfirm: handleDeleteOfferingConfirm,
      onDeleteBlockedDialogOpenChange: setIsDeleteBlockedDialogOpen,
      onContinue: completeCurrentStepAndGoNext
    },
    scheduleStep: {
      workingHours,
      timeZone,
      isSavingSchedule,
      onWorkingHoursChange: setWorkingHours,
      onTimeZoneChange: setTimeZone,
      onContinue: handleScheduleContinue
    },
    paymentsStep: {
      paymentInstructions,
      isSavingPayments,
      onPaymentInstructionsChange: setPaymentInstructions,
      onContinue: handlePaymentsContinue
    },
    cancellationStep: {
      cancellationPolicyHours,
      isSavingPayments,
      onCancellationPolicyHoursChange: setCancellationPolicyHours,
      onContinue: handleCancellationPolicyContinue
    },
    launchStep: {
      canCompleteOnboarding,
      isCompleting,
      onComplete: handleComplete
    }
  };
}
