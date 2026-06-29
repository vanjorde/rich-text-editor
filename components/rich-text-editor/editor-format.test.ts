import { describe, expect, it } from "vitest";
import {
  createDefaultActiveStyles,
  enforceMaxCharCount,
  getActiveEditorStyleState,
  getInactiveEditorStyleState,
  getPlaceholderVariant,
  getPlainTextFromQuill,
  toCssSize,
} from "./editor-format";

//models Quill's text buffer (its length counts the trailing newline) so the
//stub mutates on deleteText the way the real editor does
function createTruncatableQuill(plainText: string) {
  let buffer = `${plainText}\n`;

  return {
    getText: () => buffer,
    getLength: () => buffer.length,
    deleteText: (index: number, length: number) => {
      buffer = buffer.slice(0, index) + buffer.slice(index + length);
    },
    get plainText() {
      return getPlainTextFromQuill({ getText: () => buffer });
    },
  };
}

describe("editor-format", () => {
  it("converts numeric sizes to px and keeps CSS strings intact", () => {
    expect(toCssSize(320)).toBe("320px");
    expect(toCssSize("12rem")).toBe("12rem");
  });

  it("removes Quill's trailing newline from plain text", () => {
    expect(getPlainTextFromQuill({ getText: () => "hello\n" })).toBe("hello");
    expect(getPlainTextFromQuill({ getText: () => "hello" })).toBe("hello");
  });

  it("detects placeholder variants from block formats", () => {
    expect(getPlaceholderVariant({})).toBe("paragraph");
    expect(getPlaceholderVariant({ list: "bullet" })).toBe("list");
    expect(getPlaceholderVariant({ header: "2" })).toBe("h2");
    expect(getPlaceholderVariant({ blockquote: true })).toBe("quote");
    expect(getPlaceholderVariant({ "code-block": true })).toBe("code");
  });

  it("maps Quill formats to toolbar state", () => {
    expect(
      getActiveEditorStyleState({
        bold: true,
        strike: true,
        list: "ordered",
        align: "right",
        header: 3,
        script: "sub",
        indent: "2",
        link: "https://example.com",
        color: "#111111",
        background: "#eeeeee",
      }),
    ).toEqual({
      activeStyles: {
        ...createDefaultActiveStyles(),
        bold: true,
        strikethrough: true,
        orderedList: true,
        alignLeft: false,
        alignRight: true,
        h3: true,
        subscript: true,
        indent: 2,
        link: true,
      },
      activeTextColor: "#111111",
      activeHighlightColor: "#eeeeee",
      placeholderVariant: "list",
    });
  });

  it("resets active state when the editor has no selection", () => {
    expect(getInactiveEditorStyleState({ header: 1 })).toEqual({
      activeStyles: createDefaultActiveStyles(),
      activeTextColor: "",
      activeHighlightColor: "",
      placeholderVariant: "h1",
    });
  });
});

describe("enforceMaxCharCount", () => {
  it("trims trailing characters down to the limit", () => {
    const quill = createTruncatableQuill("hello world");

    expect(enforceMaxCharCount(quill, 5)).toBe(true);
    expect(quill.plainText).toBe("hello");
  });

  it("leaves content within the limit untouched", () => {
    const quill = createTruncatableQuill("hello");

    expect(enforceMaxCharCount(quill, 5)).toBe(false);
    expect(quill.plainText).toBe("hello");
  });

  it("is a no-op when no positive limit is set", () => {
    const quill = createTruncatableQuill("hello world");

    expect(enforceMaxCharCount(quill, undefined)).toBe(false);
    expect(enforceMaxCharCount(quill, 0)).toBe(false);
    expect(quill.plainText).toBe("hello world");
  });
});
