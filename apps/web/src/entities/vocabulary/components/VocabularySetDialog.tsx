import type { VocabularySetWithCardsDto } from "@verseup/core";
import { useEffect, useRef, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import {
  Add01Icon,
  AiMagicIcon,
  ArrowRight01Icon,
  Delete02Icon,
  TranslateIcon
} from "@hugeicons/core-free-icons";
import { Button } from "~/shared/ui/components/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/shared/ui/components/dialog";
import { Input } from "~/shared/ui/components/input";
import { Textarea } from "~/shared/ui/components/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { Icon } from "~/shared/ui/components/icon";
import { generateCardsFromText, saveVocabularySetFromForm } from "../service/vocabulary.service";
import {
  DEFAULT_SOURCE_LANGUAGE,
  DEFAULT_TARGET_LANGUAGE,
  TRANSLATION_LANGUAGES
} from "../constants/languages";
import { vocabularySetFormSchema } from "../validations/vocabulary-form.schema";
import type { VocabularySetFormValues } from "../types/vocabulary.types";
import { m } from "~/paraglide/messages";

interface VocabularySetDialogProps {
  isOpen: boolean;
  set: VocabularySetWithCardsDto | null;
  onOpenChange: (isOpen: boolean) => void;
  onSaved: (set: VocabularySetWithCardsDto, action: "created" | "updated") => void;
  onDelete?: () => void;
}

function knownLanguage(value: string | null, fallback: string): string {
  return value && TRANSLATION_LANGUAGES.some((language) => language.code === value)
    ? value
    : fallback;
}

function toFormValues(set: VocabularySetWithCardsDto | null): VocabularySetFormValues {
  if (!set) {
    return {
      title: "",
      description: "",
      sourceLanguage: DEFAULT_SOURCE_LANGUAGE,
      targetLanguage: DEFAULT_TARGET_LANGUAGE,
      cards: [{ term: "", definition: "" }]
    };
  }

  return {
    title: set.title,
    description: set.description ?? "",
    sourceLanguage: knownLanguage(set.sourceLanguage, DEFAULT_SOURCE_LANGUAGE),
    targetLanguage: knownLanguage(set.targetLanguage, DEFAULT_TARGET_LANGUAGE),
    cards:
      set.cards.length > 0
        ? set.cards.map((card) => ({
            id: card.id,
            term: card.term,
            definition: card.definition,
            distractors: card.distractors
          }))
        : [{ term: "", definition: "" }]
  };
}

export function VocabularySetDialog({
  isOpen,
  set,
  onOpenChange,
  onSaved,
  onDelete
}: VocabularySetDialogProps) {
  const isEditing = set !== null;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generationText, setGenerationText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const cardsListRef = useRef<HTMLDivElement>(null);
  const focusLastCardRef = useRef(false);

  const {
    control,
    formState: { errors, isValid },
    getValues,
    handleSubmit,
    register,
    reset
  } = useForm<VocabularySetFormValues>({
    resolver: zodResolver(vocabularySetFormSchema),
    mode: "onChange",
    defaultValues: toFormValues(set)
  });

  const { append, fields, remove } = useFieldArray({ control, name: "cards" });

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    reset(toFormValues(set));
    setGenerationText("");
  }, [isOpen, set, reset]);

  useEffect(() => {
    if (!focusLastCardRef.current) {
      return;
    }
    focusLastCardRef.current = false;
    const inputs =
      cardsListRef.current?.querySelectorAll<HTMLInputElement>("input[data-card-term]");
    inputs?.[inputs.length - 1]?.focus();
  }, [fields.length]);

  function addCard() {
    focusLastCardRef.current = true;
    append({ term: "", definition: "" });
  }

  async function handleGenerate() {
    const text = generationText.trim();
    if (!text || isGenerating) {
      return;
    }

    setIsGenerating(true);
    try {
      const generated = await generateCardsFromText(text, {
        sourceLanguage: getValues("sourceLanguage").trim() || undefined,
        targetLanguage: getValues("targetLanguage").trim() || undefined
      });
      for (const card of generated) {
        append({ term: card.term, definition: card.definition, distractors: card.distractors });
      }
      setGenerationText("");
    } catch (error) {
      console.error("Failed to generate vocabulary cards", error);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleFormSubmit(values: VocabularySetFormValues) {
    setIsSubmitting(true);
    try {
      const { set: saved, action } = await saveVocabularySetFromForm(values, set);
      onSaved(saved, action);
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save vocabulary set", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] gap-0 overflow-hidden p-0 sm:max-w-lg">
        {/* Header */}
        <DialogHeader className="gap-0 px-7 pt-7 pb-5">
          <div className="flex items-center gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-[16px] corner-superellipse/1.25 bg-accent/15 text-accent">
              <Icon icon={TranslateIcon} size={22} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-xl font-semibold tracking-tight text-popup-foreground">
                {isEditing ? m.vocabulary_edit_set() : m.vocabulary_new_set()}
              </DialogTitle>
              <p className="mt-0.5 truncate text-sm text-popup-text-muted">
                {isEditing
                  ? m.vocabulary_set_dialog_subtitle_edit()
                  : m.vocabulary_set_dialog_subtitle_new()}
              </p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-7 pb-2">
            {/* Title + description */}
            <div className="space-y-4">
              <Input
                {...register("title")}
                label={m.vocabulary_set_title_label()}
                labelClassName="text-popup-foreground"
                aria-invalid={Boolean(errors.title)}
                placeholder={m.vocabulary_set_title_placeholder()}
                variant="dark"
              />

              <Textarea
                {...register("description")}
                placeholder={m.vocabulary_set_description_placeholder()}
                variant="dark"
                className="min-h-20"
              />
            </div>

            {/* AI generation */}
            <div className="relative rounded-[24px] corner-superellipse/1.25 border border-accent/20 bg-accent/[0.07] p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-[12px] corner-superellipse/1.25 bg-accent/20 text-accent">
                  <Icon icon={AiMagicIcon} size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-popup-foreground">
                    {m.vocabulary_generate_label()}
                  </p>
                  <p className="truncate text-xs text-popup-text-muted">
                    {m.vocabulary_generate_hint()}
                  </p>
                </div>
              </div>
              <Textarea
                value={generationText}
                onChange={(event) => setGenerationText(event.target.value)}
                placeholder={m.vocabulary_generate_placeholder()}
                variant="dark"
                className="mt-3 min-h-20 bg-popup-background/60"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs text-popup-text-muted">
                  <span className="shrink-0">{m.vocabulary_generate_translate_label()}</span>
                  <Controller
                    control={control}
                    name="sourceLanguage"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger
                          variant="dark"
                          aria-label={m.vocabulary_source_language_label()}
                          className="h-8 w-28 bg-popup-background/60 px-2.5 text-xs"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TRANSLATION_LANGUAGES.map((language) => (
                            <SelectItem key={language.code} value={language.code}>
                              {language.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <Icon icon={ArrowRight01Icon} size={13} className="text-popup-text-muted/70" />
                  <Controller
                    control={control}
                    name="targetLanguage"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger
                          variant="dark"
                          aria-label={m.vocabulary_target_language_label()}
                          className="h-8 w-28 bg-popup-background/60 px-2.5 text-xs"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TRANSLATION_LANGUAGES.map((language) => (
                            <SelectItem key={language.code} value={language.code}>
                              {language.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  disabled={isGenerating || generationText.trim().length === 0}
                  onClick={handleGenerate}
                >
                  <Icon icon={AiMagicIcon} size={16} />
                  {isGenerating ? m.vocabulary_generating() : m.vocabulary_generate_button()}
                </Button>
              </div>
            </div>

            {/* Cards editor */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-sm font-semibold text-popup-foreground">
                  {m.vocabulary_cards_label()}
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-popup-muted px-1.5 text-[11px] font-semibold text-popup-text-muted">
                    {fields.length}
                  </span>
                </p>
                <Button type="button" variant="outline-dark" size="sm" onClick={addCard}>
                  <Icon icon={Add01Icon} size={16} />
                  {m.vocabulary_add_card()}
                </Button>
              </div>

              <div ref={cardsListRef} className="space-y-2">
                <AnimatePresence initial={false}>
                  {fields.map((field, index) => (
                    <motion.div
                      key={field.id}
                      layout
                      initial={{ opacity: 0, y: -6, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="group flex items-center gap-2 rounded-[18px] corner-superellipse/1.25 bg-popup-muted/40 p-1.5 pl-3"
                    >
                      <span className="w-4 shrink-0 text-center text-xs font-semibold tabular-nums text-popup-text-muted">
                        {index + 1}
                      </span>
                      <input
                        {...register(`cards.${index}.term`)}
                        data-card-term
                        placeholder={m.vocabulary_term_placeholder()}
                        className="h-9 min-w-0 flex-1 rounded-[12px] bg-transparent px-2 text-sm font-medium text-popup-foreground outline-none placeholder:text-popup-text-muted focus:bg-popup-background/60"
                      />
                      <Icon
                        icon={ArrowRight01Icon}
                        size={14}
                        className="shrink-0 text-popup-text-muted/60"
                      />
                      <input
                        {...register(`cards.${index}.definition`)}
                        placeholder={m.vocabulary_definition_placeholder()}
                        className="h-9 min-w-0 flex-1 rounded-[12px] bg-transparent px-2 text-sm text-popup-foreground outline-none placeholder:text-popup-text-muted focus:bg-popup-background/60"
                      />
                      <Button
                        type="button"
                        variant="ghost-dark"
                        size="icon-sm"
                        aria-label={m.common_remove()}
                        className="shrink-0 text-popup-text-muted opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                        onClick={() => remove(index)}
                      >
                        <Icon icon={Delete02Icon} size={16} />
                      </Button>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {fields.length === 0 ? (
                  <button
                    type="button"
                    onClick={addCard}
                    className="flex w-full items-center justify-center gap-2 rounded-[18px] corner-superellipse/1.25 border border-dashed border-popup-muted px-4 py-6 text-sm text-popup-text-muted transition-colors hover:border-accent/40 hover:text-popup-foreground"
                  >
                    <Icon icon={Add01Icon} size={16} />
                    {m.vocabulary_cards_empty_hint()}
                  </button>
                ) : null}
              </div>
            </div>

            {/* Danger zone */}
            {isEditing && onDelete ? (
              <div className="rounded-[22px] corner-superellipse/1.25 border border-destructive/25 bg-destructive/[0.06] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-destructive">
                      {m.vocabulary_delete_set_title()}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-popup-text-muted">
                      {m.vocabulary_delete_set_description()}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="shrink-0"
                    onClick={onDelete}
                  >
                    <Icon icon={Delete02Icon} size={16} />
                    {m.common_delete()}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-popup-muted/60 bg-popup-background/60 px-7 py-4 backdrop-blur-sm">
            <Button type="button" variant="ghost-dark" onClick={() => onOpenChange(false)}>
              {m.common_cancel()}
            </Button>
            <Button type="submit" variant="light" disabled={isSubmitting || !isValid}>
              {isSubmitting ? m.common_saving() : isEditing ? m.common_save() : m.common_create()}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
