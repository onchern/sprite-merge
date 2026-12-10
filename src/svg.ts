import { readFile } from "node:fs/promises";
import { basename } from "node:path";

export type Icon = {
  id: string;
  viewBox: string;
  body: string;
  source: string;
};

const ATTR_RE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*"([^"]*)"/g;
const PROLOG_RE = /<\?xml[\s\S]*?\?>/g;
const DOCTYPE_RE = /<!DOCTYPE[^>]*>/gi;
const COMMENT_RE = /<!--[\s\S]*?-->/g;
const OUTER_RE = /<svg\b([^>]*)>([\s\S]*)<\/svg>/i;
const UNSAFE_RE = /[^a-z0-9_-]+/g;

export function readAttrs(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  ATTR_RE.lastIndex = 0;
  let hit = ATTR_RE.exec(tag);
  while (hit !== null) {
    attrs[hit[1]] = hit[2];
    hit = ATTR_RE.exec(tag);
  }
  return attrs;
}

export function slugify(name: string): string {
  const base = basename(name).replace(/\.svg$/i, "");
  const slug = base.toLowerCase().replace(UNSAFE_RE, "-").replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : "icon";
}

export function stripNoise(source: string): string {
  return source.replace(PROLOG_RE, "").replace(DOCTYPE_RE, "").replace(COMMENT_RE, "").trim();
}

export function extractRoot(source: string): { attrs: Record<string, string>; body: string } | null {
  const match = OUTER_RE.exec(stripNoise(source));
  if (match === null) {
    return null;
  }
  return { attrs: readAttrs(match[1]), body: match[2].trim() };
}

export function parseIcon(path: string, source: string, prefix: string): Icon {
  const root = extractRoot(source);
  if (root === null) {
    throw new Error(`${path}: no <svg> element found`);
  }
  const viewBox = root.attrs.viewBox ?? root.attrs.viewbox ?? "0 0 24 24";
  return {
    id: `${prefix}${slugify(path)}`,
    viewBox,
    body: root.body,
    source: path,
  };
}

export async function loadIcon(path: string, prefix: string): Promise<Icon> {
  const raw = await readFile(path, "utf8");
  return parseIcon(path, raw, prefix);
}
