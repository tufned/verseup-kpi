import type { PublicStaffAccessDto, PublicStaffDto } from "@verseup/core";
import { type FormEvent, useState } from "react";
import { verifyPublicStaffAccess } from "~/entities/staff";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Input } from "~/shared/ui/components/input";
import { Loader } from "~/shared/ui/components/loader";
import { Logo } from "~/shared/ui/components/logo";

interface StaffAccessGateProps {
  access: PublicStaffAccessDto;
  staffToken: string;
  onAccessGranted: (staff: PublicStaffDto) => void;
}

export function StaffAccessGate({ access, staffToken, onAccessGranted }: StaffAccessGateProps) {
  const [accessCode, setAccessCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const staff = access.staff;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!accessCode.trim()) {
      setError(m.staff_portal_access_code_required());
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const nextStaff = await verifyPublicStaffAccess(staffToken, { accessCode });
      onAccessGranted(nextStaff);
    } catch {
      setError(m.staff_portal_access_code_invalid());
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
      <Logo icon ariaHidden className="h-10 opacity-20" />
      <h1 className="mt-6 text-2xl font-semibold text-foreground">
        {m.staff_portal_access_title()}
      </h1>
      <p className="mt-3 text-sm leading-6 text-text-secondary">
        {staff
          ? m.staff_portal_access_description({ owner: staff.owner.displayName })
          : m.staff_portal_access_description_fallback()}
      </p>
      <form onSubmit={handleSubmit} className="mt-6 w-full space-y-3 text-left">
        <Input
          value={accessCode}
          onChange={(event) => setAccessCode(event.target.value.toUpperCase())}
          label={m.staff_portal_access_code_label()}
          placeholder={m.staff_portal_access_code_placeholder()}
          autoComplete="one-time-code"
          disabled={isSubmitting}
        />
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? m.staff_portal_access_checking() : m.staff_portal_access_continue()}
        </Button>
      </form>
    </div>
  );
}

export function StaffAccessChecking() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center">
      <Loader size="lg" pulse label={m.staff_portal_access_checking()} />
    </div>
  );
}
