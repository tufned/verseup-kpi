import { useMemo, useState } from "react";
import { Add01Icon } from "@hugeicons/core-free-icons";
import type { StaffAssignableTargetDto, StaffAssignmentMutationDto } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import { StaffAssignmentAvatars } from "./StaffAssignmentAvatars";

interface StaffAssignmentPickerProps {
  targets: StaffAssignableTargetDto[];
  onSelect: (mutation: StaffAssignmentMutationDto) => void;
  disabled?: boolean;
}

export function StaffAssignmentPicker({ targets, onSelect, disabled }: StaffAssignmentPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const available = useMemo(
    () => targets.filter((target) => target.assignedStaffId === null),
    [targets]
  );

  const filtered = useMemo(
    () =>
      q
        ? available.filter(
            (target) =>
              target.title.toLowerCase().includes(q) || target.subtitle.toLowerCase().includes(q)
          )
        : available,
    [available, q]
  );

  const clientOfferings = filtered.filter((target) => target.kind === "clientOffering");
  const groups = filtered.filter((target) => target.kind === "group");

  function handleSelect(target: StaffAssignableTargetDto) {
    onSelect({ kind: target.kind, id: target.id });
    setOpen(false);
    setQuery("");
  }

  function renderTarget(target: StaffAssignableTargetDto) {
    return (
      <button
        key={`${target.kind}-${target.id}`}
        type="button"
        onClick={() => handleSelect(target)}
        className="flex w-full items-center gap-2.5 rounded-xl corner-superellipse/1.125 px-2 py-1.5 text-left text-popup-foreground transition-colors hover:bg-popup-muted"
      >
        <StaffAssignmentAvatars members={target.members} size={28} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{target.subtitle}</span>
          <span className="block truncate text-xs text-popup-text-muted">{target.title}</span>
        </span>
      </button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={disabled}>
          <Icon icon={Add01Icon} size={16} />
          {m.staff_assignment_add()}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-80 p-2"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="flex flex-col gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={m.staff_assignment_search()}
            variant="dark"
            autoFocus
          />

          <div className="max-h-72 space-y-3 overflow-y-auto">
            {available.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-popup-text-muted">
                {m.staff_assignment_none_available()}
              </p>
            ) : filtered.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-popup-text-muted">
                {m.staff_assignment_search_empty()}
              </p>
            ) : (
              <>
                {clientOfferings.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-popup-text-muted">
                      {m.staff_assignment_clients()}
                    </p>
                    {clientOfferings.map(renderTarget)}
                  </div>
                )}

                {groups.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-popup-text-muted">
                      {m.staff_assignment_groups()}
                    </p>
                    {groups.map(renderTarget)}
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
