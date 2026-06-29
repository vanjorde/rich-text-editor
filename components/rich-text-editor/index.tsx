"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Quill from "quill";
import { EditorToolbar } from "./editor-toolbar";
import { enforceMaxCharCount, toCssSize } from "./editor-format";
import { sanitizeRichTextHtml } from "./html-safety";
import { LinkPopover } from "./link-popover";
import { QUILL_FORMATS, QUILL_MODULES } from "./quill-config";
import {
  DEFAULT_MAX_REFERENCE_SUGGESTIONS,
  DEFAULT_MIN_REFERENCE_QUERY_LENGTH,
  DEFAULT_REFERENCE_DEBOUNCE_MS,
  DEFAULT_REFERENCE_TRIGGER,
  EMPTY_REFERENCE_OPTIONS,
} from "./reference-service";
import { ReferenceMenu } from "./reference-menu";
import type { RichTextEditorProps } from "./types";
import { useActiveEditorStyles } from "./use-active-editor-styles";
import { useEditorValue } from "./use-editor-value";
import { useLinkController } from "./use-link-controller";
import { useQuillLifecycle } from "./use-quill-lifecycle";
import type { ReactQuillInstance } from "./use-react-quill-component";
import { useReactQuillComponent } from "./use-react-quill-component";
import { useReferenceController } from "./use-reference-controller";
import { useToolbarCommands } from "./use-toolbar-commands";
import "react-quill-new/dist/quill.core.css";
import "./rich-text-editor.css";

