import { SocialIcons } from "~/shared/ui/components/social-icons";
import { Link } from "@tanstack/react-router";
import { Logo } from "~/shared/ui/components/logo";
import { getFooter } from "../constants";
import { BackToTop } from "./BackToTop";
import { TeamAvatars } from "./TeamAvatars";
import "../footer.css";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import ROUTES from "~/shared/config/app/routes.config";
import { m } from "~/paraglide/messages";
import LanguageSwitcher from "~/shared/ui/components/lang-switcher";

export function MarketingFooter() {
  const footer = getFooter();
  return (
    <footer className="relative max-w-7xl mx-auto px-8 sm:px-14 lg:px-20 py-4 sm:py-6">
      <div className="flex flex-col sm:flex-row gap-10 justify-between items-start">
        <div className="space-y-8">
          <Logo icon link className="h-11" />
          <SocialIcons />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-10">
          <div>
            <h4 className="links-title">{m.footer_contact_title()}</h4>
            <nav className="flex flex-col gap-2.5">
              <a href={`mailto:${footer.contactEmail}`} className="link-item">
                {footer.contactEmail}
              </a>
            </nav>
          </div>

          <div>
            <h4 className="links-title">{m.footer_information_title()}</h4>
            <nav className="flex flex-col gap-2">
              <Link key={ROUTES.pricing} to={localizeHref(ROUTES.pricing)} className="link-item">
                {m.nav_pricing()}
              </Link>
              <Link
                key={ROUTES.blog.index}
                to={localizeHref(ROUTES.blog.index)}
                className="link-item"
              >
                {m.blog_link()}
              </Link>
              <Link key={ROUTES.privacy} to={localizeHref(ROUTES.privacy)} className="link-item">
                {m.footer_privacy_policy()}
              </Link>
              <Link key={ROUTES.terms} to={localizeHref(ROUTES.terms)} className="link-item">
                {m.footer_terms_of_service()}
              </Link>
            </nav>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-6 flex flex-col-reverse sm:flex-row items-center sm:items-end justify-between gap-6">
        <div className="flex items-center gap-4">
          <LanguageSwitcher />
          <p className="text-sm text-text-tertiary">{footer.copyright}</p>
        </div>

        <BackToTop />

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <TeamAvatars />
        </div>
      </div>
    </footer>
  );
}
