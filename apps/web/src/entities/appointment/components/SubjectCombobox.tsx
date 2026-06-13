import type { ClientDto, ClientGroupWithMembersDto } from "@verseup/core";
import { ArrowDown01Icon, UserGroupIcon, UserIcon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
import { ClientAvatar } from "~/entities/client/components/ClientAvatar";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import type { AppointmentSubjectKind } from "../types/appointment.types";

interface SubjectComboboxProps {
  clients: ClientDto[];
  groups: ClientGroupWithMembersDto[];
  value: string | null;
  onChange: (value: string) => void;
  buildSubject: (kind: AppointmentSubjectKind, id: number) => string;
}

function GroupAvatars({ group }: { group: ClientGroupWithMembersDto }) {
  const members = group.members.slice(0, 3);

  if (members.length === 0) {
    return (
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary corner-superellipse/1.5">
        <Icon icon={UserGroupIcon} size={14} className="text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex shrink-0 -space-x-2">
      {members.map((m, i) => (
        <ClientAvatar
          key={m.id}
          avatar={m.avatar}
          name={m.name}
          seed={m.id}
          style={{ zIndex: members.length - i }}
          className="relative size-7 bg-secondary ring-2 ring-popup-background"
        />
      ))}
    </div>
  );
}

export function SubjectCombobox({
  clients,
  groups,
  value,
  onChange,
  buildSubject
}: SubjectComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const filteredClients = useMemo(
    () => (q ? clients.filter((c) => c.name.toLowerCase().includes(q)) : clients),
    [clients, q]
  );
  const filteredGroups = useMemo(
    () => (q ? groups.filter((g) => g.title.toLowerCase().includes(q)) : groups),
    [groups, q]
  );

  const selectedClient = value?.startsWith("client:")
    ? clients.find((c) => `client:${c.id}` === value)
    : undefined;
  const selectedGroup = value?.startsWith("group:")
    ? groups.find((g) => `group:${g.id}` === value)
    : undefined;

  const isEmpty = clients.length === 0 && groups.length === 0;
  const nothingFound = filteredClients.length === 0 && filteredGroups.length === 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-11 w-full items-center gap-2.5 rounded-[16px] corner-superellipse/1.125 bg-popup-muted px-2.5 text-left text-sm outline-none transition-colors focus:ring-2 focus:ring-accent"
          )}
        >
          {selectedClient ? (
            <>
              <ClientAvatar
                avatar={selectedClient.avatar}
                name={selectedClient.name}
                seed={selectedClient.id}
                size={28}
                className="bg-secondary"
              />
              <span className="flex-1 truncate text-popup-foreground font-medium">
                {selectedClient.name}
              </span>
            </>
          ) : selectedGroup ? (
            <>
              <GroupAvatars group={selectedGroup} />
              <span className="flex-1 truncate text-popup-foreground font-medium">
                {selectedGroup.title}
              </span>
            </>
          ) : (
            <>
              <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-popup-background/40 corner-superellipse/1.5">
                <Icon icon={UserIcon} size={14} className="text-popup-text-muted" />
              </div>
              <span className="flex-1 truncate text-popup-text-muted">
                {m.appointment_dialog_subject_placeholder()}
              </span>
            </>
          )}
          <Icon icon={ArrowDown01Icon} size={16} className="shrink-0 text-popup-text-muted" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) p-2"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="flex flex-col gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={m.appointment_dialog_subject_search()}
            variant="dark"
            autoFocus
          />

          <div className="max-h-72 space-y-3 overflow-y-auto">
            {isEmpty ? (
              <p className="px-2 py-4 text-center text-xs text-popup-text-muted">
                {m.appointment_dialog_subject_no_options()}
              </p>
            ) : nothingFound ? (
              <p className="px-2 py-4 text-center text-xs text-popup-text-muted">
                {m.appointment_dialog_subject_empty()}
              </p>
            ) : (
              <>
                {filteredClients.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-popup-text-muted">
                      {m.appointment_dialog_subject_clients()}
                    </p>
                    {filteredClients.map((c) => {
                      const v = buildSubject("client", c.id);
                      const isSelected = value === v;
                      return (
                        <button
                          key={`c-${c.id}`}
                          type="button"
                          onClick={() => {
                            onChange(v);
                            setOpen(false);
                            setQuery("");
                          }}
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-xl corner-superellipse/1.125 px-2 py-1.5 text-left transition-colors",
                            isSelected
                              ? "bg-popup-foreground text-primary"
                              : "text-popup-foreground hover:bg-popup-muted"
                          )}
                        >
                          <ClientAvatar
                            avatar={c.avatar}
                            name={c.name}
                            seed={c.id}
                            size={28}
                            className="bg-secondary"
                          />
                          <span className="flex-1 truncate text-sm font-medium">{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {filteredGroups.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-popup-text-muted">
                      {m.appointment_dialog_subject_groups()}
                    </p>
                    {filteredGroups.map((g) => {
                      const v = buildSubject("group", g.id);
                      const isSelected = value === v;
                      return (
                        <button
                          key={`g-${g.id}`}
                          type="button"
                          onClick={() => {
                            onChange(v);
                            setOpen(false);
                            setQuery("");
                          }}
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-xl corner-superellipse/1.125 px-2 py-1.5 text-left transition-colors",
                            isSelected
                              ? "bg-popup-foreground text-primary"
                              : "text-popup-foreground hover:bg-popup-muted"
                          )}
                        >
                          <GroupAvatars group={g} />
                          <span className="flex-1 truncate text-sm font-medium">{g.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
