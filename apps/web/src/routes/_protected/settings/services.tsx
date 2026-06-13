import {
  Calendar03Icon,
  Clock01Icon,
  CoinsDollarIcon,
  PackageIcon,
  PlusSignIcon,
  Tag01Icon,
  UserGroupIcon,
  UserIcon
} from "@hugeicons/core-free-icons";
import { OfferingBillingMode, OfferingType, type OfferingDto } from "@verseup/core";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  OfferingActionsPopover,
  OfferingDialog,
  deleteOffering,
  fetchMyOfferings,
  formatPrice,
  getPackageSummary,
  getSubscriptionPlanSummary,
  updateOffering
} from "~/entities/offering";
import { m } from "~/paraglide/messages";
import { getResponseStatus } from "~/shared/lib/http-errors";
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
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";
import { Tabs, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";

export const Route = createFileRoute("/_protected/settings/services")({
  component: ServicesSettingsPage
});

function getOfferingTypeLabel(type: OfferingDto["type"]) {
  return type === OfferingType.Group
    ? m.lesson_types_type_group()
    : m.lesson_types_type_individual();
}

function ServicesSettingsPage() {
  const [offerings, setOfferings] = useState<OfferingDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOffering, setEditingOffering] = useState<OfferingDto | null>(null);
  const [offeringToDelete, setOfferingToDelete] = useState<OfferingDto | null>(null);
  const [isDeleteBlockedDialogOpen, setIsDeleteBlockedDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    void loadOfferings();
  }, []);

  async function loadOfferings() {
    setIsLoading(true);

    try {
      const response = await fetchMyOfferings();
      setOfferings(response);
    } catch (error) {
      console.error("Failed to load offerings", error);
    } finally {
      setIsLoading(false);
    }
  }

  function openCreateDialog() {
    setEditingOffering(null);
    setIsDialogOpen(true);
  }

  function openEditDialog(offering: OfferingDto) {
    setEditingOffering(offering);
    setIsDialogOpen(true);
  }

  async function handleDelete(offeringId: number) {
    setIsDeleting(true);

    try {
      await deleteOffering(offeringId);
      setOfferings((currentOfferings) =>
        currentOfferings.filter((offering) => offering.id !== offeringId)
      );
    } catch (error) {
      if (getResponseStatus(error) === 409) {
        setIsDeleteBlockedDialogOpen(true);
        return;
      }

      logger.error(error);
    } finally {
      setIsDeleting(false);
      setOfferingToDelete(null);
    }
  }

  async function handleToggleActive(offering: OfferingDto, isActive: boolean) {
    try {
      const updatedOffering = await updateOffering(offering.id, { isActive });
      handleOfferingChanged(updatedOffering);
    } catch (error) {
      console.error("Failed to toggle offering", error);
    }
  }

  const hasOfferings = offerings.length > 0;

  function handleDialogOpenChange(isOpen: boolean) {
    setIsDialogOpen(isOpen);

    if (!isOpen) {
      setEditingOffering(null);
    }
  }

  function handleOfferingSaved(savedOffering: OfferingDto, action: "created" | "updated") {
    if (action === "updated") {
      setOfferings((currentOfferings) =>
        currentOfferings.map((offering) =>
          offering.id === savedOffering.id ? savedOffering : offering
        )
      );
      return;
    }
    setOfferings((currentOfferings) => [...currentOfferings, savedOffering]);
  }

  function handleOfferingChanged(updatedOffering: OfferingDto) {
    setOfferings((currentOfferings) =>
      currentOfferings.map((offering) =>
        offering.id === updatedOffering.id ? updatedOffering : offering
      )
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              {m.page_lesson_types_title()}
            </h1>
          </div>

          <Button onClick={openCreateDialog}>
            <Icon icon={PlusSignIcon} size={14} />
            {m.lesson_types_new()}
          </Button>
        </div>

        {isLoading ? (
          <div className="mt-10 flex justify-center">
            <Loader size="lg" />
          </div>
        ) : hasOfferings ? (
          <div className="mt-8 grid gap-4 xl:grid-cols-2">
            {offerings.map((offering) => {
              const isSubscription = offering.billingMode === OfferingBillingMode.Subscription;
              const isGroup = offering.type === OfferingType.Group;
              const metadata = [
                {
                  key: "price",
                  icon: CoinsDollarIcon,
                  label: isSubscription
                    ? m.profile_public_price_label()
                    : m.lesson_types_price_per_lesson(),
                  value: formatPrice(offering.price, offering.currency)
                },
                {
                  key: "format",
                  icon: isGroup ? UserGroupIcon : UserIcon,
                  label: m.profile_public_offering_type_label(),
                  value: getOfferingTypeLabel(offering.type)
                },
                isSubscription
                  ? {
                      key: "subscription",
                      icon: Calendar03Icon,
                      label: m.profile_public_subscription_label(),
                      value: getSubscriptionPlanSummary(offering)
                    }
                  : {
                      key: "packages",
                      icon: PackageIcon,
                      label: m.profile_public_package_label(),
                      value: m.profile_public_package_values({
                        values: getPackageSummary(offering)
                      })
                    },
                !isSubscription && offering.duration !== null
                  ? {
                      key: "duration",
                      icon: Clock01Icon,
                      label: m.profile_public_duration_label(),
                      value: m.profile_public_service_duration({ duration: offering.duration })
                    }
                  : null
              ].filter((item) => item !== null);

              return (
                <article
                  key={offering.id}
                  className="flex min-h-[340px] flex-col rounded-[28px] bg-background-secondary px-5 py-5 transition-colors hover:bg-background-secondary-hover"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Tabs
                        value={offering.isActive ? "on" : "off"}
                        onValueChange={(value) => {
                          const nextIsActive = value === "on";

                          if (nextIsActive !== offering.isActive) {
                            void handleToggleActive(offering, nextIsActive);
                          }
                        }}
                        className="mb-4 w-fit gap-0"
                      >
                        <TabsList aria-label={m.lesson_types_show_on_profile()}>
                          <TabsTrigger
                            value="off"
                            className="min-w-14 text-sm data-[state=active]:bg-status-canceled/16 data-[state=active]:text-status-canceled border data-[state=active]:border-status-canceled/60"
                          >
                            {m.common_off()}
                          </TabsTrigger>
                          <TabsTrigger
                            value="on"
                            className="min-w-14 text-sm data-[state=active]:bg-status-done/12 data-[state=active]:text-status-done border data-[state=active]:border-status-done/60"
                          >
                            {m.common_on()}
                          </TabsTrigger>
                        </TabsList>
                      </Tabs>

                      <h2 className="text-xl leading-tight font-semibold text-foreground">
                        {offering.title}
                      </h2>

                      {offering.isFeatured ? (
                        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent-secondary-color px-3 py-1 text-xs font-semibold text-primary-foreground corner-superellipse/1.25">
                          <Icon icon={Tag01Icon} size={14} />
                          {m.profile_public_service_featured()}
                        </span>
                      ) : null}
                    </div>

                    <OfferingActionsPopover
                      offering={offering}
                      onDelete={(offeringId) => {
                        const targetOffering =
                          offerings.find((currentOffering) => currentOffering.id === offeringId) ??
                          null;
                        setOfferingToDelete(targetOffering);
                      }}
                      onEdit={openEditDialog}
                    />
                  </div>

                  <p className="mt-4 text-sm leading-6 text-text-secondary">
                    {offering.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3">
                    {metadata.map((item) => (
                      <div key={item.key} className="flex items-start gap-3 px-4 py-3">
                        <span className="flex h-full shrink-0 items-center justify-center px-1">
                          <Icon icon={item.icon} size={22} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-text-secondary">
                            {item.label}
                          </span>
                          <span className="mt-1 block text-sm leading-5 font-semibold text-foreground">
                            {item.value}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-10 rounded-3xl border border-dashed border-input p-10 text-center">
            <p className="text-base font-medium text-foreground">{m.lesson_types_empty_title()}</p>
            <p className="mt-2 text-sm text-text-secondary">{m.lesson_types_empty_description()}</p>
            <Button className="mt-6" onClick={openCreateDialog}>
              {m.lesson_types_empty_action()}
            </Button>
          </div>
        )}

        <OfferingDialog
          isOpen={isDialogOpen}
          offering={editingOffering}
          onOpenChange={handleDialogOpenChange}
          onSaved={handleOfferingSaved}
        />

        <ConfirmDialog
          open={offeringToDelete !== null}
          onOpenChange={(open) => {
            if (!open) {
              setOfferingToDelete(null);
            }
          }}
          title={m.offering_delete_confirm_title()}
          description={m.offering_delete_confirm_description()}
          confirmLabel={m.common_delete()}
          variant="destructive"
          isLoading={isDeleting}
          onConfirm={() => {
            if (offeringToDelete) {
              return handleDelete(offeringToDelete.id);
            }
          }}
        />

        <Dialog open={isDeleteBlockedDialogOpen} onOpenChange={setIsDeleteBlockedDialogOpen}>
          <DialogContent className="gap-5 p-8 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold text-popup-foreground">
                {m.offering_delete_blocked_title()}
              </DialogTitle>
              <DialogDescription className="text-sm leading-6 text-popup-text-muted">
                {m.offering_delete_blocked_description()}
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="pt-2">
              <Button variant="light" onClick={() => setIsDeleteBlockedDialogOpen(false)}>
                {m.common_close()}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
