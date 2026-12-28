// Deterministic BotArena bidding strategy.
//
// Goal: bid a thin-but-sensible margin over the 3*size floor so we win against
// bots that bid the minimum, while passing orders we can't win profitably.
//
// Rules we enforce by construction (every returned bid is clamped into range):
//   valid bid: bid > 3*size, bid <= ceiling, size <= capacity.
//
// Shaping:
//   - margin scales with ceiling headroom (room above cost) and capacity
//     scarcity: scarce capacity demands a fatter margin, plentiful capacity
//     allows a thinner one.
//   - small orders bid keener (thin fraction) since they cost little; large
//     orders demand more margin.
//   - seat 1 wins ties, so seat 2 shades its bid down by 1 (seat 1 may bid 1
//     higher for the same win chance).

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const IN_DIR = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const COST_PER_SIZE = 3;
const MAX_CAPACITY = 24;

function solve(rows: number[][]): string[] {
  return rows.map(([size, ceiling, capacity, seat]) => {
    if (size > capacity) return "pass";
    const cost = COST_PER_SIZE * size;
    if (cost + 1 > ceiling) return "pass";

    const headroom = ceiling - cost;
    const scarcity = (MAX_CAPACITY - capacity) / MAX_CAPACITY;
    const minMargin = 1 + Math.round(scarcity * 3) + (size >= 4 ? 1 : 0);
    if (headroom < minMargin) return "pass";

    const f = 0.4 - (5 - size) * 0.03;
    let margin = minMargin + Math.round((headroom - minMargin) * f);
    let bid = cost + margin;
    if (seat === 2) bid -= 1;

    if (bid <= cost) bid = cost + 1;
    if (bid > ceiling) bid = ceiling;
    return String(bid);
  });
}

function main(): void {
  const files = readdirSync(IN_DIR).filter((f) => f.endsWith(".in"));
  if (files.length !== 1) {
    throw new Error(`expected exactly one .in file, found ${files.length}`);
  }
  const id = files[0].slice(0, -3);
  const text = readFileSync(join(IN_DIR, files[0]), "utf8").trim();
  const tokens = text.split(/\s+/).map(Number);
  const n = tokens[0];
  const rows: number[][] = [];
  for (let i = 0; i < n; i++) {
    const [, size, ceiling, capacity, seat] = tokens.slice(1 + i * 5, 1 + i * 5 + 5);
    rows.push([size, ceiling, capacity, seat]);
  }
  const out = solve(rows).join("\n") + "\n";
  writeFileSync(join(OUT_DIR, `${id}.out`), out);
}

main();
