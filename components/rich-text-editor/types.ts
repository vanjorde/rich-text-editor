import type { MouseEvent } from "react";

export type ActiveStyles = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  orderedList: boolean;
  unorderedList: boolean;
  alignLeft: boolean;
  alignCenter: boolean;
  alignRight: boolean;
  alignJustify: boolean;
  code: boolean;
  quote: boolean;
  link: boolean;
  h1: boolean;
  h2: boolean;
  h3: boolean;
  subscript: boolean;
  superscript: boolean;
  indent: number;
  canUndo: boolean;
  canRedo: boolean;
};

export interface ColorOption {
  name: string;
  value: string;
}

export type RichTextEditorChange = {
  html: string;
  text: string;
  isEmpty: boolean;
  charCount: number;
};

export type AiRewriteResult = {
  html: string;
  requestId: number;
};

type StoredRange = {
  index: number;
  length: number;
};

export type ToolbarMouseEvent = MouseEvent<HTMLButtonElement>;

export type LinkPopoverState = {
  isOpen: boolean;
  url: string;
  error: string;
  range: StoredRange | null;
  hasSelection: boolean;
  hasExistingLink: boolean;
};

export type PlaceholderVariant =
  | "paragraph"
  | "list"
  | "h1"
  | "h2"
  | "h3"
  | "quote"
  | "code";

export type ReferenceMenuState = {
  isOpen: boolean;
  query: string;
  triggerIndex: number;
  cursorIndex: number;
  anchorTop: number;
  anchorBottom: number;
  top: number;
  left: number;
  placement: "bottom" | "top";
  maxHeight: number;
  activeIndex: number;
  isLoading: boolean;
  options: RichTextReferenceOption[];
};

export type ReferenceMenuPosition = Pick<
  ReferenceMenuState,
  "top" | "left" | "placement" | "maxHeight"
>;

export type RichTextReferenceOption = {
  label: string;
  group?: string;
  link?: string;
};

export type RichTextReferenceGroup = {
  name: string;
  color?: string;
};

export type RichTextReferenceProviderContext = {
  signal: AbortSignal;
};

export type RichTextEditorProps = {
  aiRewriteBusy?: boolean;
  aiRewriteEnabled?: boolean;
  aiRewriteResult?: AiRewriteResult | null;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: RichTextEditorChange) => void;
  onAiRewrite?: () => void;
  onAiRewriteResultApplied?: (requestId: number) => void;
  references?: RichTextReferenceOption[];
  referenceGroups?: RichTextReferenceGroup[];
  referenceTrigger?: string;
  referenceProvider?: (
    query: string,
    context: RichTextReferenceProviderContext,
  ) => RichTextReferenceOption[] | Promise<RichTextReferenceOption[]>;
  onReferenceSelect?: (reference: RichTextReferenceOption) => void;
  maxReferenceSuggestions?: number;
  minReferenceQueryLength?: number;
  referenceDebounceMs?: number;
  ariaLabel?: string;
  className?: string;
  readOnly?: boolean;
  disabled?: boolean;
  minHeight?: number | string;
  maxHeight?: number | string;
  maxCharCount?: number;
};

export type SyncingFlagRef = {
  current: boolean;
};
