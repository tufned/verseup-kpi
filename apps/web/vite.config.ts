import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { defineConfig } from "vite";
import { devtools } from "@tanstack/devtools-vite";
import { nitro } from "nitro/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const config = defineConfig({
  plugins: [
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      outputStructure: "message-modules",
      cookieName: "LOCALE",
      strategy: ["url", "cookie", "preferredLanguage", "baseLocale"],
      routeStrategies: [
        {
          match: "/appointments/:path(.*)?",
          strategy: ["cookie", "preferredLanguage", "baseLocale"]
        },
        {
          match: "/clients/:path(.*)?",
          strategy: ["cookie", "preferredLanguage", "baseLocale"]
        },
        {
          match: "/groups/:path(.*)?",
          strategy: ["cookie", "preferredLanguage", "baseLocale"]
        },
        {
          match: "/staff/:path(.*)?",
          strategy: ["cookie", "preferredLanguage", "baseLocale"]
        },
        {
          match: "/settings/:path(.*)?",
          strategy: ["cookie", "preferredLanguage", "baseLocale"]
        },
        {
          match: "/onboarding",
          strategy: ["cookie", "preferredLanguage", "baseLocale"]
        },
        {
          match: "/upgrade",
          strategy: ["cookie", "preferredLanguage", "baseLocale"]
        },
        {
          match: "/inbox",
          strategy: ["cookie", "preferredLanguage", "baseLocale"]
        }
      ],
      urlPatterns: [
        {
          pattern: "/",
          localized: [
            ["en", "/"],
            ["uk", "/uk"]
          ]
        },
        {
          pattern: "/pricing",
          localized: [
            ["en", "/pricing"],
            ["uk", "/uk/pricing"]
          ]
        },
        {
          pattern: "/privacy",
          localized: [
            ["en", "/privacy"],
            ["uk", "/uk/privacy"]
          ]
        },
        {
          pattern: "/terms",
          localized: [
            ["en", "/terms"],
            ["uk", "/uk/terms"]
          ]
        },
        {
          pattern: "/login",
          localized: [
            ["en", "/login"],
            ["uk", "/uk/login"]
          ]
        },
        {
          pattern: "/signup",
          localized: [
            ["en", "/signup"],
            ["uk", "/uk/signup"]
          ]
        },
        {
          pattern: "/blog/:slug",
          localized: [
            ["en", "/blog/:slug"],
            ["uk", "/uk/blog/:slug"]
          ]
        },
        {
          pattern: "/blog",
          localized: [
            ["en", "/blog"],
            ["uk", "/uk/blog"]
          ]
        }
      ]
    }),
    nitro(),
    devtools(),
    tailwindcss(),
    tanstackStart(),
    viteReact()
  ],
  resolve: {
    alias: {
      "~": fileURLToPath(new URL("./src", import.meta.url))
    }
  },
  ssr: {
    noExternal: ["embla-carousel-wheel-gestures", "wheel-gestures"]
  }
});

export default config;
