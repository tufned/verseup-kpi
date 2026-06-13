import { Link } from "@tanstack/react-router";
import type { AppointmentDto } from "@verseup/core";
import { ClientAvatar } from "~/entities/client/components/ClientAvatar";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";

interface AppointmentParticipantsListProps {
  linkParticipants?: boolean;
  participants: AppointmentDto["participants"];
  showBalance?: boolean;
  /** When set, participants link to the staff portal client page scoped to this token. */
  staffToken?: string;
}

export function AppointmentParticipantsList({
  linkParticipants = true,
  participants,
  showBalance = true,
  staffToken
}: AppointmentParticipantsListProps) {
  if (participants.length === 0) {
    return null;
  }

  const itemClassName =
    "flex items-center gap-3 rounded-[20px] bg-background-secondary px-3 py-2 text-left transition-colors corner-superellipse/1.25";

  return (
    <section className="flex flex-col gap-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-text-tertiary">
        {m.appointment_detail_participants()}
      </p>
      <div className="flex flex-col gap-1.5">
        {participants.map((participant) => {
          const content = (
            <>
              <ClientAvatar
                avatar={participant.client.avatar}
                name={participant.client.name}
                seed={participant.client.id}
                className="size-8 bg-white"
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-primary">
                {participant.client.name}
              </span>
              {showBalance && (
                <span className="shrink-0 text-xs text-text-secondary">
                  {m.appointment_detail_balance_left({
                    count: String(participant.clientOffering.balance)
                  })}
                </span>
              )}
            </>
          );

          const linkClassName = `${itemClassName} hover:bg-background-secondary-hover focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]`;

          if (staffToken) {
            return (
              <Link
                key={participant.id}
                to={ROUTES.staffClient}
                params={{ staffToken, clientId: String(participant.client.id) }}
                className={linkClassName}
              >
                {content}
              </Link>
            );
          }

          if (!linkParticipants) {
            return (
              <div key={participant.id} className={itemClassName}>
                {content}
              </div>
            );
          }

          return (
            <Link
              key={participant.id}
              to={ROUTES.clients}
              params={{ id: String(participant.client.id) }}
              className={linkClassName}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
