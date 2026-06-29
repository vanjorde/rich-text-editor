"use client";

import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { buildGroupColorMap } from "./reference-group-colors";
import type {
  ReferenceMenuPosition,
  ReferenceMenuState,
  RichTextReferenceGroup,
  RichTextReferenceOption,
} from "./types";

const REFERENCE_MENU_GAP = 4;
const REFERENCE_MENU_VIEWPORT_PADDING = 8;
const REFERENCE_MENU_MAX_HEIGHT = 320;

type ReferenceMenuProps = {
  state: ReferenceMenuState;
  popupRef: React.RefObject<HTMLDivElement | null>;
  groups: RichTextReferenceGroup[];
  onActiveIndexChange: (index: number) => void;
  onPositionChange: (position: ReferenceMenuPosition) => void;
  onSelect: (option: RichTextReferenceOption) => void;
};

type ViewportBounds = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

function getViewportBounds(): ViewportBounds {
  const visualViewport = window.visualViewport;

  if (visualViewport) {
    return {
      top: visualViewport.offsetTop,
      right: visualViewport.offsetLeft + visualViewport.width,
      bottom: visualViewport.offsetTop + visualViewport.height,
      left: visualViewport.offsetLeft,
    };
  }

  return {
    top: 0,
    right: Math.min(window.innerWidth, document.documentElement.clientWidth),
    bottom: Math.min(window.innerHeight, document.documentElement.clientHeight),
    left: 0,
  };
}

function getMenuDesiredHeight(menu: HTMLDivElement): number {
  const inner = menu.querySelector<HTMLElement>(".rte-reference-menu-inner");

  if (!inner) {
    return Math.min(REFERENCE_MENU_MAX_HEIGHT, menu.scrollHeight);
  }

  const menuChromeHeight = Math.max(0, menu.offsetHeight - inner.offsetHeight);

  return Math.min(
    REFERENCE_MENU_MAX_HEIGHT,
    inner.scrollHeight + menuChromeHeight,
  );
}

function calculateMenuPosition(
  menu: HTMLDivElement,
  state: ReferenceMenuState,
): ReferenceMenuPosition | null {
  const container =
    menu.offsetParent instanceof HTMLElement
      ? menu.offsetParent
      : menu.parentElement;

  if (!container) return null;

  const containerRect = container.getBoundingClientRect();
  const viewport = getViewportBounds();
  const menuWidth = menu.offsetWidth;
  const desiredHeight = getMenuDesiredHeight(menu);
  const anchorTopViewport = containerRect.top + state.anchorTop;
  const anchorBottomViewport = containerRect.top + state.anchorBottom;
  const availableBelow = Math.max(
    0,
    viewport.bottom -
      REFERENCE_MENU_VIEWPORT_PADDING -
      anchorBottomViewport -
      REFERENCE_MENU_GAP,
  );
  const availableAbove = Math.max(
    0,
    anchorTopViewport -
      viewport.top -
      REFERENCE_MENU_VIEWPORT_PADDING -
      REFERENCE_MENU_GAP,
  );
  const placement =
    desiredHeight > availableBelow && availableAbove > availableBelow
      ? "top"
      : "bottom";
  const availableHeight = placement === "top" ? availableAbove : availableBelow;
  const maxHeight = Math.max(
    0,
    Math.min(REFERENCE_MENU_MAX_HEIGHT, availableHeight),
  );
  const renderedHeight = Math.min(desiredHeight, maxHeight);
  let top =
    placement === "top"
      ? state.anchorTop - renderedHeight - REFERENCE_MENU_GAP
      : state.anchorBottom + REFERENCE_MENU_GAP;
  const minViewportLeft = viewport.left + REFERENCE_MENU_VIEWPORT_PADDING;
  const maxViewportLeft = Math.max(
    minViewportLeft,
    viewport.right - REFERENCE_MENU_VIEWPORT_PADDING - menuWidth,
  );
  const leftViewport = containerRect.left + state.left;
  const clampedLeftViewport = Math.min(
    Math.max(leftViewport, minViewportLeft),
    maxViewportLeft,
  );
  const left = clampedLeftViewport - containerRect.left;
  const minViewportTop = viewport.top + REFERENCE_MENU_VIEWPORT_PADDING;
  const maxViewportBottom = viewport.bottom - REFERENCE_MENU_VIEWPORT_PADDING;
  const topViewport = containerRect.top + top;

  if (topViewport < minViewportTop) {
    top += minViewportTop - topViewport;
  }

  const bottomViewport = containerRect.top + top + renderedHeight;

  if (bottomViewport > maxViewportBottom) {
    top -= bottomViewport - maxViewportBottom;
  }

  return {
    top: Math.round(top),
    left: Math.round(left),
    placement,
    maxHeight: Math.floor(maxHeight),
  };
}

