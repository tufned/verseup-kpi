import { Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import type { PublicStaffAccessDto } from "@verseup/core";
import { useEffect, useRef, useState } from "react";
import { fetchPublicStaff, usePublicStaffStore } from "~/entities/staff";
import { fetchPublicStaffAccess } from "~/entities/staff";
import { AppointmentDetailDrawerHost } from "~/widgets/appointment-details";
import { m } from "~/paraglide/messages";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import { SEO, SITE_URL } from "~/shared/config/constants/seo";
import {
  languageToLocale,
  setServerLocaleFromLanguage,
  useSyncedEntityLocale
} from "~/shared/lib/i18n/entity-locale";
import { buildApiUrl } from "~/shared/lib/http-client";
import { validateStaffPageSearch } from "~/shared/lib/router/staff-page-search";
import logger from "~/shared/lib/utils/logger";
import {
  StaffAccessChecking,
  StaffAccessGate,
  StaffGoogleLinkPrompt,
  StaffPageNotFound,
  StaffPortalSidebar
} from "~/widgets/public-staff-portal";

interface StaffPublicLoaderData {
  access: PublicStaffAccessDto | null;
}

const EMPTY_STAFF_PUBLIC_LOADER_DATA: StaffPublicLoaderData = {
  access: null
};

export const Route = createFileRoute("/s/$staffToken")({
  validateSearch: validateStaffPageSearch,
  loader: async ({ params }): Promise<StaffPublicLoaderData> => {
    try {
      const access = await fetchPublicStaffAccess(params.staffToken);
      setServerLocaleFromLanguage(access.staff?.language);

      return { access };
    } catch {
      return { access: null };
    }
  },
  head: ({ loaderData, params }) => {
    const pageUrl = `${SITE_URL}/s/${encodeURIComponent(params.staffToken)}`;
    const accessStaff = loaderData?.access?.staff;

    if (!accessStaff) {
      return {
        meta: [
          { title: "Staff page" },
          { name: "description", content: SEO.description },
          { property: "og:url", content: pageUrl },
          { name: "robots", content: "noindex,nofollow" }
        ]
      };
    }

    const title = `${accessStaff.name} — ${accessStaff.owner.displayName}`;

    return {
      meta: [
        { title },
        { name: "description", content: SEO.description },
        { property: "og:title", content: title },
        { property: "og:url", content: pageUrl },
        { name: "robots", content: "noindex,nofollow" }
      ]
    };
  },
  component: StaffPublicLayout
});

function StaffPublicLayout() {
  const loaderData = Route.useLoaderData() ?? EMPTY_STAFF_PUBLIC_LOADER_DATA;
  const { staffToken } = Route.useParams();
  const search = Route.useSearch() ?? {};
  const location = useLocation();
  const navigate = useNavigate({ from: Route.fullPath });
  const storeStaff = usePublicStaffStore((state) => state.staff);
  const setPublicStaff = usePublicStaffStore((state) => state.setStaff);
  const clearPublicStaff = usePublicStaffStore((state) => state.clearStaff);
  const accessStaffToken = loaderData.access?.staff?.publicToken ?? null;
  const staff = storeStaff?.publicToken === accessStaffToken ? storeStaff : null;
  const [isCheckingAccess, setIsCheckingAccess] = useState(Boolean(loaderData.access?.exists));
  const [isGoogleLinkPromptOpen, setIsGoogleLinkPromptOpen] = useState(false);
  const [isGoogleLinkPromptDismissed, setIsGoogleLinkPromptDismissed] = useState(false);
  const handledStaffGoogleStatusRef = useRef<string | undefined>(undefined);
  const promptedStaffTokenRef = useRef<string | null>(null);
  const entityLanguage = staff?.language ?? loaderData.access?.staff?.language;
  const locale = languageToLocale(entityLanguage);
  const staffGoogleLinkUrl = staff
    ? buildApiUrl(API_ROUTES.auth.staffGoogle(staff.publicToken, locale, location.pathname))
    : "";
  useSyncedEntityLocale(entityLanguage);

  useEffect(() => {
    return () => {
      clearPublicStaff();
    };
  }, [clearPublicStaff]);

  useEffect(() => {
    let isCancelled = false;

    if (!loaderData.access?.exists) {
      clearPublicStaff();
      setIsCheckingAccess(false);
      return;
    }

    setIsCheckingAccess(true);

    fetchPublicStaff(staffToken)
      .then((nextStaff) => {
        if (!isCancelled) {
          setPublicStaff(nextStaff);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          clearPublicStaff();
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsCheckingAccess(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [clearPublicStaff, staffToken, loaderData.access?.exists, setPublicStaff]);

  useEffect(() => {
    const staffGoogleStatus = search.staffGoogle;

    if (!staffGoogleStatus || handledStaffGoogleStatusRef.current === staffGoogleStatus) {
      return;
    }

    handledStaffGoogleStatusRef.current = staffGoogleStatus;

    if (staffGoogleStatus === "linked") {
      logger.success(m.staff_portal_google_linked());
    } else if (staffGoogleStatus === "unlinked") {
      logger.success(m.staff_portal_google_unlinked());
    } else if (staffGoogleStatus === "wrong_account") {
      logger.error(m.staff_portal_google_wrong_account());
    } else if (staffGoogleStatus === "failed") {
      logger.error(m.staff_portal_google_failed());
    }

    void navigate({
      search: () => ({}),
      replace: true
    });
  }, [navigate, search.staffGoogle]);

  useEffect(() => {
    if (!staff) {
      setIsGoogleLinkPromptOpen(false);
      return;
    }

    if (promptedStaffTokenRef.current !== staff.publicToken) {
      promptedStaffTokenRef.current = staff.publicToken;
      setIsGoogleLinkPromptDismissed(false);
    }

    if (staff.isGoogleLinked) {
      setIsGoogleLinkPromptOpen(false);
      setIsGoogleLinkPromptDismissed(false);
      return;
    }

    if (!isGoogleLinkPromptDismissed) {
      setIsGoogleLinkPromptOpen(true);
    }
  }, [staff, isGoogleLinkPromptDismissed]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {!loaderData.access?.exists ? (
        <main className="flex-1 px-6 py-8">
          <StaffPageNotFound />
        </main>
      ) : !staff && isCheckingAccess ? (
        <main className="flex-1 px-6 py-8">
          <StaffAccessChecking />
        </main>
      ) : !staff ? (
        <main className="flex-1 px-6 py-8">
          <StaffAccessGate
            access={loaderData.access}
            staffToken={staffToken}
            onAccessGranted={setPublicStaff}
          />
        </main>
      ) : (
        <div className="flex min-h-screen w-full">
          <StaffPortalSidebar staff={staff} staffToken={staffToken} />

          <main className="flex min-w-0 flex-1">
            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col">
              <Outlet />
            </div>
          </main>

          <StaffGoogleLinkPrompt
            googleLinkUrl={staffGoogleLinkUrl}
            isOpen={isGoogleLinkPromptOpen}
            onOpenChange={(isOpen) => {
              setIsGoogleLinkPromptOpen(isOpen);

              if (!isOpen) {
                setIsGoogleLinkPromptDismissed(true);
              }
            }}
          />

          <AppointmentDetailDrawerHost
            options={{
              mode: "publicStaff",
              publicStaff: {
                staffToken: staff.publicToken,
                cancellationPolicyHours: staff.owner.cancellationPolicyHours,
                timeZone: staff.timeZone
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
