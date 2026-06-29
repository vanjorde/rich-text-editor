"use client";

import { useCallback, useState } from "react";
import type React from "react";
import type Quill from "quill";
import type { Range } from "quill";
import { normalizeLinkUrl } from "./html-safety";
import type { LinkPopoverState } from "./types";
import type { UpdateEditorOutputs } from "./use-editor-value";

type UseLinkControllerParams = {
  getQuill: () => Quill | null;
  isInteractive: boolean;
  updateActiveStyles: (selection?: Range | null) => void;
  updateOutputs: UpdateEditorOutputs;
};

function createInitialLinkPopover(): LinkPopoverState {
  return {
    isOpen: false,
    url: "",
    error: "",
    range: null,
    hasSelection: false,
    hasExistingLink: false,
  };
}

export function useLinkController({
  getQuill,
  isInteractive,
  updateActiveStyles,
  updateOutputs,
}: UseLinkControllerParams) {
  const [linkPopover, setLinkPopover] = useState<LinkPopoverState>(() =>
    createInitialLinkPopover(),
  );

  const closeLinkPopover = useCallback(() => {
    setLinkPopover((current) => ({
      ...current,
      isOpen: false,
      error: "",
    }));
  }, []);

  const handleLinkUrlChange = useCallback((url: string) => {
    setLinkPopover((current) => ({
      ...current,
      url,
      error: "",
    }));
  }, []);

  const handleLink = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();

      if (!isInteractive) return;

      const quill = getQuill();
      if (!quill) return;

      quill.focus();

      const range = quill.getSelection(true);
      if (!range) return;

      const format = quill.getFormat(range);
      const existingUrl = typeof format.link === "string" ? format.link : "";

      setLinkPopover({
        isOpen: true,
        url: existingUrl,
        error: "",
        range: { index: range.index, length: range.length },
        hasSelection: range.length > 0,
        hasExistingLink: Boolean(existingUrl),
      });
    },
    [getQuill, isInteractive],
  );

  const applyLink = useCallback(() => {
    const quill = getQuill();
    const range = linkPopover.range;

    if (!quill || !range || !isInteractive) return;

    const normalizedUrl = normalizeLinkUrl(linkPopover.url);

    if (!normalizedUrl) {
      setLinkPopover((current) => ({
        ...current,
        error: "Enter a valid http, https, mailto, tel, anchor, or relative URL.",
      }));
      return;
    }

    quill.focus();

    if (range.length > 0) {
      quill.formatText(
        range.index,
        range.length,
        "link",
        normalizedUrl,
        "user",
      );
    } else if (linkPopover.hasExistingLink) {
      quill.format("link", normalizedUrl, "user");
    } else {
      quill.insertText(
        range.index,
        normalizedUrl,
        "link",
        normalizedUrl,
        "user",
      );
      quill.setSelection(range.index + normalizedUrl.length, 0, "silent");
    }

    closeLinkPopover();
    updateActiveStyles(quill.getSelection());
    updateOutputs(quill);
  }, [
    closeLinkPopover,
    getQuill,
    isInteractive,
    linkPopover.hasExistingLink,
    linkPopover.range,
    linkPopover.url,
    updateActiveStyles,
    updateOutputs,
  ]);

  const removeLink = useCallback(() => {
    const quill = getQuill();
    const range = linkPopover.range;

    if (!quill || !range || !isInteractive) return;

    quill.focus();

    if (range.length > 0) {
      quill.formatText(range.index, range.length, "link", false, "user");
    } else {
      quill.format("link", false, "user");
    }

    closeLinkPopover();
    updateActiveStyles(quill.getSelection());
    updateOutputs(quill);
  }, [
    closeLinkPopover,
    getQuill,
    isInteractive,
    linkPopover.range,
    updateActiveStyles,
    updateOutputs,
  ]);

  return {
    applyLink,
    closeLinkPopover,
    handleLink,
    handleLinkUrlChange,
    linkPopover,
    removeLink,
  };
}
