"use client";

import { useEffect, useId, useRef } from "react";
import type { LinkPopoverState } from "./types";

type LinkPopoverProps = {
  state: LinkPopoverState;
  onUrlChange: (url: string) => void;
  onApply: () => void;
  onRemove: () => void;
  onClose: () => void;
};

export function LinkPopover({
  state,
  onUrlChange,
  onApply,
  onRemove,
  onClose,
}: LinkPopoverProps) {
  const titleId = useId();
  const inputId = useId();
  const helpId = useId();
  const errorId = useId();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!state.isOpen) return;

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [state.isOpen]);

  useEffect(() => {
    if (!state.isOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const frame = window.requestAnimationFrame(() => {
      document.addEventListener("mousedown", handleMouseDown);
      document.addEventListener("keydown", handleKeyDown);
    });

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, state.isOpen]);

  if (!state.isOpen) return null;

  const describedBy = state.error
    ? errorId
    : !state.hasSelection && !state.hasExistingLink
      ? helpId
      : undefined;

  return (
    <div
      ref={popoverRef}
      className="rte-link-popover"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
    >
      <div className="rte-link-popover-header">
        <h3 id={titleId} className="rte-link-popover-title">
          {state.hasExistingLink ? "Edit link" : "Add link"}
        </h3>
        <button
          type="button"
          className="rte-link-close"
          onClick={onClose}
          aria-label="Close link editor"
        >
          &times;
        </button>
      </div>

      <label className="rte-link-label" htmlFor={inputId}>
        URL
      </label>
      <input
        ref={inputRef}
        id={inputId}
        className="rte-link-input"
        value={state.url}
        onChange={(event) => onUrlChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onApply();
          }

          if (event.key === "Escape") {
            event.preventDefault();
            onClose();
          }
        }}
        placeholder="https://example.com"
        aria-invalid={state.error ? "true" : "false"}
        aria-describedby={describedBy}
      />

      {!state.hasSelection && !state.hasExistingLink && (
        <p id={helpId} className="rte-link-help">
          No text is selected, so the URL will be inserted as text.
        </p>
      )}

      {state.error && (
        <p id={errorId} className="rte-link-error">
          {state.error}
        </p>
      )}

      <div className="rte-link-actions">
        <button type="button" className="rte-link-primary" onClick={onApply}>
          Apply
        </button>
        {state.hasExistingLink && (
          <button
            type="button"
            className="rte-link-secondary"
            onClick={onRemove}
          >
            Remove
          </button>
        )}
        <button type="button" className="rte-link-secondary" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}
