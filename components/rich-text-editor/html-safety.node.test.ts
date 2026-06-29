import { describe, expect, it } from "vitest";
import { sanitizeRichTextHtml } from "./html-safety";

describe("sanitizeRichTextHtml without a DOM", () => {
  it("fails closed instead of returning unsanitized HTML", () => {
    expect(sanitizeRichTextHtml('<img src=x onerror="alert(1)">')).toBe("");
  });
});
