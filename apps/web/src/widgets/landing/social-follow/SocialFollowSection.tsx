import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { InstagramIcon, TiktokIcon, ThreadsIcon, TelegramIcon } from "@hugeicons/core-free-icons";
import { SOCIALS } from "@verseup/core";
import { ScrollReveal } from "~/shared/ui/components/scroll-reveal";
import { Section } from "~/shared/ui/components/section";
import { m } from "~/paraglide/messages";

const instagram = SOCIALS.find((s) => s.name === "Instagram");
const tiktok = SOCIALS.find((s) => s.name === "TikTok");
const threads = SOCIALS.find((s) => s.name === "Threads");
const telegram = SOCIALS.find((s) => s.name === "VerseUp Afterclass");

export function SocialFollowSection() {
  return (
    <Section padding="md">
      <ScrollReveal>
        <div className="max-w-lg mx-auto text-center">
          <p className="text-base text-text-secondary mb-2 headline-font-accent">
            {m.social_follow_eyebrow()}
          </p>
          <p className="text-base text-text-secondary mb-6 font-medium">
            {m.social_follow_description()}
          </p>
          <div className="flex items-center flex-wrap justify-center gap-3">
            {instagram && (
              <a href={instagram.href} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="lg">
                  <Icon icon={InstagramIcon} size={18} />
                  Instagram
                </Button>
              </a>
            )}
            {tiktok && (
              <a href={tiktok.href} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="lg">
                  <Icon icon={TiktokIcon} size={18} />
                  TikTok
                </Button>
              </a>
            )}
            {threads && (
              <a href={threads.href} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="lg">
                  <Icon icon={ThreadsIcon} size={18} />
                  Threads
                </Button>
              </a>
            )}
            {telegram && (
              <a href={telegram.href} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="lg">
                  <Icon icon={TelegramIcon} size={18} />
                  VerseUp Afterclass
                </Button>
              </a>
            )}
          </div>
        </div>
      </ScrollReveal>
    </Section>
  );
}
