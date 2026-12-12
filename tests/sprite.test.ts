import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { collect, parseArgs, run, UsageError } from "../src/cli.ts";
import { renderIndex, renderSprite } from "../src/sprite.ts";
import { parseIcon, readAttrs, slugify } from "../src/svg.ts";

const arrow = '<svg viewBox="0 0 16 16"><path d="M1 1h14v14H1z"/></svg>';

async function makeDir(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "sprite-"));
  for (const [name, body] of Object.entries(files)) {
    await writeFile(join(dir, name), body, "utf8");
  }
  return dir;
}

test("readAttrs reads quoted attributes", () => {
  const attrs = readAttrs('viewBox="0 0 24 24" fill="none"');
  assert.equal(attrs.viewBox, "0 0 24 24");
  assert.equal(attrs.fill, "none");
});

test("slugify normalises file names", () => {
  assert.equal(slugify("icons/Close Circle.svg"), "close-circle");
  assert.equal(slugify("$$$.svg"), "icon");
});

test("parseIcon extracts viewBox and body", () => {
  const icon = parseIcon("icons/arrow.svg", arrow, "i-");
  assert.equal(icon.id, "i-arrow");
  assert.equal(icon.viewBox, "0 0 16 16");
  assert.match(icon.body, /<path/);
});

test("parseIcon rejects files without a root svg", () => {
  assert.throws(() => parseIcon("icons/bad.svg", "<div></div>", ""), /no <svg>/);
});

test("renderSprite wraps symbols and keeps order", () => {
  const one = parseIcon("icons/arrow.svg", arrow, "");
  const two = parseIcon("icons/bell.svg", arrow, "");
  const sprite = renderSprite([one, two]);
  assert.match(sprite, /<symbol id="arrow"/);
  assert.ok(sprite.indexOf('id="arrow"') < sprite.indexOf('id="bell"'));
});

test("renderSprite refuses duplicate ids", () => {
  const icon = parseIcon("icons/arrow.svg", arrow, "");
  assert.throws(() => renderSprite([icon, { ...icon }]), /duplicate symbol id/);
});

test("renderIndex pads ids to the widest entry", () => {
  const one = parseIcon("icons/arrow.svg", arrow, "icon-");
  const two = parseIcon("icons/close.svg", arrow, "icon-");
  const index = renderIndex([one, two]);
  assert.match(index, /^symbols 2\n/);
  assert.match(index, /icon-arrow {2}icons\/arrow\.svg/);
});

test("parseArgs applies defaults", () => {
  const args = parseArgs(["icons/"]);
  assert.equal(args.out, "sprite.svg");
  assert.equal(args.prefix, "");
  assert.equal(args.indexOnly, false);
  assert.equal(args.url, null);
});

test("parseArgs rejects unknown flags", () => {
  assert.throws(() => parseArgs(["icons/", "--nope"]), UsageError);
});

test("collect sorts icons by file name", async () => {
  const dir = await makeDir({ "b.svg": arrow, "a.svg": arrow, "note.txt": "skip" });
  const icons = await collect(dir, "s-");
  assert.deepEqual(icons.map((icon) => icon.id), ["s-a", "s-b"]);
});

test("run writes the sprite file", async () => {
  const dir = await makeDir({ "arrow.svg": arrow });
  const out = join(dir, "dist", "sprite.svg");
  const code = await run([dir, "--out", out, "--prefix", "i-"]);
  assert.equal(code, 0);
  const text = await readFile(out, "utf8");
  assert.match(text, /<symbol id="i-arrow"/);
});
