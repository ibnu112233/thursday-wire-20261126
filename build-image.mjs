/**
 * THE THURSDAY WIRE — 26 November 2026, square edition.
 *
 * Build-time script for the make.fun bounty
 * "Sum up 26 November's world news in one image"
 * (https://make.fun/bounty/news-image-20261126).
 *
 * Builds one SVG (1024 x 1024) from the 16 verified stories below
 * (see STORIES.md for sources) and renders it to entry.png with sharp.
 * Deterministic: no randomness, no current time, no network.
 * The graded program is main.ts, which only copies entry.png.
 *
 * Usage (build-time only, sharp required):
 *   NODE_PATH=../news-image-20261125/node_modules node build-image.mjs
 * Output: entry.png (1024 x 1024, PNG, <= 1 MiB)
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const W = 1024;
const H = 1024;
const MARGIN = 32;
const PAPER = "#FBF6E9";
const INK = "#1B1B1B";
const MUTED = "#5B564A";
const RULE = "#1B1B1B";
const CARD_BG = "#FFFFFF";
const CARD_BORDER = "#D9D0BE";
const RED = "#B91C1C";

const TAG_COLORS = {
  "U.S.": "#1D4ED8",
  WORLD: "#0F766E",
  MARKETS: "#166534",
  CULTURE: "#7C3AED",
};

const SANS = "DejaVu Sans, sans-serif";
const SERIF = "DejaVu Serif, serif";

const LEAD = {
  category: "MARKETS",
  tag: "TARIFF LEAD",
  headline: "US Tariffs Send Shockwaves Worldwide",
  summary:
    "A day after Washington proposed new tariffs on 14 trading partners, China and Brazil denounced the move, stocks rallied on relief, and oil jumped toward $95 as tankers hit mines in the Strait of Hormuz.",
};

const CARDS = [
  {
    category: "U.S.",
    headline: "Macy's Parade Postponed by Storm",
    summary:
      "The 100th Macy's parade moves to Saturday, the first postponement ever, as storms cut power to 800,000+ customers.",
  },
  {
    category: "WORLD",
    headline: "Kuwait Drone Strike Kills Two Italians",
    summary:
      "Shrapnel from intercepted Iranian drones kills two Italian technicians at a Kuwaiti military site; Iran denies any role.",
  },
  {
    category: "WORLD",
    headline: "Houthis Hit Saudi Jazan Refinery",
    summary:
      "A projectile strike kills a Nepali worker and halts the refinery; Britain sanctions the Houthis as attacks on Saudi ports widen.",
  },
  {
    category: "MARKETS",
    headline: "De Cos Picked to Lead the ECB",
    summary:
      "Eurozone leaders choose Spain's former central bank chief Pablo Hernández de Cos as the next European Central Bank president.",
  },
  {
    category: "WORLD",
    headline: "Russian Strikes Kill Three in Ukraine",
    summary:
      "Missiles and drones hit Kharkiv homes and a Kyiv shopping centre; Ukraine says its defences downed 87 of 113 drones.",
  },
  {
    category: "MARKETS",
    headline: "European and Asian Stocks Rally",
    summary:
      "The STOXX 600 jumps 1.8% and the DAX 2.1% as tariffs look milder than feared; US markets shut for Thanksgiving.",
  },
  {
    category: "MARKETS",
    headline: "Oil Nears $95 After Tanker Mines",
    summary:
      "Two tankers hit sea mines near Oman's Khasab in the Strait of Hormuz, stoking supply fears as Brent crude climbs toward $95.",
  },
  {
    category: "CULTURE",
    headline: "Wright Makes US Biathlon History",
    summary:
      "Campbell Wright, 24, becomes the first American to win a biathlon World Cup race, shooting a perfect 20 for 20 in Finland.",
  },
  {
    category: "WORLD",
    headline: "Ebola Cases Pass 12,000 in Congo",
    summary:
      "The DR Congo Ebola outbreak passes 12,000 cases, with nearly 5,900 deaths reported.",
  },
];

const ALSO = [
  { category: "WORLD", headline: "Cairo tanker fire kills at least 31" },
  { category: "WORLD", headline: "Israel threatens to displace 1m in Gaza" },
  { category: "WORLD", headline: "Spain heads to snap vote on Sunday" },
  { category: "WORLD", headline: "Guinea-Bissau delays elections to 2028" },
  { category: "WORLD", headline: "NATO sends AWACS to watch Polish skies" },
  { category: "CULTURE", headline: "Depardieu to face trial over 2018 rape claim" },
];

function escapeXml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Greedy word wrap using an estimated average character width. */
function wrapText(text, widthPx, fontSize, bold) {
  const charW = fontSize * (bold ? 0.6 : 0.55);
  const maxChars = Math.max(8, Math.floor(widthPx / charW));
  const words = text.split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Wrap to at most maxLines lines, truncating the last line with an ellipsis. */
function fitLines(text, widthPx, fontSize, bold, maxLines) {
  const lines = wrapText(text, widthPx, fontSize, bold);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const charW = fontSize * (bold ? 0.6 : 0.55);
  const maxChars = Math.max(8, Math.floor(widthPx / charW));
  let last = kept[maxLines - 1];
  while (last.length > maxChars - 1)
    last = last.slice(0, last.lastIndexOf(" ") > 0 ? last.lastIndexOf(" ") : maxChars - 1);
  kept[maxLines - 1] = last + "…";
  return kept;
}

function textLines(lines, x, y, fontSize, lineHeight, fill, bold, fontFamily) {
  return lines
    .map(
      (line, i) =>
        `<text x="${x}" y="${y + i * lineHeight}" font-family="${fontFamily}" font-size="${fontSize}" ${
          bold ? 'font-weight="bold"' : ""
        } fill="${fill}">${escapeXml(line)}</text>`,
    )
    .join("\n");
}

function buildSvg() {
  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
  );
  parts.push(`<rect width="${W}" height="${H}" fill="${PAPER}"/>`);

  // ---- Masthead ----
  parts.push(`<rect x="${MARGIN}" y="18" width="${W - 2 * MARGIN}" height="4" fill="${RULE}"/>`);
  parts.push(
    `<text x="${W / 2}" y="66" font-family="${SERIF}" font-size="54" font-weight="bold" text-anchor="middle" fill="${INK}">THE THURSDAY WIRE</text>`,
  );
  parts.push(
    `<text x="${MARGIN}" y="92" font-family="${SANS}" font-size="15" font-weight="bold" fill="${INK}">THURSDAY, 26 NOVEMBER 2026</text>`,
  );
  parts.push(
    `<text x="${W / 2}" y="92" font-family="${SANS}" font-size="15" font-weight="bold" text-anchor="middle" fill="${RED}">16 STORIES &#8226; ONE PAGE</text>`,
  );
  parts.push(
    `<text x="${W - MARGIN}" y="92" font-family="${SANS}" font-size="15" font-weight="bold" text-anchor="end" fill="${INK}">THE WORLD IN BRIEF</text>`,
  );
  parts.push(`<rect x="${MARGIN}" y="102" width="${W - 2 * MARGIN}" height="2" fill="${RULE}"/>`);

  // ---- Lead story ----
  const leadX = MARGIN;
  const leadY = 114;
  const leadW = W - 2 * MARGIN;
  const leadH = 158;
  parts.push(`<rect x="${leadX}" y="${leadY}" width="${leadW}" height="${leadH}" fill="${CARD_BG}" stroke="${CARD_BORDER}" stroke-width="1"/>`);
  parts.push(`<rect x="${leadX}" y="${leadY}" width="10" height="${leadH}" fill="${RED}"/>`);
  parts.push(
    `<text x="${leadX + 28}" y="${leadY + 24}" font-family="${SANS}" font-size="13" font-weight="bold" fill="${RED}">${LEAD.tag} &#8226; ${LEAD.category}</text>`,
  );
  const leadHead = fitLines(LEAD.headline, leadW - 56, 30, true, 1);
  parts.push(textLines(leadHead, leadX + 28, leadY + 62, 30, 36, INK, true, SERIF));
  const leadSum = fitLines(LEAD.summary, leadW - 56, 14, false, 2);
  parts.push(textLines(leadSum, leadX + 28, leadY + 96, 14, 18, INK, false, SANS));

  // ---- Grid: 9 cards, 3 columns x 3 rows ----
  const cols = 3;
  const gap = 10;
  const gridX = MARGIN;
  const gridY = 286;
  const gridW = W - 2 * MARGIN;
  const colW = (gridW - (cols - 1) * gap) / cols;
  const cardH = 158;
  const rowH = cardH + gap;

  CARDS.forEach((story, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = gridX + col * (colW + gap);
    const y = gridY + row * rowH;
    const innerX = x + 12;
    const innerW = colW - 24;
    parts.push(
      `<rect x="${x}" y="${y}" width="${colW}" height="${cardH}" fill="${CARD_BG}" stroke="${CARD_BORDER}" stroke-width="1"/>`,
    );
    parts.push(
      `<text x="${innerX}" y="${y + 18}" font-family="${SANS}" font-size="10.5" font-weight="bold" fill="${TAG_COLORS[story.category]}">${story.category}</text>`,
    );
    const head = fitLines(story.headline, innerW, 15, true, 2);
    parts.push(textLines(head, innerX, y + 42, 15, 18, INK, true, SANS));
    const sumY = y + 42 + (head.length - 1) * 18 + 20;
    const sum = fitLines(story.summary, innerW, 11.5, false, 3);
    parts.push(textLines(sum, innerX, sumY, 11.5, 14, MUTED, false, SANS));
  });

  // ---- Also in the news: 6 headlines, 2 columns x 3 rows ----
  const alsoY = 812;
  parts.push(
    `<text x="${MARGIN}" y="${alsoY}" font-family="${SANS}" font-size="15" font-weight="bold" fill="${RED}">ALSO IN THE NEWS</text>`,
  );
  parts.push(`<rect x="${MARGIN}" y="${alsoY + 8}" width="${W - 2 * MARGIN}" height="1.5" fill="${RULE}"/>`);
  const alsoColW = (W - 2 * MARGIN - 24) / 2;
  ALSO.forEach((item, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = MARGIN + col * (alsoColW + 24);
    const y = alsoY + 36 + row * 34;
    const head = fitLines(item.headline, alsoColW - 90, 13.5, true, 1)[0];
    // One text element with two tspans: the headline starts exactly where
    // the tag ends, so the bullet can never overlap the first letter.
    parts.push(
      `<text x="${x}" y="${y}" font-family="${SANS}" font-size="13.5" font-weight="bold"><tspan fill="${TAG_COLORS[item.category]}">${escapeXml(item.category)} &#8226; </tspan><tspan fill="${INK}">${escapeXml(head)}</tspan></text>`,
    );
  });

  // ---- Footer ----
  parts.push(`<rect x="${MARGIN}" y="950" width="${W - 2 * MARGIN}" height="1.5" fill="${RULE}"/>`);
  parts.push(
    `<text x="${W / 2}" y="984" font-family="${SANS}" font-size="12.5" text-anchor="middle" fill="${MUTED}">Compiled from verified news reports &#8226; Thursday, 26 November 2026 &#8226; The Thursday Wire</text>`,
  );
  parts.push("</svg>");
  return parts.join("\n");
}

async function main() {
  const svg = buildSvg();
  const outPath = path.join(__dirname, "entry.png");
  const info = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outPath);
  const size = fs.statSync(outPath).size;
  console.log(
    `Wrote ${outPath}: ${info.width}x${info.height}, ${size} bytes (${(size / 1024).toFixed(1)} KB), ${1 + CARDS.length + ALSO.length} stories`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
