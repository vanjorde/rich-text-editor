"use client";

import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link,
  List,
  ListOrdered,
  Palette,
  Quote,
  Redo,
  RemoveFormatting,
  Sparkles,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
  Undo,
} from "lucide-react";
import { useRef } from "react";
import { ColorPicker } from "./color-picker";
import { HIGHLIGHT_COLORS, TEXT_COLORS } from "./constants";
import { ToolbarButton } from "./toolbar-button";
import { ToolbarDivider } from "./toolbar-divider";
import type { ActiveStyles, ToolbarMouseEvent } from "./types";
import { useToolbarRovingFocus } from "./use-toolbar-roving-focus";

type EditorToolbarProps = {
  activeStyles: ActiveStyles;
  activeTextColor: string;
  activeHighlightColor: string;
  aiRewriteBusy?: boolean;
  aiRewriteEnabled?: boolean;
  onInlineFormat: (event: ToolbarMouseEvent, formatName: string) => void;
  onScript: (event: ToolbarMouseEvent, scriptValue: "sub" | "super") => void;
  onHeading: (event: ToolbarMouseEvent, level: 1 | 2 | 3) => void;
  onList: (event: ToolbarMouseEvent, listType: "ordered" | "bullet") => void;
  onIndent: (
    event: ToolbarMouseEvent,
    direction: "increase" | "decrease",
  ) => void;
  onAlign: (
    event: ToolbarMouseEvent,
    alignType: "left" | "center" | "right" | "justify",
  ) => void;
  onBlockFormat: (
    event: ToolbarMouseEvent,
    formatName: "code-block" | "blockquote",
  ) => void;
  onTextColor: (color: string) => void;
  onHighlightColor: (color: string) => void;
  onLink: (event: ToolbarMouseEvent) => void;
  onClearFormatting: (event: ToolbarMouseEvent) => void;
  onHistory: (event: ToolbarMouseEvent, type: "undo" | "redo") => void;
  onAiRewrite?: () => void;
};

