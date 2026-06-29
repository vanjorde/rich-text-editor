"use client";

import { useCallback, useState } from "react";
import type Quill from "quill";
import type { Range } from "quill";
import {
  createDefaultActiveStyles,
  getActiveEditorStyleState,
  getInactiveEditorStyleState,
} from "./editor-format";
import type { ActiveStyles, PlaceholderVariant } from "./types";

type UseActiveEditorStylesParams = {
  getQuill: () => Quill | null;
};

type HistoryModule = {
  stack: {
    undo: unknown[];
    redo: unknown[];
  };
};

function getHistoryState(quill: Quill): Pick<ActiveStyles, "canUndo" | "canRedo"> {
  const history = quill.getModule("history") as HistoryModule | undefined;
  if (!history?.stack) return { canUndo: false, canRedo: false };

  return {
    canUndo: history.stack.undo.length > 0,
    canRedo: history.stack.redo.length > 0,
  };
}

export function useActiveEditorStyles({ getQuill }: UseActiveEditorStylesParams) {
  const [placeholderVariant, setPlaceholderVariant] =
    useState<PlaceholderVariant>("paragraph");
  const [activeStyles, setActiveStyles] = useState<ActiveStyles>(() =>
    createDefaultActiveStyles(),
  );
  const [activeTextColor, setActiveTextColor] = useState("");
  const [activeHighlightColor, setActiveHighlightColor] = useState("");

  const applyStyleState = useCallback(
    ({
      activeStyles: nextActiveStyles,
      activeTextColor: nextActiveTextColor,
      activeHighlightColor: nextActiveHighlightColor,
      placeholderVariant: nextPlaceholderVariant,
    }: ReturnType<typeof getActiveEditorStyleState>) => {
      setActiveStyles(nextActiveStyles);
      setActiveTextColor(nextActiveTextColor);
      setActiveHighlightColor(nextActiveHighlightColor);
      setPlaceholderVariant(nextPlaceholderVariant);
    },
    [],
  );

  const updateActiveStyles = useCallback(
    (selection?: Range | null) => {
      const quill = getQuill();
      if (!quill) return;

      const range = selection ?? quill.getSelection();
      const historyState = getHistoryState(quill);

      if (!range) {
        const state = getInactiveEditorStyleState(quill.getFormat(0, 1));
        state.activeStyles.canUndo = historyState.canUndo;
        state.activeStyles.canRedo = historyState.canRedo;
        applyStyleState(state);
        return;
      }

      const state = getActiveEditorStyleState(quill.getFormat(range));
      state.activeStyles.canUndo = historyState.canUndo;
      state.activeStyles.canRedo = historyState.canRedo;
      applyStyleState(state);
    },
    [applyStyleState, getQuill],
  );

  return {
    activeHighlightColor,
    activeStyles,
    activeTextColor,
    placeholderVariant,
    updateActiveStyles,
  };
}
