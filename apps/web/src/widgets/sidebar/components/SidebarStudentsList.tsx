import { UserAdd01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { Button } from "~/shared/ui/components/button";
import { Icon, type IconSvgElement } from "~/shared/ui/components/icon";
import { CollapsibleGroup } from "./CollapsibleGroup";
import { StudentItem, type StudentItemLink, type StudentItemStaff } from "./StudentItem";

export interface SidebarStudentsClient {
  id: number;
  name: string;
  avatar: string | null;
  warningTooltip?: string;
  staff?: StudentItemStaff | null;
}

export interface SidebarStudentsGroup {
  id: number;
  title: string;
  offeringId: number | null;
  staff?: StudentItemStaff | null;
  members: { id: number; name: string; avatar: string | null }[];
}

export interface SidebarStudentsSection {
  id: number;
  title: string;
  icon: IconSvgElement;
  isGroupOffering: boolean;
  groups: SidebarStudentsGroup[];
  clients: SidebarStudentsClient[];
  isEmpty: boolean;
}

interface SidebarStudentsListProps {
  sections: SidebarStudentsSection[];
  clientsWithoutServices: SidebarStudentsClient[];
  clientsWithoutServicesLabel: string;
  emptyLabel: string;
  getClientLink?: (client: SidebarStudentsClient) => StudentItemLink | undefined;
  getGroupLink?: (group: SidebarStudentsGroup) => StudentItemLink | undefined;
  readOnly?: boolean;
  onCreateStudentForOffering?: (offeringId: number) => void;
  onCreateGroupForOffering?: (offeringId: number) => void;
  onCreateStudentInGroup?: (offeringId: number, groupId: number) => void;
}

export function SidebarStudentsList({
  sections,
  clientsWithoutServices,
  clientsWithoutServicesLabel,
  emptyLabel,
  getClientLink,
  getGroupLink,
  readOnly,
  onCreateStudentForOffering,
  onCreateGroupForOffering,
  onCreateStudentInGroup
}: SidebarStudentsListProps) {
  function resolveClientLink(client: SidebarStudentsClient): StudentItemLink | undefined {
    if (getClientLink) {
      return getClientLink(client);
    }

    if (readOnly) {
      return undefined;
    }

    return {
      to: ROUTES.clients,
      params: { id: String(client.id) }
    };
  }

  return (
    <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
      <div className="space-y-9 pb-12">
        {sections.map((section) => (
          <div key={section.id}>
            <div className="flex min-w-0 items-center gap-2 px-5 text-text-secondary mb-1">
              <Icon icon={section.icon} size={14} className="shrink-0" />
              <span className="truncate text-xs font-semibold tracking-wide">{section.title}</span>
            </div>

            <div className="space-y-0.5 px-2">
              {section.isGroupOffering &&
                section.groups.map((group) => (
                  <CollapsibleGroup
                    key={group.id}
                    group={group}
                    getClientLink={resolveClientLink}
                    getGroupLink={getGroupLink}
                    readOnly={readOnly}
                    onCreateStudent={readOnly ? undefined : onCreateStudentInGroup}
                  />
                ))}
              {section.clients.map((client) => {
                const link = resolveClientLink(client);

                return (
                  <StudentItem
                    key={client.id}
                    id={client.id}
                    name={client.name}
                    avatarUrl={client.avatar}
                    warningTooltip={client.warningTooltip}
                    staff={client.staff}
                    link={link}
                    readOnly={readOnly && !link}
                  />
                );
              })}
              {section.isEmpty && !readOnly ? (
                <EmptyOfferingAction
                  section={section}
                  onCreateStudentForOffering={onCreateStudentForOffering}
                  onCreateGroupForOffering={onCreateGroupForOffering}
                />
              ) : null}
            </div>
          </div>
        ))}

        {clientsWithoutServices.length > 0 && (
          <div>
            <div className="flex items-center justify-between px-5">
              <span className="truncate text-xs font-semibold tracking-wide text-text-secondary">
                {clientsWithoutServicesLabel}
              </span>
            </div>

            <div className="space-y-0.5 px-2">
              {clientsWithoutServices.map((client) => {
                const link = resolveClientLink(client);

                return (
                  <StudentItem
                    key={client.id}
                    id={client.id}
                    name={client.name}
                    avatarUrl={client.avatar}
                    link={link}
                    readOnly={readOnly && !link}
                  />
                );
              })}
            </div>
          </div>
        )}

        {sections.length === 0 && clientsWithoutServices.length === 0 && (
          <p className="px-5 py-2 text-xs text-text-secondary">{emptyLabel}</p>
        )}
      </div>
    </div>
  );
}

function EmptyOfferingAction({
  section,
  onCreateStudentForOffering,
  onCreateGroupForOffering
}: {
  section: SidebarStudentsSection;
  onCreateStudentForOffering?: (offeringId: number) => void;
  onCreateGroupForOffering?: (offeringId: number) => void;
}) {
  const action = section.isGroupOffering
    ? {
        label: m.sidebar_create_group_for_offering(),
        icon: UserGroupIcon,
        onClick: onCreateGroupForOffering
      }
    : {
        label: m.sidebar_create_student_for_offering(),
        icon: UserAdd01Icon,
        onClick: onCreateStudentForOffering
      };

  if (!action.onClick) {
    return null;
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => action.onClick?.(section.id)}
      className="mt-2 h-8 w-full justify-start rounded-2xl border-dashed px-3 text-xs text-text-secondary hover:text-primary"
    >
      <Icon icon={action.icon} size={14} />
      <span className="truncate">{action.label}</span>
    </Button>
  );
}
