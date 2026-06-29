import type { RichTextReferenceGroup } from "./types";

type GroupColors = {
  bg: string;
  text: string;
  border: string;
};

function hashString(str: string): number {
  let hash = 5381;

  for (let i = 0; i < str.length; i += 1) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
  }

  return hash;
}

function generateGroupColor(groupName: string): GroupColors {
  const hash = hashString(groupName);
  const hue = ((hash % 360) + 360) % 360;

  return {
    bg: `hsl(${hue}, 85%, 93%)`,
    text: `hsl(${hue}, 70%, 30%)`,
    border: `hsl(${hue}, 60%, 85%)`,
  };
}

function parseHexColor(
  value: string,
): { r: number; g: number; b: number } | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;

  const hex =
    match[1].length === 3
      ? match[1]
          .split("")
          .map((char) => char + char)
          .join("")
      : match[1];

  return {
    r: parseInt(hex.slice(0, 2), 16) / 255,
    g: parseInt(hex.slice(2, 4), 16) / 255,
    b: parseInt(hex.slice(4, 6), 16) / 255,
  };
}

function deriveGroupColors(hexColor: string): GroupColors | null {
  const rgb = parseHexColor(hexColor);
  if (!rgb) return null;

  const { r, g, b } = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;

  if (d !== 0) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;

    h *= 60;
  }

  const hue = Math.round(h);
  const sat = Math.round(s * 100);

  return {
    bg: `hsl(${hue}, ${Math.min(sat, 85)}%, 93%)`,
    text: `hsl(${hue}, ${Math.min(sat, 70)}%, 30%)`,
    border: `hsl(${hue}, ${Math.min(sat, 60)}%, 85%)`,
  };
}

export function buildGroupColorMap(
  groups: RichTextReferenceGroup[],
  allGroupNames: string[],
): Map<string, GroupColors> {
  const map = new Map<string, GroupColors>();
  const explicitMap = new Map(
    groups
      .filter((group) => group.color)
      .map((group) => [group.name, group.color] as const),
  );

  for (const name of allGroupNames) {
    if (map.has(name)) continue;

    const explicit = explicitMap.get(name);
    //fall back to a name-derived color when the explicit value is missing or
    //is not a hex color we can parse (e.g. named colors, rgb(), 8-digit hex)
    const explicitColors = explicit ? deriveGroupColors(explicit) : null;
    map.set(name, explicitColors ?? generateGroupColor(name));
  }

  return map;
}
