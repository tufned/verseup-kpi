import { StaffCompensationMode, type StaffOfferingRateDto } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { Input } from "~/shared/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { cn } from "~/shared/lib/utils/cn";
import type { StaffCompensationDraft } from "../utils/staff-compensation";

interface StaffCompensationSectionProps {
  compensations: StaffOfferingRateDto[];
  drafts: Record<number, StaffCompensationDraft>;
  onDraftChange: (offeringId: number, draft: StaffCompensationDraft) => void;
  className?: string;
}

function CompensationRow({
  compensation,
  draft,
  onDraftChange
}: {
  compensation: StaffOfferingRateDto;
  draft: StaffCompensationDraft;
  onDraftChange: (offeringId: number, draft: StaffCompensationDraft) => void;
}) {
  const { mode, value } = draft;

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-popup-muted/60 px-4 py-3 corner-superellipse/1.25">
      <p className="min-w-0 flex-1 truncate text-sm font-medium text-popup-foreground">
        {compensation.offeringTitle}
      </p>

      <div className="flex flex-wrap items-end gap-2">
        <Select
          value={mode}
          onValueChange={(next) =>
            onDraftChange(compensation.offeringId, {
              mode: next as StaffCompensationMode,
              value
            })
          }
        >
          <SelectTrigger variant="dark" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={StaffCompensationMode.Percent}>
              {m.staff_compensation_mode_percent()}
            </SelectItem>
            <SelectItem value={StaffCompensationMode.Fixed}>
              {m.staff_compensation_mode_fixed()}
            </SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Input
            type="number"
            step="0.01"
            min={0}
            max={mode === StaffCompensationMode.Percent ? 100 : undefined}
            value={value}
            onChange={(event) =>
              onDraftChange(compensation.offeringId, { mode, value: event.target.value })
            }
            placeholder="0"
            variant="dark"
            className="w-24"
          />
          <span className="text-xs text-popup-text-muted">
            {mode === StaffCompensationMode.Percent
              ? m.staff_compensation_percent_suffix()
              : `${compensation.currency} ${m.staff_compensation_fixed_suffix()}`}
          </span>
        </div>
      </div>
    </div>
  );
}

export function StaffCompensationSection({
  compensations,
  drafts,
  onDraftChange,
  className
}: StaffCompensationSectionProps) {
  return (
    <section className={cn("space-y-3", className)}>
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-popup-text-muted">
        {m.staff_compensation_title()}
      </h2>

      {compensations.length === 0 ? (
        <p className="text-sm text-popup-text-muted">{m.staff_compensation_empty()}</p>
      ) : (
        <div className="space-y-3">
          {compensations.map((compensation) => {
            const draft = drafts[compensation.offeringId] ?? {
              mode: compensation.mode,
              value: String(compensation.value)
            };

            return (
              <CompensationRow
                key={compensation.offeringId}
                compensation={compensation}
                draft={draft}
                onDraftChange={onDraftChange}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
