import { createFileRoute, redirect } from "@tanstack/react-router";
import ROUTES from "~/shared/config/app/routes.config";

export const Route = createFileRoute("/en")({
  beforeLoad: () => {
    throw redirect({ to: ROUTES.landing });
  }
});
