const URL_MATCHER = /https?:\/\/[^\s]+/g;
const URL_TRAILING_PUNCTUATION = /[),.!?;:]+$/;
const STRUCTURED_PAYMENT_DETAILS_PREFIX = "verseup:payment-details:v1:";

export interface BankPaymentDetails {
  recipientName: string;
  taxId: string;
  iban: string;
  purpose: string;
}

export type PaymentInstructionsEditorMode = "link" | "bank";

export type PaymentInstructionsEditorValue =
  | {
      mode: "link";
      linkText: string;
      bankDetails?: BankPaymentDetails;
    }
  | {
      mode: "bank";
      linkText?: string;
      bankDetails: BankPaymentDetails;
    };

export interface ParsedPaymentInstructions {
  links: string[];
  text: string | null;
  bankDetails: BankPaymentDetails | null;
}

export const EMPTY_BANK_PAYMENT_DETAILS: BankPaymentDetails = {
  recipientName: "",
  taxId: "",
  iban: "",
  purpose: ""
};

function sanitizeUrl(url: string): string {
  return url.replace(URL_TRAILING_PUNCTUATION, "");
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function normalizeBankPaymentDetails(value: Partial<BankPaymentDetails>): BankPaymentDetails {
  return {
    recipientName: value.recipientName ?? "",
    taxId: value.taxId ?? "",
    iban: value.iban ?? "",
    purpose: value.purpose ?? ""
  };
}

export function hasBankPaymentDetails(details: BankPaymentDetails): boolean {
  return Object.values(details).some((item) => item.trim().length > 0);
}

function parseStructuredPaymentDetails(value: string): BankPaymentDetails | null {
  const trimmedValue = value.trim();

  if (!trimmedValue.startsWith(STRUCTURED_PAYMENT_DETAILS_PREFIX)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      trimmedValue.slice(STRUCTURED_PAYMENT_DETAILS_PREFIX.length)
    ) as unknown;

    if (!payload || typeof payload !== "object") {
      return null;
    }

    const record = payload as Record<string, unknown>;
    const details =
      record.details && typeof record.details === "object"
        ? (record.details as Record<string, unknown>)
        : record;

    if (record.type !== "bank") {
      return null;
    }

    return normalizeBankPaymentDetails({
      recipientName: readString(details.recipientName),
      taxId: readString(details.taxId),
      iban: readString(details.iban),
      purpose: readString(details.purpose)
    });
  } catch {
    return null;
  }
}

export function deserializePaymentInstructionsEditorValue(
  rawValue: string | null | undefined
): PaymentInstructionsEditorValue {
  const value = rawValue ?? "";
  const bankDetails = parseStructuredPaymentDetails(value);

  if (bankDetails) {
    return {
      mode: "bank",
      bankDetails
    };
  }

  return {
    mode: "link",
    linkText: value,
    bankDetails: EMPTY_BANK_PAYMENT_DETAILS
  };
}

export function serializePaymentInstructionsEditorValue(
  value: PaymentInstructionsEditorValue
): string {
  if (value.mode === "link") {
    return value.linkText ?? "";
  }

  const bankDetails = normalizeBankPaymentDetails(value.bankDetails);

  if (!hasBankPaymentDetails(bankDetails)) {
    return "";
  }

  return `${STRUCTURED_PAYMENT_DETAILS_PREFIX}${JSON.stringify({
    type: "bank",
    details: bankDetails
  })}`;
}

export function parsePaymentInstructions(
  rawValue: string | null | undefined
): ParsedPaymentInstructions {
  const value = rawValue?.trim();

  if (!value) {
    return {
      links: [],
      text: null,
      bankDetails: null
    };
  }

  const bankDetails = parseStructuredPaymentDetails(value);

  if (bankDetails && hasBankPaymentDetails(bankDetails)) {
    return {
      links: [],
      text: null,
      bankDetails
    };
  }

  const matches = value.match(URL_MATCHER) ?? [];
  const links = [...new Set(matches.map((match) => sanitizeUrl(match)))];

  if (matches.length === 0) {
    return {
      links,
      text: value,
      bankDetails: null
    };
  }

  const text = matches
    .reduce((result, match) => result.replace(match, " "), value)
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

  return {
    links,
    text: text || null,
    bankDetails: null
  };
}
