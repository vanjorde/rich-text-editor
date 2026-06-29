import type Quill from "quill";
import type { EmitterSource } from "quill";
import type Delta from "quill-delta";

const REPLACEMENTS: [sequence: string, replacement: string][] = [
  ["-->", "\u2192"],
  ["<--", "\u2190"],
];

const MAX_SEQUENCE_LENGTH = Math.max(
  ...REPLACEMENTS.map(([sequence]) => sequence.length),
);
const TRIGGER_CHARS = new Set(
  REPLACEMENTS.map(([sequence]) => sequence[sequence.length - 1]),
);

type QuillConstructor = typeof Quill;
type QuillModuleBase = new (quill: Quill, options: boolean) => object;

let isRegistered = false;

export function registerAutoReplaceModule(QuillConstructor: QuillConstructor) {
  if (isRegistered) return;

  const Module = QuillConstructor.import("core/module") as unknown as QuillModuleBase;

  class AutoReplaceModule extends Module {
    constructor(quill: Quill, options: boolean) {
      super(quill, options);

      quill.on(
        "text-change",
        (delta: Delta, _oldDelta: Delta, source: EmitterSource) => {
          if (source !== "user") return;

          const insertedChar = getInsertedChar(delta);
          if (!insertedChar || !TRIGGER_CHARS.has(insertedChar)) return;

          const cursorIndex = getCursorIndexAfterInsert(delta);
          if (cursorIndex < 0) return;

          const lookbackStart = Math.max(0, cursorIndex - MAX_SEQUENCE_LENGTH);
          const textBeforeCursor = quill.getText(
            lookbackStart,
            cursorIndex - lookbackStart,
          );

          for (const [sequence, replacement] of REPLACEMENTS) {
            if (textBeforeCursor.endsWith(sequence)) {
              const start = cursorIndex - sequence.length;

              queueMicrotask(() => {
                quill.deleteText(start, sequence.length, "user");
                quill.insertText(start, replacement, "user");
                quill.setSelection(start + replacement.length, 0, "silent");
              });

              return;
            }
          }
        },
      );
    }
  }

  QuillConstructor.register("modules/autoReplace", AutoReplaceModule);
  isRegistered = true;
}

function getInsertedChar(delta: Delta): string | null {
  const ops = delta.ops;
  if (!ops || ops.length === 0) return null;

  for (const op of ops) {
    if (typeof op.insert === "string") {
      return op.insert.length === 1 ? op.insert : null;
    }

    if (typeof op.retain !== "number") return null;
  }

  return null;
}

function getCursorIndexAfterInsert(delta: Delta): number {
  let index = 0;

  for (const op of delta.ops) {
    if (typeof op.retain === "number") {
      index += op.retain;
    } else if (typeof op.insert === "string" && op.insert.length === 1) {
      index += 1;
    } else {
      return -1;
    }
  }

  return index;
}
