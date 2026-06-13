import { Icon } from "~/shared/ui/components/icon";
import { Cancel01Icon, Menu09Icon } from "@hugeicons/core-free-icons";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  type Transition
} from "motion/react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { getNavLinks } from "~/shared/config/constants/seo";
import { Logo } from "~/shared/ui/components/logo";
import ROUTES, { DEFAULT_APP_ROUTE } from "~/shared/config/app/routes.config";
import { Link } from "@tanstack/react-router";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { Button } from "~/shared/ui/components/button";
import { m } from "~/paraglide/messages";
import type { AuthMeDto } from "@verseup/core";

const INITIAL_POSITION = -100;
const DELAY_1 = 0.05;
const DELAY_2 = 0.018;

const springTransition: Transition = {
  type: "spring",
  visualDuration: 0.5,
  bounce: 0.2
};

const layoutTransition: Transition = {
  layout: { type: "spring", visualDuration: 0.4, bounce: 0.15 }
};

interface MarketingHeaderProps {
  authMe?: AuthMeDto | null;
}

export function MarketingHeader({ authMe = null }: MarketingHeaderProps = {}) {
  const navLinks = getNavLinks();
  const isAuthed = Boolean(authMe);
  const authedAppHref = authMe?.user.onboardingCompleted ? DEFAULT_APP_ROUTE : ROUTES.onboarding;
  const [ctaVisible, setCtaVisible] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollY } = useScroll();
  const containerRef = useRef<HTMLDivElement>(null);

  useMotionValueEvent(scrollY, "change", () => {
    if (menuOpen) setMenuOpen(false);
  });

  useEffect(() => {
    const heroCta = document.getElementById("hero-cta");
    if (!heroCta) {
      setCtaVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => setCtaVisible(!entry.isIntersecting), {
      threshold: 0
    });
    observer.observe(heroCta);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: globalThis.MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleLogoClick = (e: MouseEvent) => {
    if (window.location.pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed top-4 md:top-5 left-0 right-0 z-50 px-3 md:px-6 pointer-events-none"
    >
      <motion.div
        layout
        className="mx-auto flex items-center justify-center gap-1.5 sm:gap-3 h-12"
        transition={layoutTransition}
      >
        <motion.div
          layout
          onClick={handleLogoClick}
          initial={{ y: INITIAL_POSITION }}
          animate={{ y: 0 }}
          transition={{ ...springTransition, ...layoutTransition }}
          className="pointer-events-auto h-full flex items-center justify-center rounded-full corner-superellipse/1.25 bg-glass-background backdrop-blur-xl px-4 py-2 max-[350px]:hidden"
        >
          <Logo link className="h-6!" />
        </motion.div>

        <motion.div
          layout
          onClick={handleLogoClick}
          initial={{ y: INITIAL_POSITION }}
          animate={{ y: 0 }}
          transition={{ ...springTransition, ...layoutTransition }}
          className="pointer-events-auto h-full flex items-center justify-center rounded-full corner-superellipse/1.25 bg-glass-background backdrop-blur-xl px-4 py-2 min-[350px]:hidden"
        >
          <Logo link icon className="h-6!" />
        </motion.div>

        <motion.nav
          layout
          initial={{ y: INITIAL_POSITION }}
          animate={{ y: 0 }}
          transition={{ ...springTransition, delay: DELAY_2, ...layoutTransition }}
          className="pointer-events-auto h-full gap-3 items-center justify-center hidden md:flex rounded-full corner-superellipse/1.25 bg-glass-background backdrop-blur-xl px-4 py-2"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              to={localizeHref(link.href)}
              className="text-primary hover:text-primary/80 transition-colors text-md font-medium"
            >
              {link.label}
            </Link>
          ))}

          {!isAuthed && (
            <Link
              to={localizeHref(ROUTES.login)}
              className="text-primary hover:text-primary/80 transition-colors text-md font-medium"
            >
              {m.signup_log_in()}
            </Link>
          )}
        </motion.nav>

        <motion.div
          layout
          className="flex justify-center items-center gap-1.5 sm:gap-3 pointer-events-auto"
          transition={layoutTransition}
        >
          <AnimatePresence mode="popLayout">
            {ctaVisible && (
              <motion.div
                layout
                initial={{ y: INITIAL_POSITION }}
                animate={{ y: 0 }}
                transition={{ ...springTransition, delay: DELAY_1, ...layoutTransition }}
              >
                <Button asChild size="lg" className="h-12 rounded-full px-5 hidden sm:flex">
                  {isAuthed ? (
                    <Link to={authedAppHref}>{m.header_open_app()}</Link>
                  ) : (
                    <Link to={localizeHref(ROUTES.signup)}>{m.header_try_for_free()}</Link>
                  )}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div layout className="md:hidden" transition={layoutTransition}>
            <motion.div
              initial={{ y: INITIAL_POSITION }}
              animate={{ y: 0 }}
              transition={springTransition}
            >
              <button
                onClick={() => setMenuOpen((prev) => !prev)}
                className="focus-ring size-12 flex items-center justify-center rounded-full bg-glass-background backdrop-blur-xl p-2 text-primary transition-colors cursor-pointer"
                aria-label={menuOpen ? m.header_close_menu() : m.header_open_menu()}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {menuOpen ? (
                    <motion.div
                      key="close"
                      initial={{ opacity: 0, rotate: -90 }}
                      animate={{ opacity: 1, rotate: 0 }}
                      exit={{ opacity: 0, rotate: 90 }}
                      transition={{ duration: 0.15 }}
                    >
                      <Icon icon={Cancel01Icon} className="size-6" strokeWidth={2.6} />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="menu"
                      initial={{ opacity: 0, rotate: 90 }}
                      animate={{ opacity: 1, rotate: 0 }}
                      exit={{ opacity: 0, rotate: -90 }}
                      transition={{ duration: 0.15 }}
                    >
                      <Icon icon={Menu09Icon} className="size-6" strokeWidth={2.6} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ type: "spring", visualDuration: 0.3, bounce: 0.15 }}
            className="md:hidden mt-3 mx-auto max-w-sm rounded-[32px] corner-superellipse/1.5 bg-glass-background backdrop-blur-xl pointer-events-auto"
          >
            <nav className="flex flex-col gap-1 p-3">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={localizeHref(link.href)}
                  onClick={closeMenu}
                  className="text-lg font-semibold text-primary transition-colors hover:text-primary/80 px-4 py-2"
                >
                  {link.label}
                </Link>
              ))}

              {!isAuthed && (
                <Link
                  to={localizeHref(ROUTES.login)}
                  onClick={closeMenu}
                  className="text-lg font-semibold text-primary transition-colors hover:text-primary/80 px-4 py-2"
                >
                  {m.signup_log_in()}
                </Link>
              )}

              <Button asChild size="lg" className="mt-2 h-12 rounded-full">
                {isAuthed ? (
                  <Link to={authedAppHref} onClick={closeMenu}>
                    {m.header_open_app()}
                  </Link>
                ) : (
                  <Link to={localizeHref(ROUTES.signup)} onClick={closeMenu}>
                    {m.header_try_for_free()}
                  </Link>
                )}
              </Button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
