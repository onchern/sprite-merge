# sprite-merge

One sprite file instead of forty HTTP requests. Point it at an icon directory and
get `<symbol>` entries plus a flat index you can grep.

## What it does

- Reads every `*.svg` in the given directory, sorted by path
- Takes `viewBox` from the root element, defaulting to `0 0 24 24`
- Rewrites each icon as `<symbol id="<prefix><slug>">`
- Drops XML prologs, doctypes, and comments before merging
- Refuses duplicate symbol ids instead of silently dropping one
- `--index` prints ids and source paths without writing a sprite

## Usage

    npm install
    node --experimental-strip-types src/cli.ts icons/ --out sprite.svg --prefix icon-

Result:

    wrote 42 symbols to /srv/app/public/sprite.svg

Index mode:

    node --experimental-strip-types src/cli.ts icons/ --index

    symbols 3
    icon-arrow   icons/arrow.svg
    icon-close   icons/close.svg
    icon-menu    icons/menu.svg

Pull one remote icon into the same sprite:

    node --experimental-strip-types src/cli.ts icons/ --url "$ICON_URL"

## Caveats

- Symbol ids come from file names, so renaming a file renames the id
- Inline styles and classes pass through untouched; there is no optimiser
- `<use href="#...">` references are not rewritten for you
- Remote fetches are plain `fetch`, no retries and no cache

## Tests

    git clone https://github.com/onchern/sprite-merge
    cd sprite-merge
    npm test
