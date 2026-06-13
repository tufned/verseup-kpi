import type { PublicClientAccessDto, PublicClientDto } from "@verseup/core";
import { type FormEvent, useState } from "react";
import { verifyPublicClientAccess } from "~/entities/client";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Input } from "~/shared/ui/components/input";
import { Loader } from "~/shared/ui/components/loader";
import { Logo } from "~/shared/ui/components/logo";

interface ClientAccessGateProps {
  access: PublicClientAccessDto;
  clientToken: string;
  onAccessGranted: (client: PublicClientDto) => void;
}

export function ClientAccessGate({ access, clientToken, onAccessGranted }: ClientAccessGateProps) {
  const [accessCode, setAccessCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const client = access.client;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!accessCode.trim()) {
      setError(m.client_page_access_code_required());
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const nextClient = await verifyPublicClientAccess(clientToken, { accessCode });
      onAccessGranted(nextClient);
    } catch {
      setError(m.client_page_access_code_invalid());
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
      <Logo icon ariaHidden className="h-10 opacity-20" />
      <h1 className="mt-6 text-2xl font-semibold text-foreground">
        {m.client_page_access_title()}
      </h1>
      <p className="mt-3 text-sm leading-6 text-text-secondary">
        {client
          ? m.client_page_access_description({
              client: client.name,
              tutor: client.tutor.displayName
            })
          : m.client_page_access_description_fallback()}
      </p>
      <form onSubmit={handleSubmit} className="mt-6 w-full space-y-3 text-left">
        <Input
          value={accessCode}
          onChange={(event) => setAccessCode(event.target.value.toUpperCase())}
          label={m.client_page_access_code_label()}
          placeholder={m.client_page_access_code_placeholder()}
          autoComplete="one-time-code"
          disabled={isSubmitting}
        />
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? m.client_page_access_checking() : m.client_page_access_continue()}
        </Button>
      </form>
    </div>
  );
}

export function ClientAccessChecking() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center">
      <Loader size="lg" pulse label={m.client_page_access_checking()} />
    </div>
  );
}
