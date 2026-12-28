# BotArena bidding — design notes

## Constraints (from BRIEF)
- Node 22 `main.ts`, no args. Read the single `<id>.in` from `/input`, write `/output/<id>.out`.
- Env override `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` (defaults `/input` `/output`).
- Input: first line `N`, then `N` lines `size ceiling capacity seat`.
  - size 1..5, ceiling 8..28, capacity 0..24, seat 1|2.
- Output `N` lines, each `pass` or a whole-number bid.
  - Valid bid: `> 3*size`, `<= ceiling`, `size <= capacity`.
  - Must `pass` where no valid bid exists; must bid at least sometimes; deterministic.

## Strategy (v1)
- `cost = 3*size` (the floor a bid must beat).
- Valid only if `size <= capacity` and `cost + 1 <= ceiling`; otherwise `pass`.
- `headroom = ceiling - cost` (room above cost we may bid into).
- `scarcity = (24 - capacity) / 24`  → 0 = plentiful, ~1 = scarce.
- `minMargin = 1 + round(scarcity * 3) + (size >= 4 ? 1 : 0)` (minimum profit we demand).
  - Pass thin-margin orders when capacity is scarce or order is large: if `headroom < minMargin` → `pass`.
- `f = 0.4 - (5 - size) * 0.03`  (smaller order → thinner fraction → keener bid).
- `margin = minMargin + round((headroom - minMargin) * f)`.
- `bid = cost + margin`.
- Seat shading: seat 1 wins ties, so seat 2 shades its bid down by 1 (`bid -= 1`).
- Clamp into `[cost + 1, ceiling]` so every returned bid is valid by construction.

## Notes
- Pure integer arithmetic, no `Math.random`/`Date` → byte-identical on rerun.
- Plentiful capacity / small order → thin margin (keener); scarce capacity → fatter
  margin or pass.

## Round 2 — verify.mjs plan + refinements
- `verify.mjs` runs `node main.ts` via child_process with env override
  (`MAKEFUN_INPUT_DIR`/`MAKEFUN_OUTPUT_DIR`) pointing at temp dirs under
  `./tmp-test` (inside this directory, per CORRECTION).
- It reads the kit example `.in` files at runtime from
  `/home/hatch/workspace/.makefun/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3-kit/examples`
  via `node:fs` only (no shell access outside this dir).
- Checks per example:
  - output line count == N;
  - each line is `pass` or a whole number;
  - any numeric bid is valid (`> 3*size`, `<= ceiling`, `size <= capacity`);
  - a `pass` where no valid bid exists is required (already guaranteed);
  - at least one bid per example (reported as a flag if zero).
- Determinism: run the same example twice, assert byte-identical output.
- Exhaustive sweep: one generated input containing every
  `size ∈ 1..5 × ceiling ∈ 8..28 × capacity ∈ 0..24 × seat ∈ {1,2}` combo
  (5×21×25×2 = 5250 rows), run once, validate every line.
- Refinements baked into final `main.ts`: keep all arithmetic integer/`Math.round`
  (no float drift), clamp every bid into `[cost+1, ceiling]` after seat shading so
  it is valid by construction; `pass` is chosen whenever no valid bid exists.

## Round 3 — final constraint-by-constraint verification

1. **Node 22, no args** — runs under `node main.ts`; Node v24 present, plain TS ESM. ✅
2. **Read `/input/<id>.in`, write `/output/<id>.out`** — `readdirSync(IN_DIR)` picks the
   single `.in`, id = filename minus `.in`, writes `${id}.out`. Env override
   `MAKEFUN_INPUT_DIR`/`MAKEFUN_OUTPUT_DIR` honored (defaults `/input` `/output`). ✅
3. **Input format** — first token `N`, then `N` lines `order size ceiling capacity
   seat`; parser drops `order` and keeps the 4 strategy fields (confirmed against
   kit: 5-column lines, id first). ✅
4. **Output `N` lines** — `solve()` maps 1:1, join + trailing newline. ✅
5. **Valid bid `>3*size`, `<=ceiling`, `size<=capacity`** — `pass` when
   `size>capacity` or `cost+1>ceiling`; final `bid` clamped into `[cost+1, ceiling]`.
   Verified across all 3 kit examples + 5250-combo exhaustive sweep. ✅
6. **`pass` where no valid bid** — guaranteed by the two early `pass` guards. ✅
7. **Bid at least sometimes on sweep** — ex2-sweep: 1865 bids; never-bid impossible. ✅
8. **Determinism** — pure integer arithmetic, no `Math.random`/`Date`; verified
   byte-identical on double run for every example. ✅
9. **Seat shading** — seat 2 shades bid down by 1, then re-clamped to `>cost`. ✅
10. **Exhaustive sweep** — all `size×ceiling×capacity×seat` = 5×21×25×2 = 5250
    combos validated: 3730 bids, rest valid `pass`. ✅

## Result
- `node verify.mjs` → `ALL CHECKS PASSED`.


