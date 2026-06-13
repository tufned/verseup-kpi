import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { usePublicClientStore } from "~/entities/client";
import { m } from "~/paraglide/messages";
import { PublicClientVocabularySection } from "~/widgets/public-client-vocabulary";

export const Route = createFileRoute("/c/$clientToken/vocabulary")({
  component: ClientPublicVocabularyPage
});

const clientPublicRouteApi = getRouteApi("/c/$clientToken");

function ClientPublicVocabularyPage() {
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
        {m.vocabulary_student_title()}
      </h1>
      <div className="mt-6">
        <PublicClientVocabularySection token={client.publicToken} />
      </div>
    </section>
  );
}