export function EditorToolbar({
  activeStyles,
  activeTextColor,
  activeHighlightColor,
  aiRewriteBusy = false,
  aiRewriteEnabled = false,
  onInlineFormat,
  onScript,
  onHeading,
  onList,
  onIndent,
  onAlign,
  onBlockFormat,
  onTextColor,
  onHighlightColor,
  onLink,
  onClearFormatting,
  onHistory,
  onAiRewrite,
}: EditorToolbarProps) {
  const isDisabled = aiRewriteBusy;
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { handleFocus, handleKeyDown } = useToolbarRovingFocus(toolbarRef);

  return (
    <div
      ref={toolbarRef}
      className={`rte-toolbar ${isDisabled ? "rte-toolbar-busy" : ""}`.trim()}
      role="toolbar"
      aria-label="Text formatting toolbar"
      aria-disabled={isDisabled}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
    >
      <ToolbarButton
        icon={<Bold />}
        label="Bold (Ctrl+B)"
        onMouseDown={(event) => onInlineFormat(event, "bold")}
        isActive={activeStyles.bold}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<Italic />}
        label="Italic (Ctrl+I)"
        onMouseDown={(event) => onInlineFormat(event, "italic")}
        isActive={activeStyles.italic}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<Underline />}
        label="Underline (Ctrl+U)"
        onMouseDown={(event) => onInlineFormat(event, "underline")}
        isActive={activeStyles.underline}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<Strikethrough />}
        label="Strikethrough"
        onMouseDown={(event) => onInlineFormat(event, "strike")}
        isActive={activeStyles.strikethrough}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<Subscript />}
        label="Subscript"
        onMouseDown={(event) => onScript(event, "sub")}
        isActive={activeStyles.subscript}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<Superscript />}
        label="Superscript"
        onMouseDown={(event) => onScript(event, "super")}
        isActive={activeStyles.superscript}
        disabled={isDisabled}
      />

      <ToolbarDivider />

      <ColorPicker
        icon={<Palette />}
        label="Text color"
        colors={TEXT_COLORS}
        onSelectColor={onTextColor}
        activeColor={activeTextColor}
        disabled={isDisabled}
      />

      <ColorPicker
        icon={<Highlighter />}
        label="Highlight color"
        colors={HIGHLIGHT_COLORS}
        onSelectColor={onHighlightColor}
        activeColor={activeHighlightColor}
        disabled={isDisabled}
      />

      <ToolbarDivider />

      <ToolbarButton
        icon={<Heading1 />}
        label="Heading 1"
        onMouseDown={(event) => onHeading(event, 1)}
        isActive={activeStyles.h1}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<Heading2 />}
        label="Heading 2"
        onMouseDown={(event) => onHeading(event, 2)}
        isActive={activeStyles.h2}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<Heading3 />}
        label="Heading 3"
        onMouseDown={(event) => onHeading(event, 3)}
        isActive={activeStyles.h3}
        disabled={isDisabled}
      />

      <ToolbarDivider />

      <ToolbarButton
        icon={<List />}
        label="Bullet list"
        onMouseDown={(event) => onList(event, "bullet")}
        isActive={activeStyles.unorderedList}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<ListOrdered />}
        label="Numbered list"
        onMouseDown={(event) => onList(event, "ordered")}
        isActive={activeStyles.orderedList}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<IndentDecrease />}
        label="Decrease indent (Shift+Tab)"
        onMouseDown={(event) => onIndent(event, "decrease")}
        isActive={activeStyles.indent > 0}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<IndentIncrease />}
        label="Increase indent (Tab)"
        onMouseDown={(event) => onIndent(event, "increase")}
        disabled={isDisabled}
      />

      <ToolbarDivider />

      <ToolbarButton
        icon={<AlignLeft />}
        label="Align left"
        onMouseDown={(event) => onAlign(event, "left")}
        isActive={activeStyles.alignLeft}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<AlignCenter />}
        label="Align center"
        onMouseDown={(event) => onAlign(event, "center")}
        isActive={activeStyles.alignCenter}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<AlignRight />}
        label="Align right"
        onMouseDown={(event) => onAlign(event, "right")}
        isActive={activeStyles.alignRight}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<AlignJustify />}
        label="Justify"
        onMouseDown={(event) => onAlign(event, "justify")}
        isActive={activeStyles.alignJustify}
        disabled={isDisabled}
      />

      <ToolbarDivider />

      <ToolbarButton
        icon={<Code />}
        label="Code"
        onMouseDown={(event) => onBlockFormat(event, "code-block")}
        isActive={activeStyles.code}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<Quote />}
        label="Quote"
        onMouseDown={(event) => onBlockFormat(event, "blockquote")}
        isActive={activeStyles.quote}
        disabled={isDisabled}
      />

      <ToolbarButton
        icon={<Link />}
        label="Link"
        onMouseDown={onLink}
        isActive={activeStyles.link}
        disabled={isDisabled}
      />

      <ToolbarDivider />

      <ToolbarButton
        icon={<RemoveFormatting />}
        label="Clear formatting"
        onMouseDown={onClearFormatting}
        disabled={isDisabled}
      />

      <ToolbarDivider />

      {aiRewriteEnabled && onAiRewrite && (
        <>
          <ToolbarButton
            icon={<Sparkles />}
            label={
              aiRewriteBusy
                ? "AI rewrite is running"
                : "Improve wording and formatting"
            }
            onMouseDown={(event) => {
              event.preventDefault();
              onAiRewrite();
            }}
            disabled={isDisabled}
          />

          <ToolbarDivider />
        </>
      )}

      <ToolbarButton
        icon={<Undo />}
        label="Undo (Ctrl+Z)"
        onMouseDown={(event) => onHistory(event, "undo")}
        disabled={isDisabled || !activeStyles.canUndo}
      />

      <ToolbarButton
        icon={<Redo />}
        label="Redo (Ctrl+Y)"
        onMouseDown={(event) => onHistory(event, "redo")}
        disabled={isDisabled || !activeStyles.canRedo}
      />
    </div>
  );
}
