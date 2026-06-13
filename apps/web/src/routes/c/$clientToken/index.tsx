import { ArrowDown01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Link, createFileRoute, getRouteApi, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { usePublicClientStore } from "~/entities/client";
import { ClientOfferingsSection } from "~/entities/client-offerings";
import { SimpleNoteEditor } from "~/features/note-editor";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { LinkBadge } from "~/shared/ui/components/link-badge";
import { PublicClientAppointmentsSection } from "~/widgets/public-client-appointments";
import { PublicClientPaymentSuccessDialog } from "~/widgets/public-client-payment-success";
import { ClientPublicHeader } from "~/widgets/public-client-portal";

export const Route = createFileRoute("/c/$clientToken/")({
  component: ClientPublicPage
});

const clientPublicRouteApi = getRouteApi("/c/$clientToken");

function ClientPublicPage() {
  const loaderData = clientPublicRouteApi.useLoaderData();
  const storeClient = usePublicClientStore((state) => state.client);
  const client =
    storeClient?.publicToken === loaderData?.access?.client?.publicToken ? storeClient : null;
  const search = clientPublicRouteApi.useSearch() ?? {};
  const navigate = useNavigate({ from: Route.fullPath });
  const [isNotesOpen, setIsNotesOpen] = useState(true);
  const isPaymentSuccessDialogOpen = search.payment === "confirmed";

  if (!client) {
    return null;
  }

  function handlePaymentSuccessDialogChange(isOpen: boolean) {
    if (isOpen) {
      return;
    }

    void navigate({
      search: () => ({}),
      replace: true
    });
  }

  return (
    <>
      <ClientPublicHeader client={client} />

      <p className="mt-10 text-base font-medium text-primary">{m.client_page_offerings_title()}</p>

      <ClientOfferingsSection
        client={client}
        groups={client.groups}
        className="mt-3 px-0 pb-0"
        emptyMessage={m.client_page_offerings_empty()}
        showMoreAction={false}
        linkGroups={false}
        renderDetails={(_, relatedGroup) =>
          relatedGroup && relatedGroup.links && relatedGroup.links.length > 0 ? (
            <section
              className="rounded-2xl border border-border bg-background px-4 py-3"
              aria-label={m.client_page_group_links_label({ group: relatedGroup.title })}
            >
              <p className="text-xs font-medium text-text-secondary">
                {m.client_page_group_links_label({ group: relatedGroup.title })}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {relatedGroup.links.map((link) => (
                  <LinkBadge key={link} href={link} />
                ))}
              </div>
            </section>
          ) : null
        }
        renderAction={(clientOffering) => (
          <Button
            asChild
            variant={clientOffering.balance === 0 ? "accent-secondary" : "outline"}
            size="sm"
            className="w-full px-3! py-5 sm:w-auto"
          >
            <Link
              to={ROUTES.profile.checkout}
              params={{
                publicSlug: client.tutor.publicSlug,
                offeringId: String(clientOffering.offeringId)
              }}
              search={{ clientToken: client.publicToken }}
            >
              {m.client_page_pay()}
              <Icon icon={ArrowRight01Icon} />
            </Link>
          </Button>
        )}
      />

      {client.publicNote && client.publicNote.trim().length > 0 && (
        <section className="mt-10">
          <button
            type="button"
            onClick={() => setIsNotesOpen((open) => !open)}
            aria-expanded={isNotesOpen}
            className="group flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left hover:bg-background-secondary"
          >
            <Icon
              icon={ArrowDown01Icon}
              className={cn(
                "size-6 shrink-0 text-text-secondary transition-transform duration-200 group-hover:text-primary",
                isNotesOpen && "rotate-180"
              )}
            />
            <span className="text-base font-medium text-primary">{m.client_page_note_title()}</span>
          </button>
          <div
            className={cn(
              "grid transition-[grid-template-rows] duration-200 ease-out",
              isNotesOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            )}
          >
            <div className="overflow-hidden">
              <div className="mt-1 rounded-2xl border border-border bg-background px-4 py-3">
                <SimpleNoteEditor
                  value={client.publicNote}
                  editable={false}
                  decorateLinks
                  placeholder=""
                  editorClassName="text-[15px] leading-7"
                  minHeightClassName="min-h-0"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      <PublicClientAppointmentsSection client={client} className="mt-10" />

      <PublicClientPaymentSuccessDialog
        isOpen={isPaymentSuccessDialogOpen}
        onOpenChange={handlePaymentSuccessDialogChange}
      />
    </>
  );
}
