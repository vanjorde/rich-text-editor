"use client";

import React, { useEffect, useRef, useState } from "react";
import type { ColorOption } from "./types";

interface ColorPickerProps {
  icon: React.ReactNode;
  label: string;
  colors: ColorOption[];
  onSelectColor: (color: string) => void;
  activeColor?: string;
  disabled?: boolean;
}

export function ColorPicker({
  icon,
  label,
  colors,
  onSelectColor,
  activeColor,
  disabled = false,
}: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen || disabled) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [disabled, isOpen]);

  useEffect(() => {
    if (!disabled) return;

    const timeout = window.setTimeout(() => setIsOpen(false), 0);

    return () => window.clearTimeout(timeout);
  }, [disabled]);

  const normalizeColor = (color: string): string => {
    if (!color) return "";

    const rgbMatch = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (rgbMatch) {
      const r = parseInt(rgbMatch[1]).toString(16).padStart(2, "0");
      const g = parseInt(rgbMatch[2]).toString(16).padStart(2, "0");
      const b = parseInt(rgbMatch[3]).toString(16).padStart(2, "0");

      return `#${r}${g}${b}`;
    }

    return color.toLowerCase();
  };

  const isColorActive = (colorValue: string): boolean => {
    if (!activeColor) return false;
    return normalizeColor(activeColor) === normalizeColor(colorValue);
  };

  const selectColor = (color: string) => {
    if (disabled) return;

    onSelectColor(color);
    setIsOpen(false);
  };

  const handleMouseEnter = () => {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();
    setTooltipPosition({
      top: rect.bottom + 8,
      left: rect.left + rect.width / 2,
    });
    setIsHovered(true);
  };

  return (
    <div ref={containerRef} className="rte-color-picker">
      <div className="rte-tooltip">
        <button
          ref={buttonRef}
          type="button"
          onMouseDown={(event) => {
            event.preventDefault();
            if (disabled) return;
            setIsOpen((current) => !current);
          }}
          onClick={(event) => {
            if (!disabled && event.detail === 0) {
              setIsOpen((current) => !current);
            }
          }}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={() => setIsHovered(false)}
          onFocus={handleMouseEnter}
          onBlur={() => setIsHovered(false)}
          className="rte-toolbar-btn"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          disabled={disabled}
        >
          <div className="rte-color-btn-content">
            {icon}
            {activeColor &&
              activeColor !== "transparent" &&
              activeColor !== "rgb(0, 0, 0)" && (
                <div
                  className="rte-color-indicator"
                  style={{ backgroundColor: activeColor }}
                />
              )}
          </div>
        </button>
        {isHovered && (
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

      {isOpen && !disabled && (
        <div className="rte-color-dropdown" role="menu" aria-label={label}>
          <div className="rte-color-grid">
            {colors.map((color) => (
              <button
                key={color.value}
                type="button"
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectColor(color.value);
                }}
                onClick={(event) => {
                  if (event.detail === 0) {
                    selectColor(color.value);
                  }
                }}
                className={`rte-color-swatch ${
                  isColorActive(color.value) ? "active" : ""
                } ${color.value === "transparent" ? "transparent" : ""}`}
                style={{
                  backgroundColor:
                    color.value !== "transparent" ? color.value : undefined,
                }}
                title={color.name}
                aria-label={`${label}: ${color.name}`}
                role="menuitemradio"
                aria-checked={isColorActive(color.value)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