export function ReferenceMenu({
  state,
  popupRef,
  groups,
  onActiveIndexChange,
  onPositionChange,
  onSelect,
}: ReferenceMenuProps) {
  const groupColorMap = useMemo(() => {
    const allGroupNames = [
      ...new Set(
        state.options.map((option) => option.group).filter((group): group is string => !!group),
      ),
    ];

    return buildGroupColorMap(groups, allGroupNames);
  }, [groups, state.options]);

  useLayoutEffect(() => {
    if (!state.isOpen) return;

    const popup = popupRef.current;
    if (!popup) return;

    const updatePosition = () => {
      const position = calculateMenuPosition(popup, state);

      if (position) {
        onPositionChange(position);
      }
    };

    updatePosition();

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(updatePosition);

    resizeObserver?.observe(popup);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    window.visualViewport?.addEventListener("resize", updatePosition);
    window.visualViewport?.addEventListener("scroll", updatePosition);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      window.visualViewport?.removeEventListener("resize", updatePosition);
      window.visualViewport?.removeEventListener("scroll", updatePosition);
    };
  }, [
    onPositionChange,
    popupRef,
    state,
    state.anchorBottom,
    state.anchorTop,
    state.isOpen,
    state.left,
  ]);

  useEffect(() => {
    if (!state.isOpen) return;

    const menuInner = popupRef.current?.querySelector<HTMLElement>(
      ".rte-reference-menu-inner",
    );
    const activeOption = menuInner?.querySelector<HTMLElement>(
      ".rte-reference-option.active",
    );

    if (!menuInner || !activeOption) return;

    const menuRect = menuInner.getBoundingClientRect();
    const optionRect = activeOption.getBoundingClientRect();

    if (optionRect.top < menuRect.top) {
      menuInner.scrollTop -= menuRect.top - optionRect.top;
    } else if (optionRect.bottom > menuRect.bottom) {
      menuInner.scrollTop += optionRect.bottom - menuRect.bottom;
    }
  }, [popupRef, state.activeIndex, state.isOpen]);

  if (!state.isOpen) return null;

  return (
    <div
      ref={popupRef}
      className={`rte-reference-menu placement-${state.placement}`}
      role="listbox"
      aria-label="Reference suggestions"
      style={{ top: state.top, left: state.left, maxHeight: state.maxHeight }}
    >
      <div
        className="rte-reference-menu-inner"
        style={{ maxHeight: Math.max(0, state.maxHeight - 2) }}
      >
        {state.isLoading && state.options.length === 0 ? (
          <div className="rte-reference-empty">
            <svg
              className="rte-reference-spinner"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
            </svg>
            <span>Loading references...</span>
          </div>
        ) : state.options.length === 0 ? (
          <div className="rte-reference-empty">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="rte-reference-empty-icon"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" strokeLinecap="round" />
            </svg>
            <span>No references found</span>
          </div>
        ) : (
          state.options.map((option, index) => {
            const groupColors = option.group
              ? groupColorMap.get(option.group)
              : undefined;

            return (
              <button
                key={`${option.group ?? ""}:${option.label}:${index}`}
                type="button"
                className={`rte-reference-option ${
                  index === state.activeIndex ? "active" : ""
                }`.trim()}
                role="option"
                aria-selected={index === state.activeIndex}
                onMouseMove={() => onActiveIndexChange(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  onSelect(option);
                }}
              >
                <span className="rte-reference-option-main">
                  <span className="rte-reference-option-label">{option.label}</span>
                  {option.group && (
                    <span
                      className="rte-reference-option-group"
                      style={
                        groupColors
                          ? {
                              backgroundColor: groupColors.bg,
                              color: groupColors.text,
                              borderColor: groupColors.border,
                            }
                          : undefined
                      }
                    >
                      {option.group}
                    </span>
                  )}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
