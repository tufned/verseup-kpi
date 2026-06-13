import { Link, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Add01Icon,
  Delete02Icon,
  InstagramIcon,
  Mail01Icon,
  Payment02Icon,
  PencilEdit02Icon,
  TelegramIcon,
  WhatsappIcon
} from "@hugeicons/core-free-icons";
import type {
  StaffAssignableTargetDto,
  StaffAssignmentMutationDto,
  StaffDetailDto,
  StaffEarningDto,
  StaffOfferingRateDto
} from "@verseup/core";
import { StaffCompensationMode, StaffEarningStatus, getUserAppAccessState } from "@verseup/core";
import {
  StaffAssignmentAvatars,
  StaffAvatar,
  StaffAssignmentPicker,
  StaffDialog,
  StaffEarningDialog,
  StaffEarningsList,
  StaffSharePopover,
  assignStaffTarget,
  deleteStaff,
  fetchAssignableTargets,
  fetchStaffById,
  fetchStaffEarnings,
  markStaffEarningsPaid,
  saveStaffNote,
  unassignStaffTarget,
  useStaffStore
} from "~/entities/staff";
import { formatStaffAmount } from "~/entities/staff/lib/format-amount";
import {
  buildStaffPayrollMonthOptions,
  filterStaffEarningsByMonth,
  formatStaffAmountTotals,
  formatStaffPayrollMonth,
  getCurrentStaffPayrollMonthKey,
  getStaffEarningMonthKey,
  getStaffEarningTotals
} from "~/entities/staff/lib/payroll-earnings";
import { PrivateNotePanel, useAutosaveNote } from "~/features/note-editor";
import { Badge } from "~/shared/ui/components/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "~/shared/ui/components/breadcrumb";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";
import { Logo } from "~/shared/ui/components/logo";
import { ProtectedConfirmDialog } from "~/shared/ui/components/protected-confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";

const CONTACT_LINK_CLASSNAME =
  "flex items-center gap-1.5 rounded-xl border border-border px-2.5 py-1 text-sm font-medium text-foreground transition-colors hover:bg-background-secondary";
const CONTACT_ICON_CLASSNAME = "text-text-secondary";

