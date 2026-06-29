import type Quill from "quill";
import type { Range } from "quill";

export const QUILL_FORMATS = [
  "bold",
  "italic",
  "underline",
  "strike",
  "script",
  "color",
  "background",
  "header",
  "list",
  "indent",
  "align",
  "code-block",
  "blockquote",
  "link",
];

export const QUILL_MODULES = {
  toolbar: false,
  clipboard: {
    matchVisual: false,
  },
  history: {
    delay: 400,
    maxStack: 100,
    userOnly: true,
  },
  autoReplace: true,
  keyboard: {
    bindings: {
      indentList: {
        key: 9,
        format: ["list"],
        handler(this: { quill: Quill }, range: Range) {
          this.quill.formatLine(
            range.index,
            Math.max(range.length, 1),
            "indent",
            "+1",
            "user",
          );
          return false;
        },
      },
      outdentList: {
        key: 9,
        shiftKey: true,
        format: ["list"],
        handler(this: { quill: Quill }, range: Range) {
          this.quill.formatLine(
            range.index,
            Math.max(range.length, 1),
            "indent",
            "-1",
            "user",
          );
          return false;
        },
      },
      exitBlockquote: {
        key: "Enter",
        format: ["blockquote"],
        empty: true,
        handler(this: { quill: Quill }, range: Range) {
          this.quill.formatLine(range.index, 1, "blockquote", false, "user");
          return false;
        },
      },
      exitBlockquoteNonEmpty: {
        key: "Enter",
        format: ["blockquote"],
        handler(this: { quill: Quill }, range: Range) {
          const quill = this.quill;

          quill.insertText(range.index, "\n", "user");
          quill.setSelection(range.index + 1, 0, "silent");
          quill.formatLine(range.index + 1, 1, "blockquote", false, "user");
          return false;
        },
      },
    },
  },
};
