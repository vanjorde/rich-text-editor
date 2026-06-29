/**
 * Sanitizes editor HTML before it is emitted or applied.
 *
 * All HTML that leaves the editor (via `onChange`) or is applied to it (AI rewrite results)
 * is passed through DOMPurify plus an explicit tag/attribute/style/protocol allowlist below.
 * Treat editor output as untrusted and sanitize again where you store or render it.
 */

import DOMPurify from "dompurify";

const ALLOWED_TAGS = [
  "a",
  "b",
  "blockquote",
  "br",
  "code",
  "div",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "i",
  "li",
  "ol",
  "p",
  "pre",
  "s",
  "span",
  "strike",
  "strong",
  "sub",
  "sup",
  "u",
  "ul",
];

const ALLOWED_ATTR = ["class", "data-list", "href", "rel", "style", "target"];
const ALLOWED_LINK_PROTOCOLS = new Set([
  "http:",
  "https:",
  "mailto:",
  "tel:",
  "sms:",
]);
const ALLOWED_STYLE_PROPERTIES = new Set([
  "background",
  "background-color",
  "color",
]);
const UNSAFE_CSS_VALUE =
  /(?:url\s*\(|expression\s*\(|javascript:|data:|@import)/i;
const SAFE_CLASS =
  /^ql-(?:align-(?:center|right|justify)|indent-[1-9]|direction-rtl|code-block(?:-container)?|ui)$/;
const SAFE_LIST_TYPES = new Set(["bullet", "ordered", "checked", "unchecked"]);

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

function isSafeCssColor(value: string): boolean {
  const trimmed = value.trim();

  if (!trimmed || UNSAFE_CSS_VALUE.test(trimmed)) return false;

  return (
    /^#[0-9a-f]{3,8}$/i.test(trimmed) ||
    /^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(
      trimmed,
    ) ||
    /^(?:transparent|currentcolor|inherit|initial|unset|[a-z]+)$/i.test(trimmed)
  );
}

function sanitizeStyle(styleValue: string): string {
  return styleValue
    .split(";")
    .map((declaration) => declaration.trim())
    .filter(Boolean)
    .map((declaration) => {
      const separatorIndex = declaration.indexOf(":");
      if (separatorIndex === -1) return "";

      const property = declaration
        .slice(0, separatorIndex)
        .trim()
        .toLowerCase();
      const value = declaration.slice(separatorIndex + 1).trim();

      if (!ALLOWED_STYLE_PROPERTIES.has(property) || !isSafeCssColor(value)) {
        return "";
      }

      return `${property}: ${value}`;
    })
    .filter(Boolean)
    .join("; ");
}

function normalizeClasses(element: HTMLElement): void {
  const classNames = Array.from(element.classList).filter((className) =>
    SAFE_CLASS.test(className),
  );

  if (classNames.length > 0) {
    element.setAttribute("class", classNames.join(" "));
  } else {
    element.removeAttribute("class");
  }
}

function normalizeListType(element: HTMLElement): void {
  const listType = element.getAttribute("data-list") ?? "";

  if (!SAFE_LIST_TYPES.has(listType)) {
    element.removeAttribute("data-list");
  }
}

export function isSafeLinkUrl(url: string): boolean {
  const trimmedUrl = url.trim();

  if (!trimmedUrl) return false;
  if (trimmedUrl.startsWith("//")) {
    try {
      const parsedUrl = new URL(
        trimmedUrl,
        canUseDom() ? window.location.origin : "https://example.com",
      );

      return ALLOWED_LINK_PROTOCOLS.has(parsedUrl.protocol.toLowerCase());
    } catch {
      return false;
    }
  }

  if (
    trimmedUrl.startsWith("#") ||
    trimmedUrl.startsWith("/") ||
    trimmedUrl.startsWith("./") ||
    trimmedUrl.startsWith("../")
  ) {
    return true;
  }

  try {
    const parsedUrl = new URL(
      trimmedUrl,
      canUseDom() ? window.location.origin : "https://example.com",
    );

    return ALLOWED_LINK_PROTOCOLS.has(parsedUrl.protocol.toLowerCase());
  } catch {
    return false;
  }
}

export function normalizeLinkUrl(url: string): string {
  const trimmedUrl = url.trim();

  if (!trimmedUrl) return "";
  if (!isSafeLinkUrl(trimmedUrl)) return "";

  if (trimmedUrl.startsWith("//")) {
    return `https:${trimmedUrl}`;
  }

  if (
    trimmedUrl.startsWith("#") ||
    trimmedUrl.startsWith("/") ||
    trimmedUrl.startsWith("./") ||
    trimmedUrl.startsWith("../")
  ) {
    return trimmedUrl;
  }

  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmedUrl)) {
    return trimmedUrl;
  }

  return `https://${trimmedUrl}`;
}

export function sanitizeRichTextHtml(html: string): string {
  if (!html) return "";

  if (!canUseDom()) {
    return "";
  }

  const sanitizedHtml = DOMPurify.sanitize(html, {
    ALLOW_DATA_ATTR: false,
    ALLOWED_ATTR,
    ALLOWED_TAGS,
    FORBID_TAGS: [
      "button",
      "embed",
      "form",
      "iframe",
      "input",
      "link",
      "meta",
      "object",
      "script",
      "select",
      "style",
      "textarea",
    ],
  });

  const template = document.createElement("template");
  template.innerHTML = sanitizedHtml;

  template.content
    .querySelectorAll<HTMLElement>("[style]")
    .forEach((element) => {
      const style = sanitizeStyle(element.getAttribute("style") ?? "");

      if (style) {
        element.setAttribute("style", style);
      } else {
        element.removeAttribute("style");
      }
    });

  template.content
    .querySelectorAll<HTMLElement>("[class]")
    .forEach(normalizeClasses);

  template.content
    .querySelectorAll<HTMLElement>("li[data-list]")
    .forEach(normalizeListType);

  template.content
    .querySelectorAll<HTMLAnchorElement>("a")
    .forEach((anchor) => {
      const href = anchor.getAttribute("href") ?? "";

      if (!isSafeLinkUrl(href)) {
        anchor.removeAttribute("href");
        anchor.removeAttribute("rel");
        anchor.removeAttribute("target");
        return;
      }

      anchor.setAttribute("rel", "noopener noreferrer");

      if (/^(?:https?:)?\/\//i.test(href)) {
        anchor.setAttribute("target", "_blank");
      } else {
        anchor.removeAttribute("target");
      }
    });

  return template.innerHTML;
}
