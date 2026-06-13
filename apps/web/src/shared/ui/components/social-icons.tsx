import { Icon } from "./icon";
import {
  InstagramIcon,
  TiktokIcon,
  Linkedin01Icon,
  ThreadsIcon,
  TelegramIcon
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "./icon";
import { SOCIALS } from "@verseup/core";

const iconMap: Record<string, IconSvgElement> = {
  Instagram: InstagramIcon,
  TikTok: TiktokIcon,
  LinkedIn: Linkedin01Icon,
  Threads: ThreadsIcon,
  "VerseUp Afterclass": TelegramIcon
};

interface SocialIconsProps {
  size?: number;
  className?: string;
}

export function SocialIcons({ size = 26, className }: SocialIconsProps) {
  return (
    <div className="flex items-center gap-2">
      {SOCIALS.map((social) => {
        const icon = iconMap[social.name];
        if (!icon) return null;
        return (
          <a
            key={social.name}
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={social.name}
            className={`text-text-tertiary transition-colors hover:text-primary ${className}`}
          >
            <Icon icon={icon} size={size} />
          </a>
        );
      })}
    </div>
  );
}
