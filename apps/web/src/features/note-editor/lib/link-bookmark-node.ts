import { Node, mergeAttributes, nodePasteRule } from "@tiptap/react";
import {
  getFaviconUrl,
  getLinkDisplayLabel,
  getLinkService
} from "~/shared/lib/link/link-services";

const SVG_NS = "http://www.w3.org/2000/svg";
const GENERIC_LINK_ICON_PATHS = [
  "M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1",
  "M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1"
];
const URL_PASTE_PATTERN = /https?:\/\/[^\s<]+/g;

function createGenericLinkIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  for (const definition of GENERIC_LINK_ICON_PATHS) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", definition);
    svg.appendChild(path);
  }

  return svg;
}

function buildBookmarkDom(href: string): HTMLElement {
  const anchor = document.createElement("a");
  anchor.className = "simple-note-bookmark";
  anchor.href = href;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.title = href;

  const icon = document.createElement("span");
  icon.className = "simple-note-bookmark__icon";

  const service = getLinkService(href);

  if (service) {
    const img = document.createElement("img");
    img.src = getFaviconUrl(service.faviconDomain);
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    icon.appendChild(img);
  } else {
    icon.classList.add("simple-note-bookmark__icon--generic");
    icon.appendChild(createGenericLinkIcon());
  }

  const label = document.createElement("span");
  label.className = "simple-note-bookmark__label";
  label.textContent = getLinkDisplayLabel(href);

  anchor.append(icon, label);

  return anchor;
}

declare module "@tiptap/react" {
  interface Commands<ReturnType> {
    linkBookmark: {
      setLinkBookmark: (attributes: { href: string }) => ReturnType;
    };
  }
}

/**
 * Inline atom node that renders a pasted link as a Notion-style bookmark
 * button (favicon + short label). Being an atom, it behaves like a single
 * character: the caret sits before/after it, clicking selects the whole chip,
 * and Backspace/Delete removes it in one step.
 */
export const LinkBookmark = Node.create({
  name: "linkBookmark",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      href: {
        default: null,
        parseHTML: (element) => element.getAttribute("href"),
        renderHTML: (attributes) => (attributes.href ? { href: attributes.href as string } : {})
      }
    };
  },

  parseHTML() {
    return [{ tag: "a[href]" }];
  },

  renderHTML({ HTMLAttributes, node }) {
    const href = (node.attrs.href as string | null) ?? "";

    return [
      "a",
      mergeAttributes(HTMLAttributes, {
        class: "simple-note-bookmark",
        target: "_blank",
        rel: "noopener noreferrer"
      }),
      getLinkDisplayLabel(href)
    ];
  },

  addNodeView() {
    return ({ node }) => ({
      dom: buildBookmarkDom((node.attrs.href as string | null) ?? "")
    });
  },

  addCommands() {
    return {
      setLinkBookmark:
        (attributes) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: attributes })
    };
  },

  addPasteRules() {
    return [
      nodePasteRule({
        find: URL_PASTE_PATTERN,
        type: this.type,
        getAttributes: (match) => ({ href: match[0] })
      })
    ];
  }
});
