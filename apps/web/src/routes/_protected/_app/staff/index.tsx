import { createFileRoute, getRouteApi, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Add01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { getUserAppAccessState, type StaffDetailDto } from "@verseup/core";
import { StaffAvatar, StaffDialog, useStaffStore } from "~/entities/staff";
import { formatStaffAmount } from "~/entities/staff/lib/format-amount";
import { selectSessionUser, useSessionStore } from "~/features/session/model";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";

const protectedRouteApi = getRouteApi("/_protected");

export const Route = createFileRoute("/_protected/_app/staff/")({
  beforeLoad: ({ context }) => {
    if (!getUserAppAccessState(context.authMe.user).hasTeamsAccess) {
      throw redirect({ to: ROUTES.appointments.index });
    }
  },
  component: StaffListPage
});

function StaffListPage() {
  const navigate = useNavigate();
  const { authMe } = protectedRouteApi.useRouteContext();
  const sessionUser = useSessionStore(selectSessionUser);
  const { staff, isLoadingStaff, loadStaff } = useStaffStore();
  const [createOpen, setCreateOpen] = useState(false);
  const staffAccess = getUserAppAccessState(sessionUser ?? authMe.user);
  const staffSeatLimit = staffAccess.staffSeatLimit;
  const isStaffLimitReached = staff.length >= staffSeatLimit;
  const canCreateStaff = !isLoadingStaff && !isStaffLimitReached;

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  function handleSaved(saved: StaffDetailDto) {
    void loadStaff();
    void navigate({ to: ROUTES.staff.detail, params: { id: String(saved.id) } });
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{m.staff_page_title()}</h1>
          <p className="mt-1 text-sm text-text-secondary">{m.staff_page_subtitle()}</p>
          <p className="mt-2 text-xs font-semibold text-text-secondary">
            {m.staff_seats_label({ used: staff.length, limit: staffSeatLimit })}
          </p>
          {isStaffLimitReached ? (
            <p className="mt-1 text-xs font-medium text-text-tertiary">
              {m.staff_seats_limit_reached()}
            </p>
          ) : null}
        </div>
        <Button onClick={() => setCreateOpen(true)} disabled={!canCreateStaff}>
          <Icon icon={Add01Icon} size={16} />
          {m.staff_new()}
        </Button>
      </div>

      {isLoadingStaff && staff.length === 0 ? (
        <div className="flex justify-center py-20">
          <Loader size="lg" />
        </div>
      ) : staff.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-border py-20 text-center corner-superellipse/1.5">
          <Icon icon={UserGroupIcon} size={36} className="text-text-secondary opacity-40" />
          <p className="text-base text-text-secondary">{m.staff_empty()}</p>
          <Button onClick={() => setCreateOpen(true)} disabled={!canCreateStaff}>
            <Icon icon={Add01Icon} size={16} />
            {m.staff_new()}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {staff.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() =>
                navigate({ to: ROUTES.staff.detail, params: { id: String(member.id) } })
              }
              className="flex w-full items-center justify-between gap-4 rounded-3xl bg-background-secondary px-5 py-4 text-left transition-colors corner-superellipse/1.25 hover:bg-background-secondary-hover cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3">
                <StaffAvatar avatar={member.avatar} name={member.name} className="size-11" />
                <div className="min-w-0">
                  <span className="truncate font-medium text-foreground">{member.name}</span>
                  <p className="mt-0.5 text-sm text-text-secondary">
                    {m.staff_clients_count({ count: member.clientsCount })}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold text-foreground">
                  {formatStaffAmount(member.pendingAmount, member.currency)}
                </p>
                <p className="text-xs text-text-secondary">{m.staff_pending_label()}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      <StaffDialog
        isOpen={createOpen}
        staff={null}
        onOpenChange={setCreateOpen}
        onSaved={handleSaved}
      />
    </div>
  );
}
