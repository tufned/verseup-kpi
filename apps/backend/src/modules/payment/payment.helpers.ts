import { PaymentProvider } from "@verseup/core";
export { parsePackageValues } from "@verseup/core";

const URL_MATCHER = /https?:\/\/[^\s]+/g;
const URL_TRAILING_PUNCTUATION = /[),.!?;:]+$/;

export function extractUrls(value: string): string[] {
  return [
    ...new Set(
      (value.match(URL_MATCHER) ?? []).map((item) => item.replace(URL_TRAILING_PUNCTUATION, ""))
    )
  ];
}

export function inferPaymentProvider(paymentInstructions: string | null): PaymentProvider {
  if (!paymentInstructions) {
    return PaymentProvider.Manual;
  }

  const urls = extractUrls(paymentInstructions);

  for (const rawUrl of urls) {
    try {
      const host = new URL(rawUrl).hostname.toLowerCase();

      if (host.includes("stripe.com")) {
        return PaymentProvider.Stripe;
      }

      if (host.includes("wayforpay") || host.includes("way4pay")) {
        return PaymentProvider.Way4pay;
      }
    } catch {
      continue;
    }
  }

  return PaymentProvider.Manual;
}
