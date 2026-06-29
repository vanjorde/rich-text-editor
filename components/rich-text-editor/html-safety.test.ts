// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import {
  normalizeLinkUrl,
  sanitizeRichTextHtml,
} from "./html-safety";

describe("normalizeLinkUrl", () => {
  it("accepts safe links and normalizes hostnames", () => {
    expect(normalizeLinkUrl("example.com/path")).toBe("https://example.com/path");
    expect(normalizeLinkUrl("//example.com/path")).toBe("https://example.com/path");
    expect(normalizeLinkUrl("/relative/path")).toBe("/relative/path");
    expect(normalizeLinkUrl("mailto:test@example.com")).toBe(
      "mailto:test@example.com",
    );
  });

  it("rejects unsafe protocols", () => {
    expect(normalizeLinkUrl("javascript:alert(1)")).toBe("");
    expect(normalizeLinkUrl("data:text/html,<svg></svg>")).toBe("");
  });
});

describe("sanitizeRichTextHtml", () => {
  it("removes unsafe tags, attributes, classes, and styles", () => {
    const html = sanitizeRichTextHtml(`
      <p onclick="alert(1)">
        <script>alert(1)</script>
        <span class="ql-align-center unsafe" style="color: red; font-size: 12px; background-image: url(javascript:alert(1))">Text</span>
        <a href="javascript:alert(1)" target="_blank">Bad</a>
        <a href="https://example.com">Good</a>
      </p>
    `);

    expect(html).not.toContain("<script");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("font-size");
    expect(html).not.toContain("background-image");
    expect(html).not.toContain("unsafe");
    expect(html).toContain('class="ql-align-center"');
    expect(html).toContain("color: red");
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });
});
