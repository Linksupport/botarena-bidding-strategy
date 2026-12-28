// verify.mjs — checks main.ts output validity, count, min-one-bid, determinism,
// and an exhaustive sweep over all size/ceiling/capacity/seat combos.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const KIT = "/home/hatch/workspace/.makefun/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3-kit/examples/input";
const TMP = join(HERE, "tmp-test");

function runOnce(rows, id) {
  const inDir = join(TMP, "in");
  const outDir = join(TMP, "out");
  rmSync(inDir, { recursive: true, force: true });
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(inDir, { recursive: true });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(inDir, `${id}.in`), `${rows.length}\n` + rows.map((r, i) => `${i + 1} ${r.join(" ")}`).join("\n") + "\n");
  const env = { ...process.env, MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir };
  execFileSync("node", ["main.ts"], { cwd: HERE, env, stdio: ["ignore", "ignore", "pipe"] });
  return readFileSync(join(outDir, `${id}.out`), "utf8");
}

function validate(lines, rows) {
  if (lines.length !== rows.length) return `count ${lines.length} != ${rows.length}`;
  let bids = 0;
  for (let i = 0; i < lines.length; i++) {
    const [size, ceiling, capacity] = rows[i];
    const line = lines[i].trim();
    if (line === "pass") continue;
    if (!/^\d+$/.test(line)) return `line ${i} not pass/whole-number: ${line}`;
    const bid = Number(line);
    if (!(bid > 3 * size)) return `line ${i} bid ${bid} <= 3*size ${3 * size}`;
    if (!(bid <= ceiling)) return `line ${i} bid ${bid} > ceiling ${ceiling}`;
    if (!(size <= capacity)) return `line ${i} size ${size} > capacity ${capacity}`;
    bids++;
  }
  return { bids };
}

function main() {
  rmSync(TMP, { recursive: true, force: true });
  const exs = readdirSync(KIT).filter(f => f.endsWith(".in")).map(f => f.slice(0, -3));
  if (exs.length === 0) throw new Error("no examples found in kit");
  let allOk = true;
  for (const id of exs) {
    const txt = readFileSync(join(KIT, `${id}.in`), "utf8").trim();
    const tok = txt.split(/\s+/).map(Number);
    const n = tok[0];
    const rows = [];
    for (let i = 0; i < n; i++) {
      const [, size, ceiling, capacity, seat] = tok.slice(1 + i * 5, 1 + i * 5 + 5);
      rows.push([size, ceiling, capacity, seat]);
    }
    const out1 = runOnce(rows, id);
    const out2 = runOnce(rows, id);
    const lines = out1.split("\n").filter(s => s.length > 0);
    const res = validate(lines, rows);
    const det = out1 === out2;
    const minBid = typeof res === "object" ? res.bids >= 1 : false;
    console.log(`${id}: ${typeof res === "string" ? "INVALID: " + res : `ok, ${res.bids} bids`} | deterministic=${det} | min-bid=${minBid}`);
    if (typeof res === "string" || !det || !minBid) allOk = false;
  }

  // exhaustive sweep: every combo
  const sweep = [];
  for (let size = 1; size <= 5; size++)
    for (let ceiling = 8; ceiling <= 28; ceiling++)
      for (let capacity = 0; capacity <= 24; capacity++)
        for (const seat of [1, 2]) sweep.push([size, ceiling, capacity, seat]);
  const sout = runOnce(sweep, "sweep");
  const slines = sout.split("\n").filter(s => s.length > 0);
  const sres = validate(slines, sweep);
  console.log(`sweep(${sweep.length} combos): ${typeof sres === "string" ? "INVALID: " + sres : `ok, ${sres.bids} bids`}`);
  if (typeof sres === "string") allOk = false;

  rmSync(TMP, { recursive: true, force: true });
  console.log(allOk ? "ALL CHECKS PASSED" : "SOME CHECKS FAILED");
  process.exit(allOk ? 0 : 1);
}

main();
