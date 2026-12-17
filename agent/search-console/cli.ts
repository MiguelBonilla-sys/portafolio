// node agent/search-console/cli.ts            prints the Markdown report
// node agent/search-console/cli.ts --json     prints the JSON report
// node agent/search-console/cli.ts --out DIR  also writes search-console-<end date>.{json,md} into DIR
// Needs GSC_SERVICE_ACCOUNT_JSON (and optionally GSC_SITE_URL). Read-only: it never changes content or publishes.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runReport, scrubSecrets } from "./index.ts";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out");
  const outDir = outIndex >= 0 ? args[outIndex + 1] : undefined;
  if (outIndex >= 0 && !outDir) throw new Error("--out needs a directory.");

  const { report, json, markdown } = await runReport();
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    const base = join(outDir, `search-console-${report.windows.current.endDate}`);
    writeFileSync(`${base}.json`, `${json}\n`);
    writeFileSync(`${base}.md`, `${markdown}\n`);
    console.error(`written ${base}.json and ${base}.md`);
  }
  console.log(args.includes("--json") ? json : markdown);
}

main().catch((error: unknown) => {
  console.error(`[search-console] ${scrubSecrets(String((error as Error)?.message ?? error))}`);
  process.exitCode = 1;
});
