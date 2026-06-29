"use client";
import { RichTextEditor } from "@/components/rich-text-editor";
import { useState } from "react";

const demoReferences = [
  { label: "Tech 1", group: "Technology", link: "https://example.com/tech1" },
  { label: "Tech 2", group: "Technology", link: "https://example.com/tech2" },
  { label: "Tech 3", group: "Technology", link: "https://example.com/tech3" },
  { label: "Tech 4", group: "Technology", link: "https://example.com/tech4" },
  { label: "Tech 5", group: "Technology", link: "https://example.com/tech5" },
  { label: "Tech 6", group: "Technology", link: "https://example.com/tech6" },
  { label: "Tech 7", group: "Technology", link: "https://example.com/tech7" },
  { label: "Tech 8", group: "Technology", link: "https://example.com/tech8" },
  { label: "Tech 9", group: "Technology", link: "https://example.com/tech9" },
  { label: "Mat 1", group: "Material" },
  { label: "Mat 2", group: "Material" },
  { label: "Mat 3", group: "Material" },
  { label: "Mat 4", group: "Material" },
  { label: "Mat 5", group: "Material" },
  { label: "Mat 6", group: "Material" },
  { label: "Mat 7", group: "Material" },
  { label: "Mat 8", group: "Material" },
  { label: "Mat 9", group: "Material" },
  { label: "Mat 10", group: "Material" },
];

export default function Home() {
  const [readOnly, setReadOnly] = useState(false);
  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Rich Text Editor
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Clean, styled Rich Text Editor based on Quill with auto-complete
            reference support.
          </p>
        </header>

        <RichTextEditor
          readOnly={readOnly}
          references={demoReferences}
          placeholder="Type # to reference anything from this editor context..."
        />
        <div className="mt-4">
          <label className="inline-flex items-center space-x-2">
            <input
              type="checkbox"
              checked={readOnly}
              onChange={(e) => setReadOnly(e.target.checked)}
              className="form-checkbox h-5 w-5 text-primary"
            />
            <span className="text-sm text-foreground">Read Only Mode</span>
          </label>
        </div>
      </div>
    </main>
  );
}