function stripLeadingAt(value: string): string {
  return value.replace(/^@/, "");
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function formatCompensationValue(compensation: StaffOfferingRateDto): string {
  if (compensation.mode === StaffCompensationMode.Percent) {
    return `${compensation.value}%`;
  }

  return formatStaffAmount(compensation.value, compensation.currency);
}

export const Route = createFileRoute("/_protected/_app/staff/$id")({
  beforeLoad: ({ context }) => {
    if (!getUserAppAccessState(context.authMe.user).hasTeamsAccess) {
      throw redirect({ to: ROUTES.appointments.index });
    }
  },
  component: StaffDetailPage
});

function StaffDetailPage() {
  const navigate = useNavigate();
  const { id } = Route.useParams();
  const staffId = parseInt(id, 10);
  const { loadStaff, removeStaff } = useStaffStore();

  const [staff, setStaff] = useState<StaffDetailDto | null>(null);
  const [earnings, setEarnings] = useState<StaffEarningDto[]>([]);
  const [targets, setTargets] = useState<StaffAssignableTargetDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [markPaidConfirmOpen, setMarkPaidConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMarkingPaid, setIsMarkingPaid] = useState(false);
  const [isUpdatingAssignments, setIsUpdatingAssignments] = useState(false);
  const [pendingUnassign, setPendingUnassign] = useState<StaffAssignmentMutationDto | null>(null);
  const [earningOpen, setEarningOpen] = useState(false);
  const [selectedPayrollMonth, setSelectedPayrollMonth] = useState(getCurrentStaffPayrollMonthKey);

  const loadTargets = useCallback(async () => {
    try {
      setTargets(await fetchAssignableTargets());
    } catch {
      setTargets([]);
    }
  }, []);

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      const [detail, earningsList] = await Promise.all([
        fetchStaffById(staffId),
        fetchStaffEarnings(staffId),
        loadTargets()
      ]);
      setStaff(detail);
      setEarnings(earningsList);
    } catch {
      setStaff(null);
    } finally {
      setIsLoading(false);
    }
  }, [staffId, loadTargets]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function handleAssign(mutation: StaffAssignmentMutationDto) {
    setIsUpdatingAssignments(true);
    try {
      setStaff(await assignStaffTarget(staffId, mutation));
      await loadTargets();
      void loadStaff();
    } finally {
      setIsUpdatingAssignments(false);
    }
  }

  async function handleConfirmUnassign() {
    if (!pendingUnassign) return;

    setIsUpdatingAssignments(true);
    try {
      setStaff(await unassignStaffTarget(staffId, pendingUnassign));
      await loadTargets();
      void loadStaff();
      setPendingUnassign(null);
    } finally {
      setIsUpdatingAssignments(false);
    }
  }

  function handleEarningSaved(updated: StaffEarningDto[]) {
    setEarnings(updated);
    if (updated[0]) {
      setSelectedPayrollMonth(getStaffEarningMonthKey(updated[0].createdAt));
    }
    void reload();
    void loadStaff();
  }

  const payrollMonthOptions = useMemo(
    () => buildStaffPayrollMonthOptions(earnings, selectedPayrollMonth),
    [earnings, selectedPayrollMonth]
  );
  const selectedMonthEarnings = useMemo(
    () => filterStaffEarningsByMonth(earnings, selectedPayrollMonth),
    [earnings, selectedPayrollMonth]
  );

  const saveNote = useCallback(
    async (value: string) => {
      const updated = await saveStaffNote(staffId, value || null);
      setStaff(updated);
    },
    [staffId]
  );

  const { note, isSavingNote, handleNoteChange } = useAutosaveNote({
    initialValue: staff?.adminNote ?? "",
    resetKey: staffId,
    onSave: saveNote
  });

  async function handleMarkAllPaid() {
    const accruedIds = selectedMonthEarnings
      .filter((earning) => earning.status === StaffEarningStatus.Accrued)
      .map((earning) => earning.id);

    if (accruedIds.length === 0) {
      setMarkPaidConfirmOpen(false);
      return;
    }

    setIsMarkingPaid(true);
    try {
      const updated = await markStaffEarningsPaid(staffId, accruedIds);
      setEarnings(updated);
      await reload();
      void loadStaff();
      setMarkPaidConfirmOpen(false);
    } finally {
      setIsMarkingPaid(false);
    }
  }

  async function handleDelete() {
    setIsDeleting(true);
    try {
      await deleteStaff(staffId);
      removeStaff(staffId);
      setDeleteOpen(false);
      await navigate({ to: ROUTES.staff.index });
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading && !staff) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <Loader size="lg" />
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8">
        <Logo icon ariaHidden className="h-10 opacity-20" />
        <p className="text-base text-text-secondary">{m.staff_not_found()}</p>
      </div>
    );
  }

  const hasAccrued = selectedMonthEarnings.some(
    (earning) => earning.status === StaffEarningStatus.Accrued
  );
  const accruedTotals = getStaffEarningTotals(
    selectedMonthEarnings,
    StaffEarningStatus.Accrued,
    staff.earningsSummary.currency
  );
  const paidTotals = getStaffEarningTotals(
    selectedMonthEarnings,
    StaffEarningStatus.Paid,
    staff.earningsSummary.currency
  );

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="px-8 pt-6 pb-6">
        <Breadcrumb className="mb-5">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to={ROUTES.staff.index}>{m.staff_page_title()}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{staff.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex flex-col-reverse flex-wrap gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-5">
            <StaffAvatar avatar={staff.avatar} name={staff.name} className="size-20" />

            <div className="min-w-0 flex-1">
              <h1 className="mb-2 truncate text-2xl leading-tight font-semibold text-foreground">
                {staff.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                {staff.telegram && (
                  <a
                    href={`https://t.me/${stripLeadingAt(staff.telegram)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={CONTACT_LINK_CLASSNAME}
                  >
                    <Icon icon={TelegramIcon} size={14} className={CONTACT_ICON_CLASSNAME} />
                    {staff.telegram}
                  </a>
                )}
                {staff.instagram && (
                  <a
                    href={`https://instagram.com/${stripLeadingAt(staff.instagram)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={CONTACT_LINK_CLASSNAME}
                  >
                    <Icon icon={InstagramIcon} size={14} className={CONTACT_ICON_CLASSNAME} />
                    {staff.instagram}
                  </a>
                )}
                {staff.whatsapp && (
                  <a
                    href={`https://wa.me/${digitsOnly(staff.whatsapp)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={CONTACT_LINK_CLASSNAME}
                  >
                    <Icon icon={WhatsappIcon} size={14} className={CONTACT_ICON_CLASSNAME} />
                    {staff.whatsapp}
                  </a>
                )}
                {staff.email && (
                  <a href={`mailto:${staff.email}`} className={CONTACT_LINK_CLASSNAME}>
                    <Icon icon={Mail01Icon} size={14} className={CONTACT_ICON_CLASSNAME} />
                    {staff.email}
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:justify-end">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditOpen(true)}
                    aria-label={m.common_edit()}
                  >
                    <Icon icon={PencilEdit02Icon} size={18} />
                    {m.common_edit()}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{m.common_edit()}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <StaffSharePopover staff={staff} />
          </div>
        </div>

        {staff.compensations.length > 0 ? (
          <div className="my-3 flex max-w-full flex-wrap items-center gap-2">
            {staff.compensations.map((compensation) => {
              const isUnset = compensation.value === 0;

              return (
                <Badge
                  key={compensation.offeringId}
                  variant="outline"
                  className={
                    isUnset
                      ? "max-w-full border-yellow-400/50 bg-yellow-400/15 text-yellow-700 text-sm"
                      : "max-w-full border-accent-secondary-color/25 bg-accent-secondary-color/10 text-accent-secondary-color text-sm"
                  }
                >
                  <span className="shrink-0">{m.staff_compensation_title()}</span>
                  <span aria-hidden>·</span>
                  <span className="max-w-[12rem] truncate">{compensation.offeringTitle}</span>
                  <span className="shrink-0">{formatCompensationValue(compensation)}</span>
                </Badge>
              );
            })}
          </div>
        ) : null}
      </div>

      <section className="px-8 pb-6">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold tracking-wide text-text-secondary">
            {m.staff_payroll_title()}
          </h2>
          <Select value={selectedPayrollMonth} onValueChange={setSelectedPayrollMonth}>
            <SelectTrigger className="h-10 w-full sm:w-48" aria-label={m.staff_payroll_title()}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {payrollMonthOptions.map((month) => (
                <SelectItem key={month} value={month}>
                  {formatStaffPayrollMonth(month)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border bg-background-secondary p-4 corner-superellipse/1.25">
            <p className="text-xs text-text-secondary">{m.staff_payroll_accrued()}</p>
            <p className="mt-1 text-lg font-semibold text-foreground">
              {formatStaffAmountTotals(accruedTotals, staff.earningsSummary.currency)}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-background-secondary p-4 corner-superellipse/1.25">
            <p className="text-xs text-text-secondary">{m.staff_payroll_paid()}</p>
            <p className="mt-1 text-lg font-semibold text-foreground">
              {formatStaffAmountTotals(paidTotals, staff.earningsSummary.currency)}
            </p>
          </div>
        </div>
        {hasAccrued && (
          <div className="flex justify-center mt-3">
            <Button disabled={isMarkingPaid} onClick={() => setMarkPaidConfirmOpen(true)}>
              {isMarkingPaid ? m.common_saving() : m.staff_mark_paid()}
              <Icon icon={Payment02Icon} className="size-5.5" strokeWidth={1.6} />
            </Button>
          </div>
        )}
      </section>

      <section className="px-8 pb-6">
        <PrivateNotePanel
          key={staff.id}
          value={note}
          isSaving={isSavingNote}
          onChange={handleNoteChange}
          label={m.staff_tab_note()}
          addLabel={m.appointment_private_note_add()}
          placeholder={m.staff_note_placeholder()}
        />
      </section>

      <section className="flex-1 px-8 pb-8">
        <Tabs defaultValue="assignments" className="flex-1 gap-0">
          <TabsList variant="line" className="gap-6 p-0">
            <TabsTrigger value="assignments">{m.staff_tab_assignments()}</TabsTrigger>
            <TabsTrigger value="earnings">{m.staff_tab_earnings()}</TabsTrigger>
          </TabsList>

          <TabsContent value="assignments" className="mt-0 space-y-3 py-6">
            <div className="flex">
              <StaffAssignmentPicker
                targets={targets}
                onSelect={handleAssign}
                disabled={isUpdatingAssignments}
              />
            </div>

            {staff.assignments.length === 0 ? (
              <p className="text-sm text-text-secondary">{m.staff_assignments_empty()}</p>
            ) : (
              <div className="space-y-3">
                {staff.assignments.map((assignment) => {
                  const linkClassName =
                    "flex min-w-0 items-center gap-3 rounded-xl transition-opacity hover:opacity-70 [&:hover_p:first-child]:underline";
                  const linkContent = (
                    <>
                      <StaffAssignmentAvatars members={assignment.members} size={36} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {assignment.subtitle}
                        </p>
                        <p className="truncate text-xs text-text-secondary">{assignment.title}</p>
                      </div>
                    </>
                  );

                  return (
                    <div
                      key={`${assignment.kind}-${assignment.id}`}
                      className="flex items-center justify-between gap-4 rounded-2xl bg-background-secondary px-5 py-3.5 corner-superellipse/1.25"
                    >
                      {assignment.kind === "group" ? (
                        <Link
                          to={ROUTES.groups}
                          params={{ id: String(assignment.id) }}
                          className={linkClassName}
                        >
                          {linkContent}
                        </Link>
                      ) : (
                        <Link
                          to={ROUTES.clients}
                          params={{ id: String(assignment.members[0]?.id ?? assignment.id) }}
                          className={linkClassName}
                        >
                          {linkContent}
                        </Link>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={m.common_remove()}
                        disabled={isUpdatingAssignments}
                        onClick={() =>
                          setPendingUnassign({ kind: assignment.kind, id: assignment.id })
                        }
                      >
                        <Icon icon={Delete02Icon} size={16} />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="earnings" className="mt-0 space-y-3 py-6">
            <div className="flex">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEarningOpen(true)}
              >
                <Icon icon={Add01Icon} size={16} />
                {m.staff_earning_add()}
              </Button>
            </div>

            <StaffEarningsList earnings={selectedMonthEarnings} />
          </TabsContent>
        </Tabs>
      </section>

      <StaffDialog
        isOpen={editOpen}
        staff={staff}
        onOpenChange={setEditOpen}
        onSaved={(saved) => {
          setStaff(saved);
          void loadStaff();
        }}
        onDelete={() => {
          setEditOpen(false);
          setDeleteOpen(true);
        }}
      />

      <ProtectedConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={m.staff_delete_confirm_title()}
        description={m.staff_delete_confirm_description()}
        confirmLabel={m.common_delete()}
        confirmationValue={staff.name}
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={pendingUnassign !== null}
        onOpenChange={(open) => {
          if (!open) setPendingUnassign(null);
        }}
        title={m.staff_assignment_remove_confirm_title()}
        description={m.staff_assignment_remove_confirm_description()}
        confirmLabel={m.common_remove()}
        variant="destructive"
        isLoading={isUpdatingAssignments}
        onConfirm={handleConfirmUnassign}
      />

      <ConfirmDialog
        open={markPaidConfirmOpen}
        onOpenChange={setMarkPaidConfirmOpen}
        title={m.staff_mark_paid_confirm_title()}
        confirmLabel={m.staff_mark_paid()}
        isLoading={isMarkingPaid}
        onConfirm={handleMarkAllPaid}
      />

      <StaffEarningDialog
        isOpen={earningOpen}
        staffId={staffId}
        onOpenChange={setEarningOpen}
        onSaved={handleEarningSaved}
      />
    </div>
  );
}
