import { describe, expect, it } from "vitest";
import {
  filterReferenceOptions,
  getReferenceQuery,
  resolveReferenceOptions,
} from "./reference-service";

function createQuillStub(text: string, width = 500) {
  return {
    getText(start: number, length: number) {
      return text.slice(start, start + length);
    },
    getBounds() {
      return { top: 10, left: 24, height: 18, width: 0 };
    },
    root: {
      clientWidth: width,
    },
  };
}

describe("getReferenceQuery", () => {
  it("returns the query after a valid trigger", () => {
    const quill = createQuillStub("Link #AP00") as never;

    expect(getReferenceQuery(quill, { index: 10, length: 0 }, "#")).toEqual({
      query: "AP00",
      triggerIndex: 5,
      cursorIndex: 10,
      anchorTop: 10,
      anchorBottom: 28,
      top: 32,
      left: 24,
    });
  });

  it("rejects triggers inside words or queries containing whitespace", () => {
    expect(
      getReferenceQuery(
        createQuillStub("abc#AP00") as never,
        { index: 8, length: 0 },
        "#",
      ),
    ).toBeNull();

    expect(
      getReferenceQuery(
        createQuillStub("#AP00 test") as never,
        { index: 10, length: 0 },
        "#",
      ),
    ).toBeNull();
  });
});

describe("filterReferenceOptions", () => {
  it("filters by label or group and caps results", () => {
    expect(
      filterReferenceOptions(
        [
          { label: "AP00A", group: "Technology" },
          { label: "AP00B", group: "Finance" },
          { label: "", group: "Technology" },
        ],
        "tech",
        1,
      ),
    ).toEqual([{ label: "AP00A", group: "Technology" }]);
  });
});

describe("resolveReferenceOptions", () => {
  it("passes an AbortSignal to providers and caps results", async () => {
    const signal = new AbortController().signal;
    const seenSignals: AbortSignal[] = [];
    const options = await resolveReferenceOptions({
      references: [],
      query: "a",
      maxResults: 1,
      signal,
      referenceProvider: (_query, context) => {
        seenSignals.push(context.signal);

        return [{ label: "A" }, { label: "B" }];
      },
    });

    expect(seenSignals).toEqual([signal]);
    expect(options).toEqual([{ label: "A" }]);
  });

  it("returns no results when the signal has already been aborted", async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      resolveReferenceOptions({
        references: [{ label: "A" }],
        query: "a",
        maxResults: 1,
        signal: controller.signal,
      }),
    ).resolves.toEqual([]);
  });
});
