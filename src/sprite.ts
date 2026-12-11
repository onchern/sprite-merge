import type { Icon } from "./svg.ts";

export type SpriteOptions = {
  title: boolean;
  indent: string;
};

export const DEFAULT_OPTIONS: SpriteOptions = {
  title: false,
  indent: "  ",
};

export function renderSymbol(icon: Icon, options: SpriteOptions): string {
  const lines: string[] = [];
  lines.push(`${options.indent}<symbol id="${icon.id}" viewBox="${icon.viewBox}">`);
  if (options.title) {
    lines.push(`${options.indent}${options.indent}<title>${icon.id}</title>`);
  }
  for (const row of icon.body.split("\n")) {
    const trimmed = row.trim();
    if (trimmed.length === 0) {
      continue;
    }
    lines.push(`${options.indent}${options.indent}${trimmed}`);
  }
  lines.push(`${options.indent}</symbol>`);
  return lines.join("\n");
}

export function renderSprite(icons: Icon[], options: SpriteOptions = DEFAULT_OPTIONS): string {
  const seen = new Set<string>();
  for (const icon of icons) {
    if (seen.has(icon.id)) {
      throw new Error(`duplicate symbol id: ${icon.id}`);
    }
    seen.add(icon.id);
  }
  const body = icons.map((icon) => renderSymbol(icon, options)).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n${body}\n</svg>\n`;
}

export function renderIndex(icons: Icon[]): string {
  const width = icons.reduce((max, icon) => Math.max(max, icon.id.length), 4);
  const rows = icons.map((icon) => `${icon.id.padEnd(width)}  ${icon.source}`);
  return [`symbols ${icons.length}`, ...rows].join("\n") + "\n";
}

export function sortIcons(icons: Icon[]): Icon[] {
  return [...icons].sort((left, right) => left.id.localeCompare(right.id));
}
