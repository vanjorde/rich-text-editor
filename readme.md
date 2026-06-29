# Rich Text Editor

A React rich text editor built on Quill, with a small Next.js demo included.

The editor is meant to be easy to drop into an app. It supports normal formatting tools, link handling, reference autocomplete, read-only mode, controlled values, and basic HTML sanitizing before values are emitted.

## Features

- Bold, italic, underline, strikethrough, subscript, and superscript
- Headings, blockquotes, code blocks, lists, indentation, and alignment
- Text color and highlight color controls
- Link popover with URL link handling
- Undo and redo support
- `#` reference autocomplete with local options or an async provider
- Controlled and uncontrolled value modes
- Read-only and disabled states
- Optional max character count
- Optional AI rewrite button hook
- HTML sanitizing

## Run the Demo

Install the dependencies:

```bash
npm install
```

Start the demo:

```bash
npm run dev
```

## Basic Usage

The editor is a client component. In a Next.js app, use it from a client-side component:

```tsx
"use client";

import { RichTextEditor } from "@/components/rich-text-editor";

export function EditorExample() {
  return <RichTextEditor placeholder="Start writing..." />;
}
```

## Controlled Value

Use `value` and `onChange` when the editor content should live in your own state.

```tsx
"use client";

import { useState } from "react";
import { RichTextEditor } from "@/components/rich-text-editor";

export function ControlledEditor() {
  const [html, setHtml] = useState("<p>Hello world</p>");

  return (
    <RichTextEditor
      value={html}
      onChange={(nextValue) => {
        setHtml(nextValue.html);
      }}
    />
  );
}
```

The `onChange` callback receives:

| Field       | Description                 |
| ----------- | --------------------------- |
| `html`      | Sanitized editor HTML       |
| `text`      | Plain text content          |
| `isEmpty`   | Whether the editor is empty |
| `charCount` | Plain text character count  |

## Reference Autocomplete

Pass `references` to show suggestions when the user types `#`.

```tsx
const references = [
  { label: "Tech 1", group: "Technology", link: "https://example.com/tech1" },
  { label: "Material 1", group: "Material" },
];

export function ReferenceEditor() {
  return (
    <RichTextEditor
      references={references}
      placeholder="Type # to add a reference..."
    />
  );
}
```

You can also provide an async `referenceProvider` if the suggestions should come from an API.

```tsx
<RichTextEditor
  referenceProvider={async (query, { signal }) => {
    const response = await fetch(`/api/references?q=${query}`, { signal });
    return response.json();
  }}
/>
```

The editor always reads the latest `references` and `referenceProvider`, so you
can pass inline arrays or functions without memoizing them. Each lookup is
debounced and the previous request's `AbortSignal` is aborted, so it is safe to
forward `signal` to `fetch`.

## Read-Only Mode

```tsx
<RichTextEditor
  readOnly
  value="<p>This content can be viewed but not edited.</p>"
/>
```

## Useful Props

| Prop                | Description                                                              |
| ------------------- | ------------------------------------------------------------------------ |
| `value`             | Controlled HTML value                                                    |
| `defaultValue`      | Initial HTML value for uncontrolled usage                                |
| `onChange`          | Called with sanitized HTML, plain text, empty state, and character count |
| `placeholder`       | Text shown when the editor is empty                                      |
| `references`        | Local reference suggestions for autocomplete                             |
| `referenceProvider` | Async or sync function for reference suggestions                         |
| `referenceTrigger`  | Trigger character for references, defaults to `#`                        |
| `readOnly`          | Shows content without editing controls                                   |
| `disabled`          | Disables editor interaction                                              |
| `minHeight`         | Minimum editor height, defaults to `320`                                 |
| `maxHeight`         | Maximum editor height, defaults to `none`                                |
| `maxCharCount`      | Optional plain text character limit (typing, controlled value, AI result) |
| `aiRewriteEnabled`  | Shows the AI rewrite toolbar button when paired with `onAiRewrite`       |
| `onAiRewrite`       | Called when the AI rewrite button is clicked                             |
| `aiRewriteResult`   | HTML result to apply after an external rewrite finishes                  |

## Notes

This project uses `react-quill-new` and Quill. The editor is loaded dynamically on the client, which avoids server-side rendering issues in Next.js.

Editor HTML is sanitized with DOMPurify before it is emitted through `onChange` or applied from an AI rewrite result. You should still treat rich text as user content and sanitize again at the boundary where your app stores or renders it.

The AI rewrite button does not call any AI service by itself. It only exposes a hook so your app can run its own rewrite flow and pass the finished HTML back through `aiRewriteResult`.

`maxCharCount` is enforced everywhere content enters the editor: while typing, when a controlled `value` is applied, and when an `aiRewriteResult` is applied. Content beyond the limit is trimmed from the end. When a controlled `value` exceeds the limit, the editor clamps it and emits the trimmed result through `onChange` so your state stays in sync with what is shown.

## License

MIT License.

Copyright (c) 2026 vanjorde

See [LICENSE](./LICENSE) for details.
