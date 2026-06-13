import { useEffect, useRef, useState } from "react";

const AUTOSAVE_DELAY_MS = 800;

interface UseAutosaveNoteOptions {
  initialValue: string;
  resetKey?: string | number;
  onSave: (value: string) => Promise<void>;
}

interface UseAutosaveNoteResult {
  note: string;
  isSavingNote: boolean;
  handleNoteChange: (value: string) => void;
}

interface AutosaveNoteState {
  initialValue: string;
  note: string;
  resetKey?: string | number;
}

export function useAutosaveNote({
  initialValue,
  resetKey,
  onSave
}: UseAutosaveNoteOptions): UseAutosaveNoteResult {
  const [noteState, setNoteState] = useState<AutosaveNoteState>({
    initialValue,
    note: initialValue,
    resetKey
  });
  const [isSavingNote, setIsSavingNote] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveRef = useRef(onSave);
  const isResetPending = noteState.resetKey !== resetKey || noteState.initialValue !== initialValue;
  const note = isResetPending ? initialValue : noteState.note;

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    if (!isResetPending) return;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    setIsSavingNote(false);
    setNoteState({ initialValue, note: initialValue, resetKey });
  }, [initialValue, isResetPending, resetKey]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  function handleNoteChange(value: string): void {
    setNoteState({ initialValue, note: value, resetKey });

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    const save = onSaveRef.current;
    timeoutRef.current = setTimeout(async () => {
      setIsSavingNote(true);
      try {
        await save(value);
      } catch {
        // silently ignore autosave errors
      } finally {
        setIsSavingNote(false);
      }
    }, AUTOSAVE_DELAY_MS);
  }

  return { note, isSavingNote, handleNoteChange };
}
