import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { PublicClientCheckoutDto } from "@verseup/core";
import { fetchPublicClientCheckout } from "~/entities/client";
import { fetchPublicProfile } from "~/entities/user";
import type { PublicProfileResponse } from "~/entities/user/types/user.types";
import ROUTES from "~/shared/config/app/routes.config";
import {
  setServerLocaleFromLanguage,
  useSyncedEntityLocale
} from "~/shared/lib/i18n/entity-locale";
import { getResponseStatus } from "~/shared/lib/http-errors";
import { validateCheckoutSearch } from "~/shared/lib/router/checkout-search";
import {
  CheckoutLoading,
  CheckoutPage,
  CheckoutPageNotFound,
  buildCheckoutHead,
  findCheckoutOffering,
  useCheckoutFlow,
  type CheckoutSearchUpdate
} from "~/widgets/checkout";

interface CheckoutRouteLoaderData {
  profile: PublicProfileResponse | null;
  clientCheckout: PublicClientCheckoutDto | null;
}

export const Route = createFileRoute("/me/$publicSlug/$offeringId/checkout/")({
  validateSearch: validateCheckoutSearch,
  loaderDeps: ({ search }) => ({
    clientToken: search?.clientToken
  }),
  loader: async ({ params, deps }): Promise<CheckoutRouteLoaderData> => {
    const profile = await fetchPublicProfileOrNull(params.publicSlug);

    if (!profile) {
      return { profile: null, clientCheckout: null };
    }

    const clientCheckout = deps.clientToken
      ? await fetchClientCheckoutOrNull(deps.clientToken)
      : null;

    setServerLocaleFromLanguage(
      deps.clientToken ? clientCheckout?.language : profile.user.language
    );

    return { profile, clientCheckout };
  },
  head: buildCheckoutHead,
  component: PaymentRoute
});

function PaymentRoute() {
  const { offeringId } = Route.useParams();
  const search = Route.useSearch() ?? {};
  const navigate = useNavigate({ from: Route.fullPath });
  const loaderData = Route.useLoaderData();
  const profile = loaderData.profile;
  const offering = findCheckoutOffering(profile, offeringId);
  useSyncedEntityLocale(
    search.clientToken ? loaderData.clientCheckout?.language : profile?.user.language
  );
  const checkout = useCheckoutFlow({
    profile,
    offeringId: Number(offeringId),
    offering,
    initialClientData: loaderData.clientCheckout,
    search,
    updateSearch: updateCheckoutSearch,
    redirectToClientPage
  });

  async function updateCheckoutSearch(next: CheckoutSearchUpdate) {
    await navigate({
      search: (previous) => ({
        ...(previous?.clientToken ? { clientToken: previous.clientToken } : {}),
        ...(next.unitsCount !== undefined ? { unitsCount: next.unitsCount } : {}),
        ...(next.step ? { step: next.step } : {})
      })
    });
  }

  async function redirectToClientPage(clientToken: string) {
    const href = `${ROUTES.clientPage.replace("$clientToken", encodeURIComponent(clientToken))}?payment=confirmed`;

    await navigate({
      href,
      replace: true
    });
  }

  if (checkout.status === "not-found") {
    return <CheckoutPageNotFound />;
  }

  if (checkout.status === "loading") {
    return <CheckoutLoading />;
  }

  return <CheckoutPage state={checkout.state} actions={checkout.actions} />;
}

async function fetchPublicProfileOrNull(publicSlug: string): Promise<PublicProfileResponse | null> {
  try {
    return await fetchPublicProfile(publicSlug);
  } catch (error) {
    if (getResponseStatus(error) === 404) {
      return null;
    }

    throw error;
  }
}

async function fetchClientCheckoutOrNull(
  clientToken: string
): Promise<PublicClientCheckoutDto | null> {
  try {
    return await fetchPublicClientCheckout(clientToken);
  } catch (error) {
    if (getResponseStatus(error) === 404) {
      return null;
    }

    throw error;
  }
}
