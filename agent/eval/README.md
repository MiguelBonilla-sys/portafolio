# Eval: the Content Engine's factual guards

The engine's promise is that no number goes out without a source. This eval measures how well the code keeps it.
It is offline: no LLM, no network, no credentials. It runs in CI as part of `pnpm test`.

## What it measures

| Check | Question | Code under test |
|---|---|---|
| Number guard | Given a draft, which numbers does the material not back, and are the honest ones left alone? | `markUnknownNumbers` + `knownNumbers` |
| Claim tracing | Is each claim classified as `author`, `sourced` or `unsourced` the way a careful editor would? | `traceClaims` |

Labels are written by hand in `golden.json` (20 drafts, 18 claims) from what a person would judge, not from what the code returns.
Tags cover invented metrics, years, percentages and versions, number formats (`1.800` / `1,800`, `1,8` / `1.8`), code, URLs, existing `[DATO?]` markers, instructions and cross-language drafts.

## Run it

```bash
pnpm eval           # prints the metrics and every case the guards get wrong
pnpm eval --write   # records the metrics as the new baseline; review the diff, it is the quality bar
pnpm test           # includes the gate: fails if a metric gets worse than baseline.json
```

## Results

| Metric | v0 | v1: single digits | v2: links and cited sources |
|---|---|---|---|
| Number guard: precision | 0.889 | 0.9 | 1.0 |
| Number guard: recall | 0.889 | 1.0 | 1.0 |
| Claims: accuracy | 0.875 | 0.941 | 1.0 |
| Claims: false-sourced rate (an unbacked claim passed as backed; lower is better) | 0.125 | 0 | 0 |
| Claims: over-blocked rate (a backed claim marked unsourced; lower is better) | 0.125 | 0.111 | 0 |

All measured on 2026-12-04. Cases were added along the way (list markers, backed single digits, a link next to an invented figure, two cited sources without the figure) as non-regression checks.
Perfect scores mean this set has no known failure left, not that the guards are perfect: the next step is adding harder cases.

## What changed

**v1.** Single digits were exempt everywhere, so "I migrated 3 clients" went out with no source (`D11`, `C14`).
Now a single digit is checked like any other figure, except list numbering (`1.` or `2)` at the start of a line).
Side effect: a draft with a single digit the material does not back ("paso 1", "3 clientes") gets a `[DATO?]` marker, which blocks approval until the author supplies the figure.

**v2.** Links are left alone: before, the guard wrote `[DATO?]` inside the URL and broke it (`D15`).
A claim with figures is now backed when at least one cited source holds all of them; before, every cited source had to, so one unrelated extra citation sank the claim (`C12`).
Both changes are in `agent/graph.ts` (`markUnknownNumbers`, `traceClaims`).

## Not covered yet

This eval checks the deterministic guards. It does not run the LLM, so it says nothing about the quality of what the model writes. The judge in `evaluate` (`agent/graph.ts`) scores one draft at a time and is not part of this gate.
