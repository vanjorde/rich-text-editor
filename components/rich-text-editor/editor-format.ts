import type { ActiveStyles, PlaceholderVariant } from "./types";

type PlainTextSource = {
  getText: () => string;
};

export type ActiveEditorStyleState = {
  activeStyles: ActiveStyles;
  activeTextColor: string;
  activeHighlightColor: string;
  placeholderVariant: PlaceholderVariant;
};

export function createDefaultActiveStyles(): ActiveStyles {
  return {
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    orderedList: false,
    unorderedList: false,
    alignLeft: true,
    alignCenter: false,
    alignRight: false,
    alignJustify: false,
    code: false,
    quote: false,
    link: false,
    h1: false,
    h2: false,
    h3: false,
    subscript: false,
    superscript: false,
    indent: 0,
    canUndo: false,
    canRedo: false,
  };
}

export function getPlainTextFromQuill(quill: PlainTextSource): string {
  const text = quill.getText();
  return text.endsWith("\n") ? text.slice(0, -1) : text;
}

type TruncatableQuill = PlainTextSource & {
  getLength: () => number;
  deleteText: (index: number, length: number, source: "silent") => unknown;
};

/**
 * trims trailing characters so the editor's plain text does not exceed
 * `maxCharCount`. Uses the `silent` source so it does not emit a change
 * event. callers are responsible for syncing/emitting afterwards.
 *
 * Returns `true` when content was truncated, `false` otherwise (no limit set,
 * or already within the limit).
 */
export function enforceMaxCharCount(
  quill: TruncatableQuill,
  maxCharCount?: number,
): boolean {
  if (maxCharCount == null || maxCharCount <= 0) return false;

  const plainText = getPlainTextFromQuill(quill);
  const excess = plainText.length - maxCharCount;
  if (excess <= 0) return false;

  //quill's length counts the trailing newline, so the last editable index is
  //`getLength() - 1`. Remove the `excess` characters that sit just before it
  quill.deleteText(quill.getLength() - 1 - excess, excess, "silent");
  return true;
}

export function toCssSize(value: number | string): string {
  return typeof value === "number" ? `${value}px` : value;
}

function getNumberFormatValue(value: unknown): number {
  const nextValue =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : 0;

  return Number.isFinite(nextValue) ? nextValue : 0;
}

export function getPlaceholderVariant(
  format: Record<string, unknown>,
): PlaceholderVariant {
  if (format["code-block"]) return "code";
  if (format.blockquote) return "quote";

  const list = typeof format.list === "string" ? format.list : "";
  if (list === "ordered" || list === "bullet") return "list";

  const header = getNumberFormatValue(format.header);

  if (header === 1) return "h1";
  if (header === 2) return "h2";
  if (header === 3) return "h3";

  return "paragraph";
}

export function getInactiveEditorStyleState(
  format: Record<string, unknown>,
): ActiveEditorStyleState {
  return {
    activeStyles: createDefaultActiveStyles(),
    activeTextColor: "",
    activeHighlightColor: "",
    placeholderVariant: getPlaceholderVariant(format),
  };
}

export function getActiveEditorStyleState(
  format: Record<string, unknown>,
): ActiveEditorStyleState {
  const align = typeof format.align === "string" ? format.align : "";
  const list = typeof format.list === "string" ? format.list : "";
  const header = getNumberFormatValue(format.header);
  const script = typeof format.script === "string" ? format.script : "";
  const indent = getNumberFormatValue(format.indent);

  return {
    activeStyles: {
      bold: Boolean(format.bold),
      italic: Boolean(format.italic),
      underline: Boolean(format.underline),
      strikethrough: Boolean(format.strike),
      orderedList: list === "ordered",
      unorderedList: list === "bullet",
      alignLeft: align === "" || align === "left",
      alignCenter: align === "center",
      alignRight: align === "right",
      alignJustify: align === "justify",
      code: Boolean(format["code-block"]),
      quote: Boolean(format.blockquote),
      link: Boolean(format.link),
      h1: header === 1,
      h2: header === 2,
      h3: header === 3,
      subscript: script === "sub",
      superscript: script === "super",
      indent,
      canUndo: false,
      canRedo: false,
    },
    activeTextColor: typeof format.color === "string" ? format.color : "",
    activeHighlightColor:
      typeof format.background === "string" ? format.background : "",
    placeholderVariant: getPlaceholderVariant(format),
  };
}
