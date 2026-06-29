"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type Quill from "quill";
import type { Range } from "quill";
import { normalizeLinkUrl } from "./html-safety";
import {
  getReferenceQuery,
  resolveReferenceOptions,
} from "./reference-service";
import type {
  ReferenceMenuPosition,
  ReferenceMenuState,
  RichTextEditorProps,
  RichTextReferenceOption,
  SyncingFlagRef,
} from "./types";
import type { UpdateEditorOutputs } from "./use-editor-value";

const DEFAULT_REFERENCE_MENU_MAX_HEIGHT = 320;

type UseReferenceControllerParams = Pick<
  RichTextEditorProps,
  | "maxReferenceSuggestions"
  | "minReferenceQueryLength"
  | "onReferenceSelect"
  | "referenceDebounceMs"
  | "referenceProvider"
  | "references"
  | "referenceTrigger"
> & {
  editorReady: boolean;
  getQuill: () => Quill | null;
  isInteractive: boolean;
  syncingFromValueRef: SyncingFlagRef;
  updateActiveStyles: (selection?: Range | null) => void;
  updateOutputs: UpdateEditorOutputs;
};

function createInitialReferenceMenu(): ReferenceMenuState {
  return {
    isOpen: false,
    query: "",
    triggerIndex: 0,
    cursorIndex: 0,
    anchorTop: 0,
    anchorBottom: 0,
    top: 0,
    left: 0,
    placement: "bottom",
    maxHeight: DEFAULT_REFERENCE_MENU_MAX_HEIGHT,
    activeIndex: 0,
    isLoading: false,
    options: [],
  };
}

