import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import type { BankPaymentDetails } from "~/features/payment";
import { m } from "~/paraglide/messages";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";

interface CheckoutDetailsProps {
  paymentLinks: string[];
  paymentInstructionsText: string | null;
  bankDetails: BankPaymentDetails | null;
}

export function CheckoutDetails({
  paymentLinks,
  paymentInstructionsText,
  bankDetails
}: CheckoutDetailsProps) {
  const hasBankDetails = bankDetails !== null;

  return (
    <section className="space-y-6 rounded-3xl border border-input bg-background p-6 sm:p-8">
      <div>
        <h3 className="text-2xl font-semibold text-foreground">{m.payment_details_title()}</h3>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-text-secondary">
          {m.payment_details_description()}
        </p>
      </div>

      {paymentLinks.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-foreground">{m.payment_links_title()}</h4>
          <div className="mt-3 flex flex-col gap-3">
            {paymentLinks.map((paymentLink) => (
              <a
                key={paymentLink}
                href={paymentLink}
                target="_blank"
                rel="noreferrer"
                className="block rounded-2xl bg-accent-secondary-color/9 px-4 py-3 text-base font-medium break-all text-accent-secondary-color transition-colors hover:underline hover:text-accent-secondary-color/80"
              >
                {paymentLink}
              </a>
            ))}
          </div>
        </div>
      )}

      {hasBankDetails ? <BankDetailsCard bankDetails={bankDetails} /> : null}

      {paymentInstructionsText && (
        <div>
          <h4 className="text-sm font-semibold text-foreground">
            {m.payment_instructions_title()}
          </h4>
          <div className="mt-3 rounded-2xl border border-input bg-background-secondary px-4 py-4 text-sm leading-6 whitespace-pre-line text-foreground">
            {paymentInstructionsText}
          </div>
        </div>
      )}

      {paymentLinks.length === 0 && !paymentInstructionsText && !hasBankDetails && (
        <p className="rounded-2xl border border-dashed border-input px-4 py-4 text-sm leading-6 text-text-secondary">
          {m.payment_missing_instructions()}
        </p>
      )}
    </section>
  );
}

function BankDetailsCard({ bankDetails }: { bankDetails: BankPaymentDetails }) {
  const [copiedKey, setCopiedKey] = useState<keyof BankPaymentDetails | null>(null);
  const rows = [
    {
      key: "recipientName" as const,
      label: m.payment_bank_recipient_name_label(),
      value: bankDetails.recipientName.trim()
    },
    {
      key: "taxId" as const,
      label: m.payment_bank_tax_id_label(),
      value: bankDetails.taxId.trim()
    },
    {
      key: "iban" as const,
      label: m.payment_bank_iban_label(),
      value: bankDetails.iban.trim()
    },
    {
      key: "purpose" as const,
      label: m.payment_bank_purpose_label(),
      value: bankDetails.purpose.trim()
    }
  ].filter((row) => row.value.length > 0);

  async function handleCopy(key: keyof BankPaymentDetails, value: string) {
    try {
      await window.navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch (error) {
      logger.error(error);
      logger.error(m.payment_copy_failed());
    }
  }

  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="rounded-[28px] border border-input bg-background-secondary px-5 py-5 sm:px-7">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 border-t border-dashed border-input" />
        <h4 className="text-center text-lg font-semibold text-foreground">
          {m.payment_bank_details_title()}
        </h4>
        <span className="h-px flex-1 border-t border-dashed border-input" />
      </div>

      <div className="mt-6 space-y-5">
        {rows.map((row) => (
          <div key={row.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-text-secondary">{row.label}</p>
              <p className="mt-1 break-words text-xl leading-snug font-semibold text-foreground sm:text-2xl">
                {row.value}
              </p>
            </div>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="mt-6 text-foreground"
              aria-label={m.payment_copy_field({ field: row.label })}
              onClick={() => {
                void handleCopy(row.key, row.value);
              }}
            >
              <Icon icon={copiedKey === row.key ? Tick02Icon : Copy01Icon} size={20} />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
