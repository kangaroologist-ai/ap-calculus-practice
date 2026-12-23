import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { seedSql } from "../tests/helpers/account-seed";

// The seed deletes every row first, so it never goes to the class database: only
// to the local one, or with --preview to the database of the preview deployments.
const TARGET = process.argv.includes("--preview")
  ? ["ap-calculus-practice-preview", "--env", "preview", "--remote"]
  : ["ap-calculus-practice", "--local"];

function execute(file: string): void {
  execFileSync(
    "npx",
    ["wrangler", "d1", "execute", ...TARGET, "--yes", "--file", file],
    { stdio: "inherit" },
  );
}

async function main(): Promise<void> {
  // `d1 migrations apply` waits for a confirmation that a test server cannot
  // give. The migration only uses CREATE ... IF NOT EXISTS, so run it directly.
  execute("migrations/0001_accounts.sql");
  const directory = mkdtempSync(path.join(tmpdir(), "ap-calculus-db-"));
  try {
    const file = path.join(directory, "seed.sql");
    writeFileSync(file, await seedSql(), "utf8");
    execute(file);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(`[db:local] ${(error as Error).message}`);
  process.exitCode = 1;
});
