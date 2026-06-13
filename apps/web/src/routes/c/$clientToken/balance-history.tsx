import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { usePublicClientStore } from "~/entities/client";
import { m } from "~/paraglide/messages";
import { ClientBalanceHistoryTab } from "~/widgets/client-balance-history";

export const Route = createFileRoute("/c/$clientToken/balance-history")({
  component: ClientPublicBalanceHistoryPage
});

const clientPublicRouteApi = getRouteApi("/c/$clientToken");

function ClientPublicBalanceHistoryPage() {
  const loaderData = clientPublicRouteApi.useLoaderData();
  const storeClient = usePublicClientStore((state) => state.client);
  const client =
    storeClient?.publicToken === loaderData?.access?.client?.publicToken ? storeClient : null;

  if (!client) {
    return null;
  }

  return (
    <section className="mt-10">
      <h1 className="text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
        {m.student_tab_balance_history()}
      </h1>
      <div className="mt-6">
        <ClientBalanceHistoryTab clientToken={client.publicToken} />
      </div>
    </section>
  );
}
