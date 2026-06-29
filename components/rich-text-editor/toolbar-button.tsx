"use client";

import React, { useRef, useState } from "react";

interface ToolbarButtonProps {
  icon: React.ReactNode;
  label: string;
  onMouseDown: (e: React.MouseEvent<HTMLButtonElement>) => void;
  isActive?: boolean;
  disabled?: boolean;
}

export function ToolbarButton({
  icon,
  label,
  onMouseDown,
  isActive,
  disabled = false,
}: ToolbarButtonProps) {
  const [isTooltipVisible, setIsTooltipVisible] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  const showTooltip = () => {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();
    setTooltipPosition({
      top: rect.bottom + 8,
      left: rect.left + rect.width / 2,
    });
    setIsTooltipVisible(true);
  };

  const hideTooltip = () => setIsTooltipVisible(false);

  return (
    <div className="rte-tooltip">
      <button
        ref={buttonRef}
        type="button"
        onMouseDown={onMouseDown}
        onClick={(event) => {
          if (!disabled && event.detail === 0) {
            onMouseDown(event);
          }
        }}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        onFocus={showTooltip}
        onBlur={hideTooltip}
        className={`rte-toolbar-btn ${isActive ? "active" : ""}`}
        aria-label={label}
        aria-pressed={isActive === undefined ? undefined : isActive}
        disabled={disabled}
      >
        {icon}
      </button>
      {isTooltipVisible && (
        <span
          className="rte-tooltip-content rte-tooltip-visible"
          style={{
            top: tooltipPosition.top,
            left: tooltipPosition.left,
            transform: "translateX(-50%)",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
