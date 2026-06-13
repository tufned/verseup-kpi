import {
  InstagramIcon,
  Mail01Icon,
  PencilEdit02Icon,
  TelegramIcon,
  WhatsappIcon
} from "@hugeicons/core-free-icons";
import type { ClientDetailDto } from "@verseup/core";
import { ClientAvatar } from "~/entities/client/components/ClientAvatar";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import {
  CLIENT_PROFILE_HEADER_CONTACT_ICON_CLASSNAME,
  CLIENT_PROFILE_HEADER_CONTACT_LINK_CLASSNAME
} from "../constants";
import { digitsOnly, stripLeadingAt } from "../utils";
import { ClientSharePopover } from "./ClientSharePopover";

interface ClientProfileHeaderProps {
  client: ClientDetailDto;
  onEdit: () => void;
  openShareSignal?: number;
}

export function ClientProfileHeader({
  client,
  onEdit,
  openShareSignal
}: ClientProfileHeaderProps): React.ReactElement {
  return (
    <div className="px-8 pt-8 pb-6">
      <div className="flex flex-col-reverse flex-wrap gap-4 sm:flex-row sm:flex-wrap-reverse sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-start gap-5">
          <ClientAvatar
            avatar={client.avatar}
            name={client.name}
            seed={client.id}
            className="size-20"
          />

          <div className="min-w-0 flex-1">
            <h1 className="mb-2 truncate text-2xl leading-tight font-semibold text-foreground">
              {client.name}
            </h1>

            <div className="flex flex-wrap items-center gap-2">
              {client.telegram && (
                <a
                  href={`https://t.me/${stripLeadingAt(client.telegram)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={CLIENT_PROFILE_HEADER_CONTACT_LINK_CLASSNAME}
                >
                  <Icon
                    icon={TelegramIcon}
                    size={14}
                    className={CLIENT_PROFILE_HEADER_CONTACT_ICON_CLASSNAME}
                  />
                  {client.telegram}
                </a>
              )}
              {client.instagram && (
                <a
                  href={`https://instagram.com/${stripLeadingAt(client.instagram)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={CLIENT_PROFILE_HEADER_CONTACT_LINK_CLASSNAME}
                >
                  <Icon
                    icon={InstagramIcon}
                    size={14}
                    className={CLIENT_PROFILE_HEADER_CONTACT_ICON_CLASSNAME}
                  />
                  {client.instagram}
                </a>
              )}
              {client.whatsapp && (
                <a
                  href={`https://wa.me/${digitsOnly(client.whatsapp)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={CLIENT_PROFILE_HEADER_CONTACT_LINK_CLASSNAME}
                >
                  <Icon
                    icon={WhatsappIcon}
                    size={14}
                    className={CLIENT_PROFILE_HEADER_CONTACT_ICON_CLASSNAME}
                  />
                  {client.whatsapp}
                </a>
              )}
              {client.email && (
                <a
                  href={`mailto:${client.email}`}
                  className={CLIENT_PROFILE_HEADER_CONTACT_LINK_CLASSNAME}
                >
                  <Icon
                    icon={Mail01Icon}
                    size={14}
                    className={CLIENT_PROFILE_HEADER_CONTACT_ICON_CLASSNAME}
                  />
                  {client.email}
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onEdit}
            aria-label={m.common_edit()}
          >
            <Icon icon={PencilEdit02Icon} size={18} />
            {m.common_edit()}
          </Button>
          <ClientSharePopover client={client} openShareSignal={openShareSignal} />
        </div>
      </div>
    </div>
  );
}
