import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { m } from "~/paraglide/messages";
import { Input } from "~/shared/ui/components/input";
import { paymentFormSchema, type PaymentFormValues } from "../validations/payment-form.schema";

export type PaymentFormMode = "public" | "client-link";

interface PaymentFormProps {
  formId: string;
  mode?: PaymentFormMode;
  onSubmit: () => void;
  onValidityChange: (isValid: boolean) => void;
}

export function PaymentForm({
  formId,
  mode = "public",
  onSubmit,
  onValidityChange
}: PaymentFormProps) {
  const isClientMode = mode === "client-link";

  return isClientMode ? (
    <ClientLinkPaymentForm
      formId={formId}
      onSubmit={onSubmit}
      onValidityChange={onValidityChange}
    />
  ) : (
    <PublicPaymentForm formId={formId} onSubmit={onSubmit} onValidityChange={onValidityChange} />
  );
}

interface BasePaymentFormProps {
  formId: string;
  onSubmit: () => void;
  onValidityChange: (isValid: boolean) => void;
}

function ClientLinkPaymentForm({ formId, onSubmit, onValidityChange }: BasePaymentFormProps) {
  useEffect(() => {
    onValidityChange(true);
  }, [onValidityChange]);

  return (
    <form
      id={formId}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="hidden"
    />
  );
}

function PublicPaymentForm({ formId, onSubmit, onValidityChange }: BasePaymentFormProps) {
  const {
    formState: { errors, isValid },
    handleSubmit,
    register
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: ""
    }
  });

  useEffect(() => {
    onValidityChange(isValid);
  }, [isValid, onValidityChange]);

  return (
    <form id={formId} onSubmit={handleSubmit(() => onSubmit())} className="space-y-8">
      <div className="max-w-md space-y-5">
        <Input
          {...register("name")}
          label={m.common_name()}
          aria-invalid={Boolean(errors.name)}
          placeholder={m.payment_name_placeholder()}
        />

        <Input
          {...register("email")}
          label={m.common_email()}
          aria-invalid={Boolean(errors.email)}
          type="email"
          placeholder={m.payment_email_placeholder()}
        />
      </div>
    </form>
  );
}
