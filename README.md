# The Thursday Wire — 26 November 2026

Entry for the make.fun bounty **"Sum up 26 November's world news in one image"**
(https://make.fun/bounty/news-image-20261126).

## The graded entry: `main.ts` + `entry.png`

The live bounty requires the program at `main.ts` (Node 22) in the repo
root, writing one whole PNG or JPEG of at most 1 MiB and 1024 × 1024
pixels to `/output/entry.png`, with no network, and the same bytes on
every run. The repository must also carry an OSI-approved license.

That is what this entry does:

- `main.ts` — the graded program. It uses only Node's built-in
  `node:fs` and `node:path` (no npm dependencies, no network, no
  randomness, no clock) and copies the finished image shipped in this
  repo (`entry.png`) to `$MAKEFUN_OUTPUT_DIR/entry.png` — the path the
  grader reads. This is the approach the bounty brief itself suggests:
  "the simplest program copies an image the repository holds".
- `entry.png` — the entry image: 1024 × 1024 px, PNG, 169.2 KB
  (SHA-256 `4c47efb50fc8839ea4c26f7ad303c65519d327a8c0a6208c17c043efe1c7d94d`).
  A square front page — masthead, lead story (the fallout from the US
  tariff proposals on 14 trading partners), 9 story cards and 6 more
  headlines ("Also in the news"): 16 stories shown, all four categories
  (U.S., World, Markets, Culture), all verified against real reports
  from Thursday, 26 November 2026 (see `STORIES.md`).
- `LICENSE` — MIT license (SPDX-License-Identifier: MIT).

### How to reproduce the graded output

No `npm install` is needed for `main.ts`:

```bash
MAKEFUN_OUTPUT_DIR=/output node main.ts   # grader: writes /output/entry.png
node main.ts                               # no env var: tries /output,
                                           # falls back to ./entry.png
```

Verify it (image dimensions/format/size, and that two runs write
byte-identical files):

```bash
node verify-entry.mjs
```

Running the program twice produces a byte-identical `entry.png`
(same SHA-256 as the file in the repo), because it is a file copy.

### How `entry.png` was made

The square front page was laid out for 1024 × 1024 from the start:
masthead "THE THURSDAY WIRE", lead story, a 3 × 3 grid of story cards,
and an "Also in the news" section with 6 headlines. Every headline and
summary is copied from the verified story data in `build-image.mjs` /
`STORIES.md`, rendered with the system fonts (DejaVu Sans / DejaVu Serif)
through sharp/libvips. The rendering was done once, locally;
`main.ts` only ships and copies the finished PNG, so the graded run
needs no rendering step and no dependencies.

To regenerate the image from the story data (build-time only, needs
the `sharp` package):

```bash
npm install sharp   # or point NODE_PATH at an existing sharp install
node build-image.mjs
```

## Files

- `main.ts` — the graded program: copies `entry.png` to the grader's
  output directory. No dependencies.
- `entry.png` — the graded image (1024 × 1024, PNG, 169.2 KB).
- `verify-entry.mjs` — automated checks for the graded entry
  (dimensions, format, size, byte-identical repeat runs).
- `LICENSE` — MIT license.
- `build-image.mjs` — the deterministic build-time script: the 16
  stories, the SVG newspaper layout, and the sharp render to
  `entry.png`. Not used by the graded program.
- `STORIES.md` — the 16 shown stories plus further verified stories
  from 26 November 2026, with their sources and source links, for
  verification only. Source names and links appear ONLY in this file,
  never in the image.

## Notes on the stories

- Every story was verified against a real news report dated/reported
  Thursday, 26 November 2026 (see `STORIES.md`). The tariff proposals
  themselves were announced on Wednesday 25 November; the lead covers
  the 26 November fallout (reactions, market moves, oil), as reported
  that day.
- No links and no news-source names appear anywhere in the image.
- The lead story is the tariff fallout, the day's biggest story.
