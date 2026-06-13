export interface LinkService {
  domains: string[];
  faviconDomain: string;
  label: string;
}

export const LINK_SERVICES: LinkService[] = [
  { label: "Google Meet", domains: ["meet.google.com"], faviconDomain: "meet.google.com" },
  { label: "Zoom", domains: ["zoom.us", "zoom.com"], faviconDomain: "zoom.us" },
  { label: "Miro", domains: ["miro.com"], faviconDomain: "miro.com" },
  { label: "Wordwall", domains: ["wordwall.net"], faviconDomain: "wordwall.net" },
  { label: "Quizlet", domains: ["quizlet.com"], faviconDomain: "quizlet.com" }
];

export function parseUrl(href: string): URL | null {
  try {
    return new URL(href);
  } catch {
    return null;
  }
}

function matchesDomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

export function getLinkService(href: string): LinkService | null {
  const url = parseUrl(href);
  if (!url) return null;

  const hostname = url.hostname.replace(/^www\./, "").toLowerCase();

  return (
    LINK_SERVICES.find((service) =>
      service.domains.some((domain) => matchesDomain(hostname, domain))
    ) ?? null
  );
}

export function getFaviconUrl(faviconDomain: string, size = 64): string {
  return `https://www.google.com/s2/favicons?domain=${faviconDomain}&sz=${size}`;
}

export function getGenericLinkLabel(href: string): string {
  const url = parseUrl(href);
  if (!url) return href;

  return url.href.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/**
 * Short, human-friendly label for a link button/chip: the known service name
 * when recognised, otherwise the bare hostname (without `www.`).
 */
export function getLinkDisplayLabel(href: string): string {
  const service = getLinkService(href);
  if (service) return service.label;

  const url = parseUrl(href);
  if (!url) return href;

  return url.hostname.replace(/^www\./, "");
}