export function RichTextEditor({
  aiRewriteBusy = false,
  aiRewriteEnabled = false,
  aiRewriteResult = null,
  placeholder = "Start typing...",
  value,
  defaultValue = "",
  onChange,
  onAiRewrite,
  onAiRewriteResultApplied,
  references = EMPTY_REFERENCE_OPTIONS,
  referenceGroups = [],
  referenceTrigger = DEFAULT_REFERENCE_TRIGGER,
  referenceProvider,
  onReferenceSelect,
  maxReferenceSuggestions = DEFAULT_MAX_REFERENCE_SUGGESTIONS,
  minReferenceQueryLength = DEFAULT_MIN_REFERENCE_QUERY_LENGTH,
  referenceDebounceMs = DEFAULT_REFERENCE_DEBOUNCE_MS,
  ariaLabel = "Rich text editor",
  className,
  readOnly = false,
  disabled = false,
  minHeight = 320,
  maxHeight = "none",
  maxCharCount,
}: RichTextEditorProps) {
  const isControlled = value !== undefined;
  const isInteractive = !readOnly && !disabled;
  const quillRef = useRef<ReactQuillInstance | null>(null);
  const syncingFromValueRef = useRef(false);
  const [editorReady, setEditorReady] = useState(false);

  const { ReactQuill, editorLoadError, isEditorLoading, retryLoadEditor } =
    useReactQuillComponent();

  const getQuill = useCallback((): Quill | null => {
    return quillRef.current?.getEditor() ?? null;
  }, []);

  const {
    activeHighlightColor,
    activeStyles,
    activeTextColor,
    placeholderVariant,
    updateActiveStyles,
  } = useActiveEditorStyles({ getQuill });

  const {
    editorHtml,
    handleEditorChange: handleValueChange,
    isEmpty,
    updateOutputs,
  } = useEditorValue({
    defaultValue,
    editorReady,
    getQuill,
    isControlled,
    isInteractive,
    maxCharCount,
    onChange,
    syncingFromValueRef,
    updateActiveStyles,
    value,
  });

  useQuillLifecycle({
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
  });

  const {
    closeReferenceMenu,
    handleSelectionChange,
    referenceMenu,
    referencePopupRef,
    selectReference,
    setReferenceActiveIndex,
    setReferenceMenuPosition,
    updateReferenceMenu,
  } = useReferenceController({
    editorReady,
    getQuill,
    isInteractive,
    maxReferenceSuggestions,
    minReferenceQueryLength,
    onReferenceSelect,
    referenceDebounceMs,
    referenceProvider,
    references,
    referenceTrigger,
    syncingFromValueRef,
    updateActiveStyles,
    updateOutputs,
  });

  const toolbarCommands = useToolbarCommands({
    getQuill,
    isInteractive,
    updateActiveStyles,
    updateOutputs,
  });

  const linkController = useLinkController({
    getQuill,
    isInteractive,
    updateActiveStyles,
    updateOutputs,
  });
  const closeLinkPopover = linkController.closeLinkPopover;

  const editorStyle = useMemo(
    () =>
      ({
        "--rte-min-height": toCssSize(minHeight),
        "--rte-max-height": toCssSize(maxHeight),
      }) as React.CSSProperties,
    [maxHeight, minHeight],
  );

  const placeholderClassName = useMemo(
    () => `rte-placeholder rte-placeholder-${placeholderVariant}`,
    [placeholderVariant],
  );

  const handleEditorChange = useCallback(
    (html: string, delta: unknown, source: unknown) => {
      handleValueChange(html, delta, source);

      const quill = getQuill();
      if (quill) {
        updateReferenceMenu(quill);
      }
    },
    [getQuill, handleValueChange, updateReferenceMenu],
  );

  useEffect(() => {
    if (!aiRewriteBusy) return;

    closeReferenceMenu();
    closeLinkPopover();
  }, [aiRewriteBusy, closeLinkPopover, closeReferenceMenu]);

  useEffect(() => {
    if (!aiRewriteResult || !editorReady) return;

    if (!isInteractive) {
      onAiRewriteResultApplied?.(aiRewriteResult.requestId);
      return;
    }

    const quill = getQuill();
    if (!quill) return;

    const html = sanitizeRichTextHtml(aiRewriteResult.html);
    if (!html) {
      onAiRewriteResultApplied?.(aiRewriteResult.requestId);
      return;
    }

    const historyModule = quill.getModule("history") as
      | { cutoff?: () => void }
      | undefined;
    const clipboard = quill.getModule("clipboard") as {
      convert: (value: { html: string }) => Parameters<Quill["setContents"]>[0];
    };
    const wasEnabled = quill.isEnabled();

    if (!wasEnabled) {
      quill.enable(true);
    }

    //suppress the change handler's emit while we apply and clamp the result,
    //then emit once explicitly below with the final (possibly trimmed) content.
    syncingFromValueRef.current = true;

    try {
      historyModule?.cutoff?.();
      quill.setContents(clipboard.convert({ html }), "user");
      enforceMaxCharCount(quill, maxCharCount);
      historyModule?.cutoff?.();

      const lastIndex = Math.max(quill.getLength() - 1, 0);
      quill.setSelection(lastIndex, 0, "silent");
    } finally {
      syncingFromValueRef.current = false;
    }

    updateActiveStyles(quill.getSelection());
    updateOutputs(quill, undefined, { emit: true });

    if (!wasEnabled) {
      quill.enable(false);
    }

    onAiRewriteResultApplied?.(aiRewriteResult.requestId);
  }, [
    aiRewriteResult,
    editorReady,
    getQuill,
    isInteractive,
    maxCharCount,
    onAiRewriteResultApplied,
    syncingFromValueRef,
    updateActiveStyles,
    updateOutputs,
  ]);

  return (
    <div
      className={`rte-container ${className ?? ""}`.trim()}
      style={editorStyle}
    >
      <div
        className={`rte-editor-wrapper ${!isInteractive ? "read-only" : ""} ${
          aiRewriteBusy ? "ai-busy" : ""
        }`.trim()}
      >
        {isInteractive && (
          <EditorToolbar
            activeStyles={activeStyles}
            activeTextColor={activeTextColor}
            activeHighlightColor={activeHighlightColor}
            aiRewriteBusy={aiRewriteBusy}
            aiRewriteEnabled={aiRewriteEnabled}
            onInlineFormat={toolbarCommands.handleInlineFormat}
            onScript={toolbarCommands.handleScript}
            onHeading={toolbarCommands.handleHeading}
            onList={toolbarCommands.handleList}
            onIndent={toolbarCommands.handleIndent}
            onAlign={toolbarCommands.handleAlign}
            onBlockFormat={toolbarCommands.handleBlockFormat}
            onTextColor={toolbarCommands.handleTextColor}
            onHighlightColor={toolbarCommands.handleHighlightColor}
            onLink={linkController.handleLink}
            onClearFormatting={toolbarCommands.handleClearFormatting}
            onHistory={toolbarCommands.handleHistory}
            onAiRewrite={onAiRewrite}
          />
        )}

        <LinkPopover
          state={linkController.linkPopover}
          onUrlChange={linkController.handleLinkUrlChange}
          onApply={linkController.applyLink}
          onRemove={linkController.removeLink}
          onClose={linkController.closeLinkPopover}
        />

        <div className="rte-editor-container">
          {ReactQuill ? (
            <ReactQuill
              ref={quillRef}
              theme={null}
              value={editorHtml}
              readOnly={!isInteractive}
              onChange={handleEditorChange}
              onChangeSelection={handleSelectionChange}
              onFocus={() => updateActiveStyles()}
              onBlur={() => {
                updateActiveStyles(null);
                closeReferenceMenu();
              }}
              modules={QUILL_MODULES}
              formats={QUILL_FORMATS}
              className="rte-editor"
              placeholder=""
              useSemanticHTML={false}
            />
          ) : editorLoadError ? (
            <div className="rte-editor rte-editor-load-error" role="alert">
              <p>{editorLoadError}</p>
              <button type="button" onClick={retryLoadEditor}>
                Retry
              </button>
            </div>
          ) : (
            <div
              className="rte-editor rte-editor-loading"
              aria-busy={isEditorLoading}
            />
          )}

          <ReferenceMenu
            state={referenceMenu}
            popupRef={referencePopupRef}
            groups={referenceGroups}
            onActiveIndexChange={setReferenceActiveIndex}
            onPositionChange={setReferenceMenuPosition}
            onSelect={selectReference}
          />

          {isInteractive && isEmpty && (
            <div className={placeholderClassName}>{placeholder}</div>
          )}

          {aiRewriteBusy && (
            <div
              className="rte-ai-overlay"
              role="status"
              aria-live="polite"
              aria-label="AI is improving your text"
            />
          )}
        </div>
      </div>
    </div>
  );
}
