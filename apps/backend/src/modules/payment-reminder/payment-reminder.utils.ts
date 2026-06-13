import { LANGUAGE, OfferingBillingMode, TransactionStatus } from "@verseup/core";
import { toPublicTokenSlug } from "../../common/utils/generate-public-token";

export interface PaymentReminderCandidate {
  id: number;
  balance: number;
  isActive: boolean;
  paymentReminderSentAt: Date | null;
  customPaymentInstructions: string | null;
  staff: {
    name: string;
  } | null;
  client: {
    id: number;
    name: string;
    email: string | null;
    clientIdentityId: number | null;
    language: string;
    publicToken: string;
  };
  offering: {
    id: number;
    title: string;
    billingMode: string;
    isActive: boolean;
    deletedAt: Date | null;
    user: {
      email: string;
      displayName: string;
      publicSlug: string;
      paymentInstructions: string | null;
    };
  };
  paymentTransactions: Array<{
    id: number;
    status: string;
  }>;
}

export interface PaymentReminderEmailItem {
  clientOfferingId: number;
  offeringTitle: string;
  billingMode: OfferingBillingMode;
  balance: number;
  checkoutUrl: string;
}

export interface PaymentReminderEmailGroup {
  clientId: number;
  clientName: string;
  clientEmail: string;
  language: LANGUAGE;
  tutorName: string;
  tutorEmail: string;
  items: PaymentReminderEmailItem[];
}

function isLowBalance(candidate: PaymentReminderCandidate): boolean {
  return candidate.offering.billingMode === OfferingBillingMode.Subscription
    ? candidate.balance <= 3
    : candidate.balance <= 0;
}

function resolvePaymentInstructions(candidate: PaymentReminderCandidate): string | null {
  return (
    candidate.customPaymentInstructions?.trim() ||
    candidate.offering.user.paymentInstructions?.trim() ||
    null
  );
}

export function isPaymentReminderCandidateEligible(candidate: PaymentReminderCandidate): boolean {
  return (
    candidate.isActive &&
    isLowBalance(candidate) &&
    candidate.paymentReminderSentAt === null &&
    candidate.client.email !== null &&
    candidate.client.clientIdentityId !== null &&
    candidate.offering.isActive &&
    candidate.offering.deletedAt === null &&
    Boolean(resolvePaymentInstructions(candidate)) &&
    candidate.paymentTransactions.every(
      (transaction) => transaction.status !== TransactionStatus.Pending
    )
  );
}

export function buildCheckoutUrl(
  frontendUrl: string,
  publicSlug: string,
  offeringId: number,
  publicToken: string
): string {
  const path = `/${encodeURIComponent(publicSlug)}/${encodeURIComponent(String(offeringId))}/checkout`;
  const url = new URL(path, frontendUrl);
  url.searchParams.set("clientToken", publicToken);

  return url.toString();
}

export function groupPaymentReminderCandidates(
  candidates: PaymentReminderCandidate[],
  frontendUrl: string
): PaymentReminderEmailGroup[] {
  const groups = new Map<string, PaymentReminderEmailGroup>();

  for (const candidate of candidates.filter(isPaymentReminderCandidateEligible)) {
    const clientEmail = candidate.client.email;

    if (!clientEmail) {
      continue;
    }

    // Show the assigned staff member's name to the client when one is set,
    // otherwise fall back to the account owner's display name.
    const tutorName = candidate.staff?.name ?? candidate.offering.user.displayName;
    const groupKey = `${candidate.client.id}:${tutorName}`;
    const existingGroup = groups.get(groupKey);
    const group =
      existingGroup ??
      ({
        clientId: candidate.client.id,
        clientName: candidate.client.name,
        clientEmail,
        language: candidate.client.language === LANGUAGE.EN ? LANGUAGE.EN : LANGUAGE.UK,
        tutorName,
        tutorEmail: candidate.offering.user.email,
        items: []
      } satisfies PaymentReminderEmailGroup);

    group.items.push({
      clientOfferingId: candidate.id,
      offeringTitle: candidate.offering.title,
      billingMode: candidate.offering.billingMode as OfferingBillingMode,
      balance: candidate.balance,
      checkoutUrl: buildCheckoutUrl(
        frontendUrl,
        candidate.offering.user.publicSlug,
        candidate.offering.id,
        toPublicTokenSlug(candidate.client.publicToken)
      )
    });

    groups.set(groupKey, group);
  }

  return [...groups.values()];
}
