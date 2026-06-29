import { describe, expect, it } from "vitest";
import { buildGroupColorMap } from "./reference-group-colors";

describe("buildGroupColorMap", () => {
  it("derives colors from a valid hex group color", () => {
    const map = buildGroupColorMap(
      [{ name: "Technology", color: "#1971c2" }],
      ["Technology"],
    );

    const colors = map.get("Technology");
    expect(colors).toBeDefined();
    expect(colors?.bg).toMatch(/^hsl\(\d+, \d+%, 93%\)$/);
    expect(colors?.text).toMatch(/^hsl\(\d+, \d+%, 30%\)$/);
    expect(colors?.border).toMatch(/^hsl\(\d+, \d+%, 85%\)$/);
  });

  it("expands shorthand hex colors", () => {
    const map = buildGroupColorMap(
      [{ name: "Technology", color: "#abc" }],
      ["Technology"],
    );

    expect(map.get("Technology")?.bg).toMatch(/^hsl\(\d+, \d+%, 93%\)$/);
  });

  it("falls back to a name-derived color for unparseable colors", () => {
    const fallback = buildGroupColorMap([], ["Technology"]).get("Technology");

    for (const badColor of ["red", "rgb(0,0,0)", "#12345678", "nonsense"]) {
      const colors = buildGroupColorMap(
        [{ name: "Technology", color: badColor }],
        ["Technology"],
      ).get("Technology");

      //never emits hsl(NaN, ...) and matches the deterministic name fallback
      expect(colors?.bg).not.toContain("NaN");
      expect(colors).toEqual(fallback);
    }
  });
});
