import { mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { loadIcon, parseIcon, type Icon } from "./svg.ts";
import {
  DEFAULT_OPTIONS,
  renderIndex,
  renderSprite,
  sortIcons,
  type SpriteOptions,
} from "./sprite.ts";

export type Args = {
  input: string;
  out: string;
  prefix: string;
  title: boolean;
  indexOnly: boolean;
  url: string | null;
};

export const USAGE =
  "usage: sprite <icons-dir> [--out sprite.svg] [--prefix icon-] [--title] [--index] [--url <svg-url>]";

export class UsageError extends Error {}

function requireValue(argv: string[], index: number, flag: string): string {
  const value = argv[index];
  if (value === undefined || value.startsWith("--")) {
    throw new UsageError(`${flag} needs a value`);
  }
  return value;
}

export function parseArgs(argv: string[]): Args {
  const args: Args = {
    input: "",
    out: "sprite.svg",
    prefix: "",
    title: false,
    indexOnly: false,
    url: null,
  };
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--out") {
      args.out = requireValue(argv, (i += 1), token);
    } else if (token === "--prefix") {
      args.prefix = requireValue(argv, (i += 1), token);
    } else if (token === "--url") {
      args.url = requireValue(argv, (i += 1), token);
    } else if (token === "--title") {
      args.title = true;
    } else if (token === "--index") {
      args.indexOnly = true;
    } else if (token === "--help" || token === "-h") {
      throw new UsageError(USAGE);
    } else if (token.startsWith("--")) {
      throw new UsageError(`unknown flag: ${token}`);
    } else {
      rest.push(token);
    }
  }
  if (rest.length !== 1) {
    throw new UsageError(USAGE);
  }
  args.input = rest[0];
  return args;
}

export async function collect(dir: string, prefix: string): Promise<Icon[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".svg"))
    .map((entry) => join(dir, entry.name))
    .sort();
  const icons: Icon[] = [];
  for (const file of files) {
    icons.push(await loadIcon(file, prefix));
  }
  return icons;
}

export async function fetchIcon(url: string, prefix: string): Promise<Icon> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`fetch ${url}: ${response.status}`);
  }
  return parseIcon(url, await response.text(), prefix);
}

export async function run(argv: string[]): Promise<number> {
  const args = parseArgs(argv);
  const options: SpriteOptions = { ...DEFAULT_OPTIONS, title: args.title };
  const icons = sortIcons(await collect(args.input, args.prefix));
  if (args.url !== null) {
    icons.push(await fetchIcon(args.url, args.prefix));
  }
  if (icons.length === 0) {
    throw new Error(`no svg files under ${resolve(args.input)}`);
  }
  if (args.indexOnly) {
    process.stdout.write(renderIndex(icons));
    return 0;
  }
  const target = resolve(args.out);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, renderSprite(icons, options), "utf8");
  process.stdout.write(`wrote ${icons.length} symbols to ${target}\n`);
  return 0;
}

export async function main(argv: string[]): Promise<number> {
  try {
    return await run(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    return error instanceof UsageError ? 2 : 1;
  }
}

const invoked = process.argv[1];
if (invoked !== undefined && import.meta.url === `file://${resolve(invoked)}`) {
  process.exitCode = await main(process.argv.slice(2));
}
