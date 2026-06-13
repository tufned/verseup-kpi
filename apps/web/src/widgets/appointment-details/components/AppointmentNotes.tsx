import { Note01Icon } from "@hugeicons/core-free-icons";
import { PrivateNotePanel, SimpleNoteEditor } from "~/features/note-editor";
import { m } from "~/paraglide/messages";
import { Icon } from "~/shared/ui/components/icon";
import type { AppointmentDetailNotesController } from "../model/appointment-detail.types";

interface AppointmentNotesProps {
  notes: AppointmentDetailNotesController;
}

export function AppointmentNotes({ notes }: AppointmentNotesProps) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      {notes.showPrivateNote && (
        <PrivateNotePanel
          value={notes.privateNote}
          isSaving={notes.isSavingPrivateNote}
          onChange={notes.handlePrivateNoteChange}
          label={m.appointment_private_note_tab()}
          addLabel={m.appointment_private_note_add()}
          placeholder={m.appointment_private_note_placeholder()}
        />
      )}

      <section className="flex flex-1 flex-col">
        <header className="mt-3 mb-1 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-tight text-primary">
            <Icon icon={Note01Icon} size={16} className="text-text-secondary" />
            {m.appointment_public_note_tab()}
          </h2>
          {notes.isSavingPublicNote && (
            <span className="flex items-center gap-1.5 text-xs text-text-tertiary">
              <span className="size-1.5 animate-pulse rounded-full bg-text-accent" aria-hidden />
              {m.common_saving()}
            </span>
          )}
        </header>

        <SimpleNoteEditor
          value={notes.publicNote}
          editable={!notes.readonly}
          isSaving={false}
          onChange={notes.handlePublicNoteChange}
          placeholder={m.appointment_public_note_placeholder()}
          containerClassName="w-full flex-1"
          editorClassName="text-[17px] leading-8"
          minHeightClassName={notes.readonly ? "min-h-0" : "min-h-[260px]"}
        />
      </section>
    </div>
  );
}
