"use client";

import { useCallback, useEffect } from "react";
import type Quill from "quill";
import type { Range } from "quill";
import type { SyncingFlagRef } from "./types";
import type { UpdateEditorOutputs } from "./use-editor-value";
import type { ReactQuillComponentType } from "./use-react-quill-component";

type UseQuillLifecycleParams = {
  aiRewriteBusy: boolean;
  ariaLabel: string;
  disabled: boolean;
  editorReady: boolean;
  getQuill: () => Quill | null;
  isInteractive: boolean;
  ReactQuill: ReactQuillComponentType | null;
  readOnly: boolean;
  setEditorReady: (editorReady: boolean) => void;
  syncingFromValueRef: SyncingFlagRef;
  updateActiveStyles: (selection?: Range | null) => void;
  updateOutputs: UpdateEditorOutputs;
};

const LINK_CLICK_MODE_CLASS = "rte-link-click-mode";

function findClosestLink(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Node)) return null;

  const element = target instanceof Element ? target : target.parentElement;
  return element?.closest<HTMLAnchorElement>("a[href]") ?? null;
}

export function useQuillLifecycle({
  aiRewriteBusy,
  ariaLabel,
  disabled,
  editorReady,
  getQuill,
  isInteractive,
  ReactQuill,
  readOnly,
  setEditorReady,
  syncingFromValueRef,
  updateActiveStyles,
  updateOutputs,
}: UseQuillLifecycleParams) {
  const applyRootSettings = useCallback(() => {
    const quill = getQuill();
    if (!quill) return;

    const canEdit = isInteractive && !aiRewriteBusy;

    quill.root.setAttribute("spellcheck", "false");
    quill.root.setAttribute("autocorrect", "off");
    quill.root.setAttribute("autocapitalize", "off");
    quill.root.setAttribute("role", "textbox");
    quill.root.setAttribute("aria-multiline", "true");
    quill.root.setAttribute("aria-label", ariaLabel);
    quill.root.setAttribute("aria-readonly", String(readOnly));
    quill.root.setAttribute("aria-disabled", String(disabled || aiRewriteBusy));
    quill.root.setAttribute("aria-busy", String(aiRewriteBusy));

    quill.enable(canEdit);
  }, [aiRewriteBusy, ariaLabel, disabled, getQuill, isInteractive, readOnly]);

  const registerClipboardMatchers = useCallback(() => {
    const quill = getQuill();
    if (!quill) return;

    const clipboard = quill.getModule("clipboard") as
      | {
          addMatcher: (
            selector: string,
            matcher: (node: HTMLElement, delta: unknown) => { ops: unknown[] },
          ) => void;
        }
      | undefined;

    clipboard?.addMatcher("img", () => ({ ops: [] }));
  }, [getQuill]);

  useEffect(() => {
    if (!ReactQuill) return;

    let frame = 0;

    const waitForEditor = () => {
      const quill = getQuill();

      if (!quill) {
        frame = window.requestAnimationFrame(waitForEditor);
        return;
      }

      setEditorReady(true);
      applyRootSettings();
      registerClipboardMatchers();
      updateOutputs(quill);
      updateActiveStyles(quill.getSelection());
      syncingFromValueRef.current = false;
    };

    frame = window.requestAnimationFrame(waitForEditor);

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [
    ReactQuill,
    applyRootSettings,
    getQuill,
    registerClipboardMatchers,
    setEditorReady,
    syncingFromValueRef,
    updateActiveStyles,
    updateOutputs,
  ]);

  useEffect(() => {
    if (!editorReady) return;

    const quill = getQuill();
    if (!quill) return;

    const canEdit = isInteractive && !aiRewriteBusy;

    quill.enable(canEdit);
    quill.root.setAttribute("aria-readonly", String(readOnly));
    quill.root.setAttribute("aria-disabled", String(disabled || aiRewriteBusy));
    quill.root.setAttribute("aria-busy", String(aiRewriteBusy));

    if (!canEdit) {
      quill.blur();
    }
  }, [aiRewriteBusy, disabled, editorReady, getQuill, isInteractive, readOnly]);

  useEffect(() => {
    if (!editorReady || !isInteractive) return;

    const quill = getQuill();
    if (!quill) return;

    const editorRoot = quill.root;
    let isModifierPressed = false;
    let hoveredLink: HTMLAnchorElement | null = null;
    let nativeLink: HTMLAnchorElement | null = null;
    let nativeLinkContentEditable: string | null = null;

    const restoreNativeLink = () => {
      if (!nativeLink) return;

      if (nativeLinkContentEditable === null) {
        nativeLink.removeAttribute("contenteditable");
      } else {
        nativeLink.setAttribute("contenteditable", nativeLinkContentEditable);
      }

      nativeLink = null;
      nativeLinkContentEditable = null;
    };

    const updateLinkClickMode = () => {
      editorRoot.classList.toggle(LINK_CLICK_MODE_CLASS, isModifierPressed);

      if (!isModifierPressed || !hoveredLink) {
        restoreNativeLink();
        return;
      }

      if (nativeLink === hoveredLink) return;

      restoreNativeLink();
      nativeLink = hoveredLink;
      nativeLinkContentEditable = nativeLink.getAttribute("contenteditable");
      nativeLink.setAttribute("contenteditable", "false");
    };

    const updateHoveredLink = (event: MouseEvent) => {
      const link = findClosestLink(event.target);
      hoveredLink = link && editorRoot.contains(link) ? link : null;
      updateLinkClickMode();
    };

    const clearHoveredLink = () => {
      hoveredLink = null;
      updateLinkClickMode();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      isModifierPressed = event.ctrlKey || event.metaKey;
      updateLinkClickMode();
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      isModifierPressed = event.ctrlKey || event.metaKey;
      updateLinkClickMode();
    };

    const clearLinkClickMode = () => {
      isModifierPressed = false;
      clearHoveredLink();
    };

    editorRoot.addEventListener("mouseover", updateHoveredLink, true);
    editorRoot.addEventListener("mouseleave", clearHoveredLink);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", clearLinkClickMode);

    return () => {
      editorRoot.removeEventListener("mouseover", updateHoveredLink, true);
      editorRoot.removeEventListener("mouseleave", clearHoveredLink);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", clearLinkClickMode);
      clearLinkClickMode();
    };
  }, [editorReady, getQuill, isInteractive]);
}
