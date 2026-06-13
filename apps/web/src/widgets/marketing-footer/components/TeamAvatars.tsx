import { Linkedin01Icon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
import { getTeam, type TeamMember as TeamMemberType } from "../constants";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";
import { Icon } from "~/shared/ui/components/icon";

function TeamMember({ member }: { member: TeamMemberType }) {
  const [open, setOpen] = useState(false);

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>
        <div
          className="rounded-full overflow-hidden border transition-colors duration-200 data-[state=open]:border-accent border-input"
          data-state={open ? "open" : "closed"}
          onClick={() => setOpen((v) => !v)}
        >
          <img src={member.avatar} alt={member.name} className="size-11" />
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="min-w-[200px] flex p-3">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-base">{member.name}</p>
          <p className="text-sm text-tooltip-text-muted">{member.role}</p>
          <p className="text-sm text-tooltip-text-muted mt-3 mb-1.5">{member.bio}</p>
        </div>
        <a
          href={member.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${member.name} - ${member.role}`}
          className="h-fit w-fit"
        >
          <Icon icon={Linkedin01Icon} size={24} className="text-accent hover:text-accent-hover" />
        </a>
      </TooltipContent>
    </Tooltip>
  );
}

export function TeamAvatars() {
  const team = useMemo(getTeam, []);
  return (
    <TooltipProvider>
      <div className="flex items-center gap-1.5 md:justify-end">
        {team.map((member) => (
          <TeamMember key={member.name} member={member} />
        ))}
      </div>
    </TooltipProvider>
  );
}
