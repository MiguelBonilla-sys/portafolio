# Eval: the Content Engine's factual guards

The engine's promise is that no number goes out without a source. This eval measures how well the code keeps it.
It is offline: no LLM, no network, no credentials. It runs in CI as part of `pnpm test`.

## What it measures

| Check | Question | Code under test |
|---|---|---|
| Number guard | Given a draft, which numbers does the material not back, and are the honest ones left alone? | `markUnknownNumbers` + `knownNumbers` |
| Claim tracing | Is each claim classified as `author`, `sourced` or `unsourced` the way a careful editor would? | `traceClaims` |

Labels are written by hand in `golden.json` (19 drafts, 17 claims) from what a person would judge, not from what the code returns.
Tags cover invented metrics, years, percentages and versions, number formats (`1.800` / `1,800`, `1,8` / `1.8`), code, URLs, existing `[DATO?]` markers, instructions and cross-language drafts.

## Run it

```bash
pnpm eval           # prints the metrics and every case the guards get wrong
pnpm eval --write   # records the metrics as the new baseline; review the diff, it is the quality bar
pnpm test           # includes the gate: fails if a metric gets worse than baseline.json
```

## Results

| Metric | v0 (before) | v1 (single digits checked) |
|---|---|---|
| Number guard: precision | 0.889 | 0.9 |
| Number guard: recall | 0.889 | 1.0 |
| Claims: accuracy | 0.875 | 0.941 |
| Claims: false-sourced rate (an unbacked claim passed as backed; lower is better) | 0.125 | 0 |
| Claims: over-blocked rate (a backed claim marked unsourced; lower is better) | 0.125 | 0.111 |

Dates: v0 and v1 both measured on 2026-12-04. Cases were added between them (list markers, backed single digits) as non-regression checks; they pass on both versions.

## What changed in v1

Single digits were exempt everywhere, so "I migrated 3 clients" went out with no source (`D11`, `C14`).
Now a single digit is checked like any other figure, except list numbering (`1.` or `2)` at the start of a line). The change is in `markUnknownNumbers` and `traceClaims` (`agent/graph.ts`).

Side effect to know about: any draft that carries a single digit the material does not back ("paso 1", "3 clientes") now gets a `[DATO?]` marker, which blocks approval until the author supplies the figure. The mocked drafts in `agent/test/helpers.ts` already did this with "7 días", and the tests now state that figure in the note.

## Known gaps still open

| Case | Kind | What happens |
|---|---|---|
| `D15-number-in-url` | false alarm | The number in a link (`/pull/482`) is flagged as an unbacked figure. |
| `C12-extra-irrelevant-source` | wrong status | A claim that cites one useful and one unrelated source becomes `unsourced`, because every cited source must hold the number. |

## Not covered yet

This eval checks the deterministic guards. It does not run the LLM, so it says nothing about the quality of what the model writes. The judge in `evaluate` (`agent/graph.ts`) scores one draft at a time and is not part of this gate.
