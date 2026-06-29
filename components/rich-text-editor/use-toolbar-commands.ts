"use client";

import { useCallback } from "react";
import type Quill from "quill";
import type { Range } from "quill";
import type { ToolbarMouseEvent } from "./types";
import type { UpdateEditorOutputs } from "./use-editor-value";

type UseToolbarCommandsParams = {
  getQuill: () => Quill | null;
  isInteractive: boolean;
  updateActiveStyles: (selection?: Range | null) => void;
  updateOutputs: UpdateEditorOutputs;
};

export function useToolbarCommands({
  getQuill,
  isInteractive,
  updateActiveStyles,
  updateOutputs,
}: UseToolbarCommandsParams) {
  const withQuill = useCallback(
    (handler: (quill: Quill, range: Range) => void) => {
      if (!isInteractive) return;

      const quill = getQuill();
      if (!quill) return;

      quill.focus();

      const range = quill.getSelection(true);
      if (!range) return;

      handler(quill, range);
      updateActiveStyles(quill.getSelection());
      updateOutputs(quill);
    },
    [getQuill, isInteractive, updateActiveStyles, updateOutputs],
  );

  const handleInlineFormat = useCallback(
    (event: ToolbarMouseEvent, formatName: string) => {
      event.preventDefault();

      withQuill((quill, range) => {
        const format = quill.getFormat(range);
        const isActive = Boolean(format[formatName]);

        quill.format(formatName, !isActive, "user");
      });
    },
    [withQuill],
  );

  const handleScript = useCallback(
    (event: ToolbarMouseEvent, scriptValue: "sub" | "super") => {
      event.preventDefault();

      withQuill((quill, range) => {
        const format = quill.getFormat(range);
        const isActive = format.script === scriptValue;

        quill.format("script", isActive ? false : scriptValue, "user");
      });
    },
    [withQuill],
  );

  const handleHeading = useCallback(
    (event: ToolbarMouseEvent, level: 1 | 2 | 3) => {
      event.preventDefault();

      withQuill((quill, range) => {
        const format = quill.getFormat(range);
        const isActive = Number(format.header) === level;

        quill.formatLine(
          range.index,
          Math.max(range.length, 1),
          "header",
          isActive ? false : level,
          "user",
        );
      });
    },
    [withQuill],
  );

  const handleList = useCallback(
    (event: ToolbarMouseEvent, listType: "ordered" | "bullet") => {
      event.preventDefault();

      withQuill((quill, range) => {
        const format = quill.getFormat(range);
        const isActive = format.list === listType;

        quill.format("list", isActive ? false : listType, "user");
      });
    },
    [withQuill],
  );

  const handleIndent = useCallback(
    (event: ToolbarMouseEvent, direction: "increase" | "decrease") => {
      event.preventDefault();

      withQuill((quill, range) => {
        quill.formatLine(
          range.index,
          Math.max(range.length, 1),
          "indent",
          direction === "increase" ? "+1" : "-1",
          "user",
        );
      });
    },
    [withQuill],
  );

  const handleAlign = useCallback(
    (
      event: ToolbarMouseEvent,
      alignType: "left" | "center" | "right" | "justify",
    ) => {
      event.preventDefault();

      withQuill((quill, range) => {
        const format = quill.getFormat(range);
        const currentAlign = typeof format.align === "string" ? format.align : "";

        if (alignType === "left") {
          quill.format("align", false, "user");
          return;
        }

        quill.format(
          "align",
          currentAlign === alignType ? false : alignType,
          "user",
        );
      });
    },
    [withQuill],
  );

  const handleBlockFormat = useCallback(
    (event: ToolbarMouseEvent, formatName: "code-block" | "blockquote") => {
      event.preventDefault();

      withQuill((quill, range) => {
        const format = quill.getFormat(range);
        const isActive = Boolean(format[formatName]);

        quill.format(formatName, !isActive, "user");
      });
    },
    [withQuill],
  );

  const handleClearFormatting = useCallback(
    (event: ToolbarMouseEvent) => {
      event.preventDefault();

      withQuill((quill, range) => {
        if (range.length > 0) {
          quill.removeFormat(range.index, range.length, "user");
        } else {
          const format = quill.getFormat(range);

          Object.keys(format).forEach((key) => {
            if (key === "script") {
              quill.format("script", false, "user");
              return;
            }

            quill.format(key, false, "user");
          });
        }

        quill.format("header", false, "user");
        quill.format("list", false, "user");
        quill.format("indent", false, "user");
        quill.format("align", false, "user");
        quill.format("blockquote", false, "user");
        quill.format("code-block", false, "user");
        quill.format("link", false, "user");
      });
    },
    [withQuill],
  );

  const handleTextColor = useCallback(
    (color: string) => {
      withQuill((quill) => {
        quill.format("color", color === "transparent" ? false : color, "user");
      });
    },
    [withQuill],
  );

  const handleHighlightColor = useCallback(
    (color: string) => {
      withQuill((quill) => {
        quill.format(
          "background",
          color === "transparent" ? false : color,
          "user",
        );
      });
    },
    [withQuill],
  );

  const handleHistory = useCallback(
    (event: ToolbarMouseEvent, type: "undo" | "redo") => {
      event.preventDefault();

      if (!isInteractive) return;

      const quill = getQuill();
      if (!quill) return;

      const historyModule = quill.getModule("history") as
        | { undo: () => void; redo: () => void }
        | undefined;

      if (!historyModule) return;
      quill.focus();

      if (type === "undo") {
        historyModule.undo();
      } else {
        historyModule.redo();
      }

      updateActiveStyles(quill.getSelection());
      updateOutputs(quill);
    },
    [getQuill, isInteractive, updateActiveStyles, updateOutputs],
  );

  return {
    handleAlign,
    handleBlockFormat,
    handleClearFormatting,
    handleHeading,
    handleHighlightColor,
    handleHistory,
    handleIndent,
    handleInlineFormat,
    handleList,
    handleScript,
    handleTextColor,
  };
}
