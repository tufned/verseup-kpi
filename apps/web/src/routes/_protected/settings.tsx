import { Outlet, createFileRoute } from "@tanstack/react-router";
import { TrialEndingDialog } from "~/widgets/app-access";
import { SettingsTabs } from "~/widgets/settings-sidebar";
import { Sidebar } from "~/widgets/sidebar";

export const Route = createFileRoute("/_protected/settings")({
  component: SettingsLayout
});

function SettingsLayout() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-8 px-5 py-6 sm:px-6 lg:flex-row lg:items-start lg:px-8 lg:py-8">
          <div className="lg:sticky lg:top-8">
            <SettingsTabs />
          </div>
          <section className="min-w-0 flex-1">
            <Outlet />
          </section>
        </div>
      </main>
      <TrialEndingDialog />
    </div>
  );
}
