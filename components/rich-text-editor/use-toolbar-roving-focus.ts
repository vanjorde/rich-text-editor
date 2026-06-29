"use client";

import { useCallback, useEffect } from "react";
import type React from "react";

/**
 * Implements the WAI-ARIA toolbar keyboard pattern: the toolbar is a single
 * tab stop and Arrow/Home/End move focus between the buttons inside it.
 *
 * Roving `tabindex` is applied directly to the rendered buttons (matched by the
 * shared `.rte-toolbar-btn` class, which excludes color-swatch buttons) so the
 * child button components do not need to thread a tabindex prop. The color
 * dropdown swatches use a different class and are intentionally not part of the
 * roving set.
 */
export function useToolbarRovingFocus(
  toolbarRef: React.RefObject<HTMLDivElement | null>,
) {
  const getButtons = useCallback((): HTMLButtonElement[] => {
    const toolbar = toolbarRef.current;
    if (!toolbar) return [];

    return Array.from(
      toolbar.querySelectorAll<HTMLButtonElement>("button.rte-toolbar-btn"),
    );
  }, [toolbarRef]);

  const setRovingTarget = useCallback(
    (target: HTMLButtonElement | null) => {
      for (const button of getButtons()) {
        button.setAttribute("tabindex", button === target ? "0" : "-1");
      }
    },
    [getButtons],
  );

  //ensure exactly one enabled button is the tab stop. Runs on every render but
  //only mutates the DOM when there is no valid target yet (initial mount) or
  //the current target became disabled, so it never stomps the user's position.
  useEffect(() => {
    const buttons = getButtons();
    const enabled = buttons.filter((button) => !button.disabled);
    if (enabled.length === 0) return;

    const current = buttons.find(
      (button) => button.getAttribute("tabindex") === "0" && !button.disabled,
    );
    if (current) return;

    setRovingTarget(enabled[0]);
  });

  const handleFocus = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      const target = event.target;

      if (
        target instanceof HTMLButtonElement &&
        target.classList.contains("rte-toolbar-btn")
      ) {
        setRovingTarget(target);
      }
    },
    [setRovingTarget],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const { key } = event;

      if (
        key !== "ArrowLeft" &&
        key !== "ArrowRight" &&
        key !== "Home" &&
        key !== "End"
      ) {
        return;
      }

      const buttons = getButtons().filter((button) => !button.disabled);
      if (buttons.length === 0) return;

      const currentIndex = buttons.findIndex(
        (button) => button === document.activeElement,
      );
      if (currentIndex === -1) return;

      event.preventDefault();

      let nextIndex = currentIndex;
      if (key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % buttons.length;
      } else if (key === "ArrowLeft") {
        nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
      } else if (key === "Home") {
        nextIndex = 0;
      } else if (key === "End") {
        nextIndex = buttons.length - 1;
      }

      const next = buttons[nextIndex];
      setRovingTarget(next);
      next.focus();
    },
    [getButtons, setRovingTarget],
  );

  return { handleFocus, handleKeyDown };
}
