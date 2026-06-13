import { createFileRoute } from "@tanstack/react-router";
import { VocabularyPage } from "~/widgets/vocabulary-page";

export const Route = createFileRoute("/_protected/_app/vocabulary/")({
  component: VocabularyRoute
});

function VocabularyRoute() {
  return <VocabularyPage />;
}
