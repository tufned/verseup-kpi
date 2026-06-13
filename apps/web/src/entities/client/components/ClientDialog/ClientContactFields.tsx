import { type UseFormRegister } from "react-hook-form";
import { InstagramIcon, TelegramIcon, WhatsappIcon } from "@hugeicons/core-free-icons";
import { Icon, type IconSvgElement } from "~/shared/ui/components/icon";
import { m } from "~/paraglide/messages";
import { Input } from "~/shared/ui/components/input";
import type { ClientFormValues } from "../../types/client.types";

type ContactFieldName = "telegram" | "instagram" | "whatsapp";

interface ContactFieldConfig {
  name: ContactFieldName;
  icon: IconSvgElement;
  placeholder: string;
}

interface ClientContactFieldsProps {
  register: UseFormRegister<ClientFormValues>;
}

export function ClientContactFields({ register }: ClientContactFieldsProps) {
  const contactFields: ContactFieldConfig[] = [
    { name: "telegram", icon: TelegramIcon, placeholder: m.social_placeholder_handle() },
    { name: "instagram", icon: InstagramIcon, placeholder: m.social_placeholder_handle() },
    { name: "whatsapp", icon: WhatsappIcon, placeholder: m.social_placeholder_phone() }
  ];

  return (
    <>
      <p className="mb-3 text-sm font-medium text-popup-text-muted">
        {m.student_contacts_optional()}
      </p>
      <div className="space-y-2">
        {contactFields.map((field) => (
          <div key={field.name} className="flex items-center gap-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-popup-muted text-popup-foreground">
              <Icon icon={field.icon} size={18} />
            </div>
            <Input
              {...register(field.name)}
              placeholder={field.placeholder}
              variant="dark"
              className="flex-1"
            />
          </div>
        ))}
      </div>
    </>
  );
}
