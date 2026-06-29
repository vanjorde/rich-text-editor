import type Quill from "quill";
import type { Range } from "quill";
import type {
  RichTextReferenceOption,
  RichTextReferenceProviderContext,
} from "./types";

export type ReferenceQuery = {
  query: string;
  triggerIndex: number;
  cursorIndex: number;
  anchorTop: number;
  anchorBottom: number;
  top: number;
  left: number;
};

type ResolveReferenceOptionsParams = {
  references: RichTextReferenceOption[];
  referenceProvider?: (
    query: string,
    context: RichTextReferenceProviderContext,
  ) => RichTextReferenceOption[] | Promise<RichTextReferenceOption[]>;
  query: string;
  maxResults: number;
  signal: AbortSignal;
};

export const DEFAULT_REFERENCE_TRIGGER = "#";
export const DEFAULT_MAX_REFERENCE_SUGGESTIONS = 100;
export const DEFAULT_MIN_REFERENCE_QUERY_LENGTH = 0;
export const DEFAULT_REFERENCE_DEBOUNCE_MS = 150;
export const EMPTY_REFERENCE_OPTIONS: RichTextReferenceOption[] = [];

const REFERENCE_LOOKUP_WINDOW = 80;
const REFERENCE_ALLOWED_QUERY = /^[\p{L}\p{N}._/-]*$/u;

export function getReferenceQuery(
  quill: Quill,
  range: Range | null,
  trigger: string,
): ReferenceQuery | null {
  if (!range || range.length > 0 || !trigger) return null;

  const lookupStart = Math.max(0, range.index - REFERENCE_LOOKUP_WINDOW);
  const textBeforeCursor = quill.getText(
    lookupStart,
    range.index - lookupStart,
  );
  const triggerOffset = textBeforeCursor.lastIndexOf(trigger);

  if (triggerOffset === -1) return null;

  const beforeTrigger = textBeforeCursor[triggerOffset - 1] ?? "";

  if (beforeTrigger && !/[\s([{]/.test(beforeTrigger)) {
    return null;
  }

  const query = textBeforeCursor.slice(triggerOffset + trigger.length);

  if (/\s/.test(query) || !REFERENCE_ALLOWED_QUERY.test(query)) {
    return null;
  }

  const bounds = quill.getBounds(range.index);
  if (!bounds) return null;

  const menuWidth = 320;
  const maxLeft = Math.max(8, quill.root.clientWidth - menuWidth - 8);

  return {
    query,
    triggerIndex: lookupStart + triggerOffset,
    cursorIndex: range.index,
    anchorTop: bounds.top,
    anchorBottom: bounds.top + bounds.height,
    top: bounds.top + bounds.height + 4,
    left: Math.max(8, Math.min(bounds.left, maxLeft)),
  };
}

export function filterReferenceOptions(
  references: RichTextReferenceOption[],
  query: string,
  maxResults: number,
): RichTextReferenceOption[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();

  const filteredReferences = normalizedQuery
    ? references.filter((reference) => {
        const searchableText = [reference.label, reference.group]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase();

        return searchableText.includes(normalizedQuery);
      })
    : references;

  return filteredReferences
    .filter((reference) => reference.label.trim().length > 0)
    .slice(0, maxResults);
}

export async function resolveReferenceOptions({
  references,
  referenceProvider,
  query,
  maxResults,
  signal,
}: ResolveReferenceOptionsParams): Promise<RichTextReferenceOption[]> {
  if (signal.aborted) return [];

  const options = referenceProvider
    ? await referenceProvider(query, { signal })
    : filterReferenceOptions(references, query, maxResults);

  if (signal.aborted) return [];

  return options
    .filter((reference) => reference.label.trim().length > 0)
    .slice(0, maxResults);
}