export function useReferenceController({
  editorReady,
  getQuill,
  isInteractive,
  maxReferenceSuggestions = 100,
  minReferenceQueryLength = 0,
  onReferenceSelect,
  referenceDebounceMs = 150,
  referenceProvider,
  references = [],
  referenceTrigger = "#",
  syncingFromValueRef,
  updateActiveStyles,
  updateOutputs,
}: UseReferenceControllerParams) {
  const referencePopupRef = useRef<HTMLDivElement | null>(null);
  const referenceRequestIdRef = useRef(0);
  const [referenceMenu, setReferenceMenu] = useState<ReferenceMenuState>(() =>
    createInitialReferenceMenu(),
  );
  const referenceMenuRef = useRef(referenceMenu);

  useEffect(() => {
    referenceMenuRef.current = referenceMenu;
  }, [referenceMenu]);

  //keep the latest reference source in refs so the resolve effect below does
  //not re-run (aborting and refetching) when consumers pass inline
  //`references` arrays or `referenceProvider` functions that change identity
  //on every render. Effects depend on the stable booleans derived from these.
  const referencesRef = useRef(references);
  const referenceProviderRef = useRef(referenceProvider);

  useEffect(() => {
    referencesRef.current = references;
    referenceProviderRef.current = referenceProvider;
  }, [references, referenceProvider]);

  const hasReferenceProvider = Boolean(referenceProvider);
  const hasReferenceSource = hasReferenceProvider || references.length > 0;

  const closeReferenceMenu = useCallback(() => {
    setReferenceMenu((current) => {
      if (
        !current.isOpen &&
        !current.isLoading &&
        current.options.length === 0
      ) {
        return current;
      }

      return {
        ...current,
        isOpen: false,
        isLoading: false,
        options: [],
        activeIndex: 0,
      };
    });
  }, []);

  const setReferenceActiveIndex = useCallback((activeIndex: number) => {
    setReferenceMenu((current) => ({
      ...current,
      activeIndex,
    }));
  }, []);

  const setReferenceMenuPosition = useCallback(
    (position: ReferenceMenuPosition) => {
      setReferenceMenu((current) => {
        if (!current.isOpen) return current;

        const hasSamePosition =
          Math.abs(current.top - position.top) < 0.5 &&
          Math.abs(current.left - position.left) < 0.5 &&
          Math.abs(current.maxHeight - position.maxHeight) < 0.5 &&
          current.placement === position.placement;

        if (hasSamePosition) return current;

        return {
          ...current,
          ...position,
        };
      });
    },
    [],
  );

  const updateReferenceMenu = useCallback(
    (quill: Quill, selection?: Range | null) => {
      if (!isInteractive || !hasReferenceSource) {
        closeReferenceMenu();
        return;
      }

      const query = getReferenceQuery(
        quill,
        selection ?? quill.getSelection(),
        referenceTrigger,
      );

      if (!query) {
        closeReferenceMenu();
        return;
      }

      setReferenceMenu((current) => {
        const isSameLookup =
          current.isOpen &&
          current.query === query.query &&
          current.triggerIndex === query.triggerIndex;

        return {
          ...current,
          ...query,
          isOpen: true,
          placement: isSameLookup ? current.placement : "bottom",
          maxHeight: isSameLookup
            ? current.maxHeight
            : DEFAULT_REFERENCE_MENU_MAX_HEIGHT,
          activeIndex: isSameLookup ? current.activeIndex : 0,
          options: isSameLookup ? current.options : [],
          isLoading: isSameLookup ? current.isLoading : false,
        };
      });
    },
    [closeReferenceMenu, hasReferenceSource, isInteractive, referenceTrigger],
  );

  const selectReference = useCallback(
    (option: RichTextReferenceOption) => {
      if (!isInteractive) return;

      const quill = getQuill();
      const label = option.label.trim();

      if (!quill || !label) return;

      quill.focus();

      const currentMenu = referenceMenuRef.current;
      const currentRange = quill.getSelection(true);
      const cursorIndex =
        currentRange &&
        currentRange.length === 0 &&
        currentRange.index >= currentMenu.triggerIndex
          ? currentRange.index
          : currentMenu.cursorIndex;
      const deleteLength = Math.max(0, cursorIndex - currentMenu.triggerIndex);
      const insertIndex = currentMenu.triggerIndex;

      syncingFromValueRef.current = true;

      try {
        quill.deleteText(insertIndex, deleteLength, "user");

        const normalizedLink = option.link ? normalizeLinkUrl(option.link) : "";

        if (normalizedLink) {
          quill.insertText(insertIndex, label, "link", normalizedLink, "user");
        } else {
          quill.insertText(insertIndex, label, "user");
        }

        quill.insertText(insertIndex + label.length, " ", "user");

        if (normalizedLink) {
          quill.formatText(
            insertIndex + label.length,
            1,
            "link",
            false,
            "silent",
          );
        }

        quill.setSelection(insertIndex + label.length + 1, 0, "silent");
      } finally {
        syncingFromValueRef.current = false;
      }

      closeReferenceMenu();
      onReferenceSelect?.(option);
      updateActiveStyles(quill.getSelection());
      updateOutputs(quill, undefined, { emit: true });
    },
    [
      closeReferenceMenu,
      getQuill,
      isInteractive,
      onReferenceSelect,
      syncingFromValueRef,
      updateActiveStyles,
      updateOutputs,
    ],
  );

  const handleReferenceKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const currentMenu = referenceMenuRef.current;

      if (!currentMenu.isOpen) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        event.stopPropagation();
        setReferenceMenu((current) => ({
          ...current,
          activeIndex:
            current.options.length === 0
              ? 0
              : (current.activeIndex + 1) % current.options.length,
        }));
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        event.stopPropagation();
        setReferenceMenu((current) => ({
          ...current,
          activeIndex:
            current.options.length === 0
              ? 0
              : (current.activeIndex - 1 + current.options.length) %
                current.options.length,
        }));
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeReferenceMenu();
        return;
      }

      if (event.key === "Enter" || event.key === "Tab") {
        const option = currentMenu.options[currentMenu.activeIndex];

        if (option) {
          event.preventDefault();
          event.stopPropagation();
          selectReference(option);
        }
      }
    },
    [closeReferenceMenu, selectReference],
  );

  const handleSelectionChange = useCallback(
    (selection: Range | null) => {
      if (!isInteractive) {
        closeReferenceMenu();
        return;
      }

      updateActiveStyles(selection);
      const quill = getQuill();

      if (quill) {
        updateReferenceMenu(quill, selection);
      }
    },
    [
      closeReferenceMenu,
      getQuill,
      isInteractive,
      updateActiveStyles,
      updateReferenceMenu,
    ],
  );

  useEffect(() => {
    if (!editorReady || !isInteractive) return;

    const quill = getQuill();
    if (!quill) return;

    quill.root.addEventListener("keydown", handleReferenceKeyDown, true);

    return () => {
      quill.root.removeEventListener("keydown", handleReferenceKeyDown, true);
    };
  }, [editorReady, getQuill, handleReferenceKeyDown, isInteractive]);

  useEffect(() => {
    if (!referenceMenu.isOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target;
      const quill = getQuill();

      if (!(target instanceof Node)) return;
      if (referencePopupRef.current?.contains(target)) return;
      if (quill?.root.contains(target)) return;

      closeReferenceMenu();
    };

    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [closeReferenceMenu, getQuill, referenceMenu.isOpen]);

  useEffect(() => {
    if (!referenceMenu.isOpen) return;

    if (referenceMenu.query.length < minReferenceQueryLength) {
      const frame = window.requestAnimationFrame(() => {
        setReferenceMenu((current) => ({
          ...current,
          isLoading: false,
          options: [],
          activeIndex: 0,
        }));
      });

      return () => window.cancelAnimationFrame(frame);
    }

    const requestId = referenceRequestIdRef.current + 1;
    referenceRequestIdRef.current = requestId;
    const abortController = new AbortController();
    let cancelled = false;

    const loadingTimeout = window.setTimeout(() => {
      setReferenceMenu((current) => ({
        ...current,
        isLoading: true,
      }));
    }, 0);

    const resolveReferences = async () => {
      try {
        const nextOptions = await resolveReferenceOptions({
          references: referencesRef.current,
          referenceProvider: referenceProviderRef.current,
          query: referenceMenu.query,
          maxResults: maxReferenceSuggestions,
          signal: abortController.signal,
        });

        if (
          cancelled ||
          abortController.signal.aborted ||
          referenceRequestIdRef.current !== requestId
        ) {
          return;
        }

        setReferenceMenu((current) => {
          if (
            !current.isOpen ||
            current.query !== referenceMenu.query ||
            current.triggerIndex !== referenceMenu.triggerIndex
          ) {
            return current;
          }

          return {
            ...current,
            isLoading: false,
            options: nextOptions,
            activeIndex:
              nextOptions.length === 0
                ? 0
                : Math.min(current.activeIndex, nextOptions.length - 1),
          };
        });
      } catch {
        if (
          cancelled ||
          abortController.signal.aborted ||
          referenceRequestIdRef.current !== requestId
        ) {
          return;
        }

        setReferenceMenu((current) => ({
          ...current,
          isLoading: false,
          options: [],
          activeIndex: 0,
        }));
      }
    };

    const timeout = window.setTimeout(
      () => void resolveReferences(),
      hasReferenceProvider ? Math.max(0, referenceDebounceMs) : 0,
    );

    return () => {
      cancelled = true;
      abortController.abort();
      window.clearTimeout(loadingTimeout);
      window.clearTimeout(timeout);
    };
  }, [
    hasReferenceProvider,
    maxReferenceSuggestions,
    minReferenceQueryLength,
    referenceDebounceMs,
    referenceMenu.isOpen,
    referenceMenu.query,
    referenceMenu.triggerIndex,
  ]);

  return {
    closeReferenceMenu,
    handleSelectionChange,
    referenceMenu,
    referencePopupRef,
    selectReference,
    setReferenceActiveIndex,
    setReferenceMenuPosition,
    updateReferenceMenu,
  };
}
