import {
  HeadContent,
  Scripts,
  createRootRoute,
  type ErrorComponentProps
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { TanStackDevtools } from "@tanstack/react-devtools";
import type { ReactNode } from "react";
import { Button } from "~/shared/ui/components/button";
import { Toaster } from "~/shared/ui/components/sonner";
import appCss from "~/shared/ui/styles/globals.css?url";
import { getLocale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";

const GOOGLE_TAG_MANAGER_ID = "GTM-TLDMN4RD";

const googleTagManagerScript = `
window.dataLayer = window.dataLayer || [];
window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
(function () {
  var firstScript = document.getElementsByTagName("script")[0];
  var tagManagerScript = document.createElement("script");
  tagManagerScript.async = true;
  tagManagerScript.src = "https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_MANAGER_ID}";
  firstScript.parentNode.insertBefore(tagManagerScript, firstScript);
})();
`;

const META_PIXEL_ID = "2183425482439889";

const metaPixelScript = `
!(function (f, b, e, v, n, t, s) {
  if (f.fbq) return;
  n = f.fbq = function () {
    n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
  };
  if (!f._fbq) f._fbq = n;
  n.push = n;
  n.loaded = !0;
  n.version = "2.0";
  n.queue = [];
  t = b.createElement(e);
  t.async = !0;
  t.src = v;
  s = b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t, s);
})(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
fbq("init", "${META_PIXEL_ID}");
fbq("track", "PageView");
`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "VerseUp" },
      { property: "og:site_name", content: "VerseUp" }
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/icons/favicon.svg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap"
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Shantell+Sans:ital,wght@0,300..800;1,300..800&display=swap"
      },
      { rel: "stylesheet", href: appCss }
    ],
    scripts: [
      {
        children: googleTagManagerScript
      },
      {
        children: metaPixelScript
      }
    ]
  }),
  errorComponent: RootError,
  notFoundComponent: NotFound,
  shellComponent: RootDocument
});

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-[14px] text-text-secondary">{m.not_found()}</p>
    </div>
  );
}

function RootError({ error, reset }: ErrorComponentProps) {
  const message = error instanceof Error ? error.message : "Unexpected application error";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="space-y-2">
        <p className="text-sm font-medium text-destructive">Something went wrong</p>
        <p className="max-w-md text-sm text-text-secondary">{message}</p>
      </div>
      <Button onClick={reset} variant="outline">
        Try again
      </Button>
    </div>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang={getLocale()} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GOOGLE_TAG_MANAGER_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
        {children}
        <Toaster />
        <TanStackDevtools
          config={{ position: "bottom-right" }}
          plugins={[
            {
              name: "Tanstack Router",
              render: <TanStackRouterDevtoolsPanel />
            }
          ]}
        />
        <Scripts />
      </body>
    </html>
  );
}
