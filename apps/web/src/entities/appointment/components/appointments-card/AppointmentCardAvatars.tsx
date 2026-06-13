import { AppointmentType, type AppointmentDto } from "@verseup/core";
import { ClientAvatar } from "~/entities/client/components/ClientAvatar";

interface AppointmentCardAvatarsProps {
  appointment: AppointmentDto;
}

interface AppointmentParticipantAvatarProps {
  id?: string | number | null;
  avatar?: string | null;
  name: string;
  className?: string;
  style?: React.CSSProperties;
}

function AppointmentParticipantAvatar({
  id,
  avatar,
  name,
  className,
  style
}: AppointmentParticipantAvatarProps) {
  return (
    <ClientAvatar
      avatar={avatar}
      name={name}
      seed={id ?? name}
      style={style}
      className={`relative size-9 bg-white ${className}`}
    />
  );
}

export function AppointmentCardAvatars({ appointment }: AppointmentCardAvatarsProps) {
  const participants = appointment.participants.slice(0, 3);
  const isGroup = appointment.type === AppointmentType.Group;

  if (isGroup && participants.length > 1) {
    return (
      <div className="flex shrink-0 -space-x-5">
        {participants.map((participant, index) => (
          <AppointmentParticipantAvatar
            key={participant.id}
            id={participant.client.id}
            avatar={participant.client.avatar}
            name={participant.client.name}
            className="shadow-xs ring-1 ring-input/30"
            style={{ zIndex: participants.length + index }}
          />
        ))}
      </div>
    );
  }

  const participant = participants[0];

  return (
    <AppointmentParticipantAvatar
      id={participant?.client.id}
      avatar={participant?.client.avatar}
      name={participant?.client.name ?? ""}
    />
  );
}
