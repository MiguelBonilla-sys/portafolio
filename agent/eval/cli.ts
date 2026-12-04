// pnpm eval            prints the metrics and every case the guards get wrong
// pnpm eval --write    also records them as the new baseline (review the diff: it is the quality bar)
import { writeFileSync } from "node:fs";
import { runEval } from "./run.ts";

const { metrics, misses } = runEval();
console.log(JSON.stringify(metrics, null, 2));
for (const m of misses) console.log(`- ${m.id} [${m.kind}] ${m.detail}`);
if (process.argv.includes("--write")) {
  writeFileSync(new URL("./baseline.json", import.meta.url), `${JSON.stringify(metrics, null, 2)}\n`);
  console.log("baseline written");
}
