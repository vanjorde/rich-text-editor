"use client";

import { useCallback, useEffect, useState } from "react";
import type Quill from "quill";
import { enforceMaxCharCount, getPlainTextFromQuill } from "./editor-format";
import { sanitizeRichTextHtml } from "./html-safety";
import type { RichTextEditorChange, SyncingFlagRef } from "./types";

export type UpdateEditorOutputs = (
  quill: Quill,
  htmlFromChange?: string,
  options?: { emit?: boolean },
) => void;

type UseEditorValueParams = {
  defaultValue: string;
  editorReady: boolean;
  getQuill: () => Quill | null;
  isControlled: boolean;
  isInteractive: boolean;
  maxCharCount?: number;
  onChange?: (value: RichTextEditorChange) => void;
  syncingFromValueRef: SyncingFlagRef;
  updateActiveStyles: () => void;
  value?: string;
};

export function useEditorValue({
  defaultValue,
  editorReady,
  getQuill,
  isControlled,
  isInteractive,
  maxCharCount,
  onChange,
  syncingFromValueRef,
  updateActiveStyles,
  value,
}: UseEditorValueParams) {
  const [editorHtml, setEditorHtml] = useState(() =>
    sanitizeRichTextHtml(value ?? defaultValue),
  );
  const [isEmpty, setIsEmpty] = useState(true);

  const updateOutputs = useCallback<UpdateEditorOutputs>(
    (quill, htmlFromChange, { emit = false } = {}) => {
      //truncate first so every consumer of updateOutputs (typing, controlled
      //value sync, reference/link insertion, AI rewrite) shares one limit
      const truncated = enforceMaxCharCount(quill, maxCharCount);

      const plainText = getPlainTextFromQuill(quill);
      const editorIsEmpty = quill.getLength() <= 1 || plainText.trim() === "";

      setIsEmpty(editorIsEmpty);

      if (!emit) return;

      if (editorIsEmpty) {
        onChange?.({ html: "<p></p>", text: "", isEmpty: true, charCount: 0 });
        return;
      }

      //`htmlFromChange` is the pre-truncation HTML from the change event, so
      //re-read from the editor whenever we just trimmed content
      const html = sanitizeRichTextHtml(
        truncated
          ? quill.root.innerHTML
          : (htmlFromChange ?? quill.root.innerHTML),
      );

      onChange?.({
        html,
        text: plainText,
        isEmpty: false,
        charCount: plainText.length,
      });
    },
    [maxCharCount, onChange],
  );

  useEffect(() => {
    if (!isControlled) return;

    const nextHtml = sanitizeRichTextHtml(value ?? "");
    if (nextHtml === editorHtml) return;

    const frame = window.requestAnimationFrame(() => {
      syncingFromValueRef.current = true;
      setEditorHtml(nextHtml);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [editorHtml, isControlled, syncingFromValueRef, value]);

  useEffect(() => {
    if (!editorReady) return;
    if (!syncingFromValueRef.current) return;

    const frame = window.requestAnimationFrame(() => {
      if (!syncingFromValueRef.current) return;

      const quill = getQuill();
      if (!quill) return;

      syncingFromValueRef.current = false;

      //a controlled `value` longer than the limit is clamped here
      //emit the clamped result so the parent's state converges instead of silently
      //diverging from what the editor shows
      const truncated = enforceMaxCharCount(quill, maxCharCount);
      updateOutputs(quill, undefined, { emit: truncated && isControlled });
      updateActiveStyles();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [
    editorHtml,
    editorReady,
    getQuill,
    isControlled,
    maxCharCount,
    syncingFromValueRef,
    updateActiveStyles,
    updateOutputs,
  ]);

  const handleEditorChange = useCallback(
    (html: string, _delta: unknown, source: unknown) => {
      if (!isControlled) {
        setEditorHtml(html);
      }

      const quill = getQuill();
      if (!quill) return;

      updateOutputs(quill, html, {
        emit:
          source === "user" && isInteractive && !syncingFromValueRef.current,
      });
      updateActiveStyles();
    },
    [
      getQuill,
      isControlled,
      isInteractive,
      syncingFromValueRef,
      updateActiveStyles,
      updateOutputs,
    ],
  );

  return {
    editorHtml,
    handleEditorChange,
    isEmpty,
    updateOutputs,
  };
}
