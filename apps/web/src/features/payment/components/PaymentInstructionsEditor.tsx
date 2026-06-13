import { CoinsDollarIcon, Link04Icon, Payment02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { Textarea } from "~/shared/ui/components/textarea";
import {
  deserializePaymentInstructionsEditorValue,
  EMPTY_BANK_PAYMENT_DETAILS,
  serializePaymentInstructionsEditorValue,
  type BankPaymentDetails,
  type PaymentInstructionsEditorMode
} from "../utils/payment-instructions";

interface PaymentInstructionsEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  idPrefix: string;
  variant?: "default" | "dark";
  linkPlaceholder?: string;
  linkHint?: string;
}

const BANK_DETAIL_FIELDS: Array<{
  key: keyof BankPaymentDetails;
  label: () => string;
  placeholder: () => string;
}> = [
  {
    key: "recipientName",
    label: m.payment_bank_recipient_name_label,
    placeholder: m.payment_bank_recipient_name_placeholder
  },
  {
    key: "taxId",
    label: m.payment_bank_tax_id_label,
    placeholder: m.payment_bank_tax_id_placeholder
  },
  {
    key: "iban",
    label: m.payment_bank_iban_label,
    placeholder: m.payment_bank_iban_placeholder
  },
  {
    key: "purpose",
    label: m.payment_bank_purpose_label,
    placeholder: m.payment_bank_purpose_placeholder
  }
];

export function PaymentInstructionsEditor({
  value,
  onChange,
  idPrefix,
  variant = "default",
  linkPlaceholder = m.settings_payment_instructions_placeholder(),
  linkHint = m.settings_payment_instructions_link_hint()
}: PaymentInstructionsEditorProps) {
  const editorValue = useMemo(() => deserializePaymentInstructionsEditorValue(value), [value]);
  const [mode, setMode] = useState<PaymentInstructionsEditorMode>(editorValue.mode);
  const lastOwnChangeRef = useRef(value);
  const bankDetails =
    editorValue.mode === "bank" ? editorValue.bankDetails : EMPTY_BANK_PAYMENT_DETAILS;
  const isDark = variant === "dark";

  useEffect(() => {
    if (value !== lastOwnChangeRef.current) {
      setMode(editorValue.mode);
      lastOwnChangeRef.current = value;
    }
  }, [editorValue.mode, value]);

  function emitChange(nextValue: string) {
    lastOwnChangeRef.current = nextValue;
    onChange(nextValue);
  }

  function handleModeChange(nextMode: string) {
    const nextEditorMode = nextMode as PaymentInstructionsEditorMode;

    if (nextEditorMode === mode) {
      return;
    }

    setMode(nextEditorMode);
    emitChange(
      serializePaymentInstructionsEditorValue(
        nextEditorMode === "bank"
          ? {
              mode: "bank",
              bankDetails
            }
          : {
              mode: "link",
              linkText: ""
            }
      )
    );
  }

  function handleLinkTextChange(nextLinkText: string) {
    setMode("link");
    emitChange(
      serializePaymentInstructionsEditorValue({
        mode: "link",
        linkText: nextLinkText
      })
    );
  }

  function handleBankDetailChange(key: keyof BankPaymentDetails, nextValue: string) {
    setMode("bank");
    emitChange(
      serializePaymentInstructionsEditorValue({
        mode: "bank",
        bankDetails: {
          ...bankDetails,
          [key]: nextValue
        }
      })
    );
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        className={cn(
          "grid w-full grid-cols-2 rounded-[18px] bg-background-secondary p-1",
          isDark && "bg-popup-muted/70 text-popup-text-muted"
        )}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "bank"}
          onClick={() => handleModeChange("bank")}
          className={cn(
            "flex min-h-10 min-w-0 items-center justify-center gap-2 rounded-[14px] px-3 text-sm font-semibold leading-tight transition-colors",
            mode === "bank"
              ? "bg-background text-foreground shadow-xs"
              : "text-text-secondary hover:text-foreground",
            isDark &&
              (mode === "bank"
                ? "bg-white text-black"
                : "text-popup-text-muted hover:text-popup-foreground")
          )}
        >
          <Icon icon={CoinsDollarIcon} size={16} />
          <span className="truncate">{m.settings_payment_instructions_kind_bank()}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "link"}
          onClick={() => handleModeChange("link")}
          className={cn(
            "flex min-h-10 min-w-0 items-center justify-center gap-2 rounded-[14px] px-3 text-sm font-semibold leading-tight transition-colors",
            mode === "link"
              ? "bg-background text-foreground shadow-xs"
              : "text-text-secondary hover:text-foreground",
            isDark &&
              (mode === "link"
                ? "bg-white text-black"
                : "text-popup-text-muted hover:text-popup-foreground")
          )}
        >
          <Icon icon={Link04Icon} size={16} />
          <span className="truncate">{m.settings_payment_instructions_kind_link()}</span>
        </button>
      </div>

      {mode === "bank" ? (
        <div
          className={cn(
            "rounded-[22px] border border-input bg-background-secondary p-4",
            isDark && "border-transparent bg-popup-muted/70"
          )}
        >
          <div
            className={cn(
              "mb-4 flex items-center gap-2 text-sm font-semibold text-foreground",
              isDark && "text-popup-foreground"
            )}
          >
            <Icon icon={Payment02Icon} size={17} />
            {m.payment_bank_details_title()}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {BANK_DETAIL_FIELDS.map((field) => (
              <Input
                key={field.key}
                id={`${idPrefix}-${field.key}`}
                label={field.label()}
                labelClassName={isDark ? "text-popup-foreground" : undefined}
                value={bankDetails[field.key]}
                onChange={(event) => handleBankDetailChange(field.key, event.target.value)}
                placeholder={field.placeholder()}
                variant={variant}
                className={field.key === "iban" || field.key === "purpose" ? "sm:col-span-2" : ""}
                containerClassName={
                  field.key === "iban" || field.key === "purpose" ? "sm:col-span-2" : ""
                }
              />
            ))}
          </div>
        </div>
      ) : (
        <div>
          <Textarea
            id={`${idPrefix}-link`}
            maxLength={10_000}
            placeholder={linkPlaceholder}
            value={editorValue.mode === "link" ? editorValue.linkText : ""}
            onChange={(event) => handleLinkTextChange(event.target.value)}
            variant={variant}
            className="min-h-32 resize-y"
          />
          <p
            className={cn(
              "mt-2 text-xs leading-5 text-text-secondary",
              isDark && "text-popup-text-muted"
            )}
          >
            {linkHint}
          </p>
        </div>
      )}
    </div>
  );
}
