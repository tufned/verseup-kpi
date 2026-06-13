import type { TestimonialDto } from "@verseup/core";
import { useEffect, useState } from "react";
import { m } from "~/paraglide/messages";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { Input } from "~/shared/ui/components/input";
import { Textarea } from "~/shared/ui/components/textarea";
import {
  createMyTestimonial,
  deleteMyTestimonial,
  fetchMyTestimonials,
  updateMyTestimonial
} from "../service/user.service";
import { normalizeOptionalString } from "../utils/user.utils";

export function TestimonialsSettings() {
  const [testimonials, setTestimonials] = useState<TestimonialDto[]>([]);
  const [authorName, setAuthorName] = useState("");
  const [contact, setContact] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [testimonialToDelete, setTestimonialToDelete] = useState<TestimonialDto | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const isValid = authorName.trim().length > 0 && content.trim().length > 0;

  useEffect(() => {
    let isMounted = true;

    void fetchMyTestimonials()
      .then((nextTestimonials) => {
        if (isMounted) {
          setTestimonials(nextTestimonials);
        }
      })
      .catch((error) => {
        logger.error(error);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  function clearEditor() {
    setAuthorName("");
    setContact("");
    setContent("");
    setEditingId(null);
  }

  function openCreateDialog() {
    clearEditor();
    setIsDialogOpen(true);
  }

  function startEditing(testimonial: TestimonialDto) {
    setAuthorName(testimonial.authorName);
    setContact(testimonial.contact ?? "");
    setContent(testimonial.content);
    setEditingId(testimonial.id);
    setIsDialogOpen(true);
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (isSaving) {
      return;
    }

    setIsDialogOpen(nextOpen);

    if (!nextOpen) {
      clearEditor();
    }
  }

  async function handleSave() {
    if (!isValid) {
      return;
    }

    setIsSaving(true);

    try {
      const payload = {
        authorName: authorName.trim(),
        contact: normalizeOptionalString(contact),
        content: content.trim()
      };

      if (editingId !== null) {
        const updatedTestimonial = await updateMyTestimonial(editingId, payload);
        setTestimonials((items) =>
          items.map((item) => (item.id === editingId ? updatedTestimonial : item))
        );
      } else {
        const createdTestimonial = await createMyTestimonial(payload);
        setTestimonials((items) => [createdTestimonial, ...items]);
      }

      clearEditor();
      setIsDialogOpen(false);
      logger.success(m.profile_testimonials_saved());
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSaving(false);
    }
  }

  function handleDeleteDialogOpenChange(nextOpen: boolean) {
    if (isDeleting) {
      return;
    }

    if (!nextOpen) {
      setTestimonialToDelete(null);
    }
  }

  async function handleDelete() {
    if (!testimonialToDelete) {
      return;
    }

    setIsDeleting(true);

    try {
      await deleteMyTestimonial(testimonialToDelete.id);
      setTestimonials((items) => items.filter((item) => item.id !== testimonialToDelete.id));

      if (editingId === testimonialToDelete.id) {
        clearEditor();
        setIsDialogOpen(false);
      }

      setTestimonialToDelete(null);
    } catch (error) {
      logger.error(error);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className="border-t border-border pt-10 pb-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            {m.profile_testimonials_settings_title()}
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            {m.profile_testimonials_settings_description()}
          </p>
        </div>

        <Button type="button" onClick={openCreateDialog}>
          {m.profile_testimonials_add()}
        </Button>
      </div>

      {!isLoading && testimonials.length === 0 ? (
        <p className="mt-6 text-sm text-text-secondary">{m.profile_testimonials_empty()}</p>
      ) : null}

      {testimonials.length > 0 ? (
        <div className="mt-6 space-y-3">
          {testimonials.map((testimonial) => (
            <article key={testimonial.id} className="rounded-2xl border border-border px-5 py-4">
              <p className="text-sm leading-6 text-foreground">{testimonial.content}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{testimonial.authorName}</p>
                  {testimonial.contact ? (
                    <p className="mt-1 text-xs text-text-secondary">{testimonial.contact}</p>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => startEditing(testimonial)}
                  >
                    {m.common_edit()}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setTestimonialToDelete(testimonial)}
                  >
                    {m.common_delete()}
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-popup-foreground">
              {editingId !== null
                ? m.profile_testimonials_edit_title()
                : m.profile_testimonials_new_title()}
            </DialogTitle>
            <DialogDescription className="text-popup-text-muted">
              {m.profile_testimonials_dialog_description()}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Input
              label={m.profile_testimonials_author_label()}
              labelClassName="text-popup-foreground"
              value={authorName}
              maxLength={255}
              variant="dark"
              onChange={(event) => setAuthorName(event.target.value)}
            />
            <Input
              label={m.profile_testimonials_contact_label()}
              labelClassName="text-popup-foreground"
              value={contact}
              maxLength={255}
              placeholder={m.profile_testimonials_contact_placeholder()}
              variant="dark"
              onChange={(event) => setContact(event.target.value)}
            />
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-popup-foreground">
                {m.profile_testimonials_content_label()}
              </span>
              <Textarea
                value={content}
                maxLength={2000}
                variant="dark"
                onChange={(event) => setContent(event.target.value)}
                placeholder={m.profile_testimonials_content_placeholder()}
              />
            </label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost-dark"
              disabled={isSaving}
              onClick={() => handleDialogOpenChange(false)}
            >
              {m.common_cancel()}
            </Button>
            <Button
              type="button"
              variant="light"
              disabled={!isValid || isSaving}
              onClick={() => void handleSave()}
            >
              {isSaving
                ? m.common_saving()
                : editingId !== null
                  ? m.common_update()
                  : m.profile_testimonials_add()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={testimonialToDelete !== null}
        title={m.profile_testimonials_delete_confirm_title({
          name: testimonialToDelete?.authorName ?? ""
        })}
        description={m.profile_testimonials_delete_confirm_description()}
        confirmLabel={m.common_delete()}
        variant="destructive"
        isLoading={isDeleting}
        onOpenChange={handleDeleteDialogOpenChange}
        onConfirm={handleDelete}
      />
    </section>
  );
}
