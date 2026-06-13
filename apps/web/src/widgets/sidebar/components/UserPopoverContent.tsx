import { SUPPORT_EMAIL, type AuthMeDto } from "@verseup/core";
import { Link } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight01Icon,
  CheckmarkCircle02Icon,
  Link04Icon,
  UserCircleIcon
} from "@hugeicons/core-free-icons";
import { getPublicPath } from "~/entities/user";
import { selectSessionUser, useSessionStore } from "~/features/session/model";
import ROUTES from "~/shared/config/app/routes.config";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { Icon } from "~/shared/ui/components/icon";
import { PopoverClose } from "~/shared/ui/components/popover";
import { Separator } from "~/shared/ui/components/separator";
import { SocialIcons } from "~/shared/ui/components/social-icons";
import { m } from "~/paraglide/messages";

interface UserPopoverContentProps {
  initialUser: AuthMeDto["user"] | null;
}

type ShareStatus = "idle" | "copied" | "failed";

const COPY_FEEDBACK_TIMEOUT_MS = 2000;

export function UserPopoverContent({ initialUser }: UserPopoverContentProps) {
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [shareStatus, setShareStatus] = useState<ShareStatus>("idle");
  const shareResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionUser = useSessionStore(selectSessionUser);
  const logout = useSessionStore((state) => state.logout);
  const currentUser = sessionUser ?? initialUser;

  const publicProfilePath = currentUser ? getPublicPath(currentUser.publicSlug) : null;
  const shareLabel =
    shareStatus === "copied"
      ? m.profile_link_copied()
      : shareStatus === "failed"
        ? m.profile_copy_failed()
        : m.app_user_share_profile();
  const shareIcon = shareStatus === "copied" ? CheckmarkCircle02Icon : Link04Icon;

  useEffect(() => {
    setShareStatus("idle");

    if (shareResetTimeoutRef.current) {
      clearTimeout(shareResetTimeoutRef.current);
      shareResetTimeoutRef.current = null;
    }
  }, [currentUser?.publicSlug]);

  useEffect(() => {
    return () => {
      if (shareResetTimeoutRef.current) {
        clearTimeout(shareResetTimeoutRef.current);
      }
    };
  }, []);

  const showShareFeedback = (status: Exclude<ShareStatus, "idle">) => {
    setShareStatus(status);

    if (shareResetTimeoutRef.current) {
      clearTimeout(shareResetTimeoutRef.current);
    }

    shareResetTimeoutRef.current = setTimeout(() => {
      setShareStatus("idle");
      shareResetTimeoutRef.current = null;
    }, COPY_FEEDBACK_TIMEOUT_MS);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      await navigate({ href: localizeHref(ROUTES.landing), replace: true });
    } catch (error) {
      console.error("Failed to log out", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleShareProfile = async () => {
    if (!publicProfilePath || typeof window === "undefined") {
      return;
    }

    try {
      const publicProfileUrl = new URL(publicProfilePath, window.location.origin).toString();
      await window.navigator.clipboard.writeText(publicProfileUrl);
      showShareFeedback("copied");
    } catch (error) {
      console.error("Failed to share public profile", error);
      showShareFeedback("failed");
    }
  };

  return (
    <div className="min-w-[200px]">
      {/* Email */}
      <p className="px-3 pt-1 pb-2 text-sm font-medium text-popup-text-muted">
        {currentUser?.email}
      </p>

      {/* Share Profile */}
      <button
        type="button"
        disabled={!publicProfilePath}
        onClick={() => {
          void handleShareProfile();
        }}
        className="flex w-full items-center gap-3 px-3 py-2 rounded-full corner-superellipse/1.25 bg-popup-muted hover:bg-white/15 transition-colors text-popup-foreground font-medium disabled:opacity-60 cursor-pointer"
      >
        <Icon
          icon={shareIcon}
          size={18}
          className={shareStatus === "copied" ? "text-emerald-300" : undefined}
        />
        <span aria-live="polite">{shareLabel}</span>
      </button>

      {/* View Profile */}
      <div className="mt-1 space-y-0.5">
        {publicProfilePath ? (
          <PopoverClose asChild>
            <Link
              to={ROUTES.profile.index}
              params={{ publicSlug: currentUser?.publicSlug ?? "" }}
              className="flex w-full items-center gap-3 px-3 py-2 rounded-lg corner-superellipse/1.25 hover:bg-popup-muted transition-colors text-popup-foreground font-medium"
            >
              <Icon icon={UserCircleIcon} size={18} />
              <span>{m.app_user_view_profile()}</span>
            </Link>
          </PopoverClose>
        ) : (
          <button
            type="button"
            disabled
            className="flex w-full items-center gap-3 px-3 py-2 rounded-lg corner-superellipse/1.25 text-popup-text-muted font-medium"
          >
            <Icon icon={UserCircleIcon} size={18} />
            <span>{m.app_user_view_profile()}</span>
          </button>
        )}
      </div>

      <Separator className="my-2 bg-white/10" />

      {/* Support & Blog */}
      <div className="space-y-0.5">
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="flex w-full items-center gap-3 px-3 py-2 rounded-lg corner-superellipse/1.25 hover:bg-popup-muted transition-colors text-popup-foreground font-medium cursor-pointer"
        >
          <span className="flex-1 text-left">{m.app_user_support()}</span>
          <Icon icon={ArrowUpRight01Icon} size={16} className="text-popup-text-muted" />
        </a>
        <Link
          to={localizeHref(ROUTES.blog.index)}
          target="_blank"
          className="flex w-full items-center gap-3 px-3 py-2 rounded-lg corner-superellipse/1.25 hover:bg-popup-muted transition-colors text-popup-foreground font-medium cursor-pointer"
        >
          <span className="flex-1 text-left">{m.app_user_blog()}</span>
          <Icon icon={ArrowUpRight01Icon} size={16} className="text-popup-text-muted" />
        </Link>
      </div>

      {/* Log out */}
      <div className="mt-0.5">
        <button
          type="button"
          onClick={() => {
            void handleLogout();
          }}
          disabled={isLoggingOut}
          className="flex w-full items-center gap-3 px-3 py-2 rounded-lg corner-superellipse/1.25 transition-colors text-popup-foreground font-medium disabled:opacity-60 cursor-pointer hover:text-destructive hover:bg-destructive/10"
        >
          <span>{m.app_user_logout()}</span>
        </button>
      </div>

      <Separator className="my-2 bg-white/10" />

      {/* Footer: Privacy, Terms, Social */}
      <div className="px-3 py-1 space-y-3">
        <div className="flex flex-wrap gap-2 max-w-[250px] text-sm font-medium text-popup-text-muted">
          <Link
            to={localizeHref(ROUTES.privacy)}
            target="_blank"
            className="hover:text-popup-foreground cursor-pointer transition-colors"
          >
            {m.app_user_privacy()}
          </Link>
          <Link
            to={localizeHref(ROUTES.terms)}
            target="_blank"
            className="hover:text-popup-foreground cursor-pointer transition-colors"
          >
            {m.app_user_terms()}
          </Link>
        </div>
        <SocialIcons size={20} className="hover:text-popup-foreground!" />
      </div>
    </div>
  );
}
