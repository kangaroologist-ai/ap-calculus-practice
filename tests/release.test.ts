import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  checkLine,
  collectFacts,
  evaluate,
  parseRuns,
  readTests,
  release,
  stageSource,
  type ReleaseFacts,
  type ReleaseTools,
  type RepoState,
  type RunOptions,
  type TestFacts,
  type WorkflowRun,
} from "../scripts/release";

// The temporary repositories must not see the git settings, hooks or (when a
// hook starts the tests) the repository of this Mac.
for (const key of Object.keys(process.env))
  if (key.startsWith("GIT_")) delete process.env[key];
Object.assign(process.env, {
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
});

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HEAD = "a".repeat(40);
const OLDER = "b".repeat(40);

const folders: string[] = [];
function temporaryFolder(): string {
  const folder = mkdtempSync(path.join(tmpdir(), "release-test-"));
  folders.push(folder);
  return folder;
}
afterEach(() => {
  for (const folder of folders.splice(0))
    rmSync(folder, { recursive: true, force: true });
});

function write(root: string, file: string, content: string): void {
  const target = path.join(root, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}

const runOf = (
  commit: string,
  conclusion: string | null = "success",
  status = "completed",
): WorkflowRun => ({
  commit,
  status,
  conclusion,
  url: `https://github.example/${commit.slice(0, 7)}/${conclusion ?? status}`,
});

interface Changes {
  state?: Partial<RepoState>;
  distance?: { onlyHere: number; onlyOnGitHub: number };
  installed?: Record<string, { version: string }>;
  tests?: Partial<TestFacts>;
}

const LOCKED = {
  "": { version: "1.2.3" },
  "node_modules/alpha": { version: "1.0.0" },
  "node_modules/beta": { version: "2.0.0" },
  "node_modules/other-system": { version: "3.0.0", optional: true },
};
const INSTALLED = {
  "node_modules/alpha": { version: "1.0.0" },
  "node_modules/beta": { version: "2.0.0" },
};

function factsWith(changes: Changes = {}): ReleaseFacts {
  return {
    state: {
      ok: true,
      value: { branch: "main", changedFiles: [], head: HEAD, ...changes.state },
    },
    distance: {
      ok: true,
      value: changes.distance ?? { onlyHere: 0, onlyOnGitHub: 0 },
    },
    packages: {
      ok: true,
      value: { installed: changes.installed ?? INSTALLED, locked: LOCKED },
    },
    tests: {
      ok: true,
      value: {
        head: HEAD,
        tested: { commit: HEAD, runs: [runOf(HEAD)] },
        changedSince: [],
        ...changes.tests,
      },
    },
  };
}

const refusals = (facts: ReleaseFacts): string[] =>
  evaluate(facts)
    .filter((check) => !check.ok)
    .map(checkLine);

function expectOnlyRefusal(changes: Changes, ...parts: string[]): void {
  const found = refusals(factsWith(changes));
  expect(found).toHaveLength(1);
  for (const part of parts) expect(found[0]).toContain(part);
}

const since = (...changedSince: string[]): Changes => ({
  tests: { tested: { commit: OLDER, runs: [runOf(OLDER)] }, changedSince },
});
const runs = (...own: WorkflowRun[]): Changes => ({
  tests: { tested: { commit: HEAD, runs: own } },
});

describe("repository checks", () => {
  it("passes a clean main with documents only after the tested commit", () => {
    const facts = factsWith(since("docs/计划/plan.md", "docs/a.png", "README.md"));
    expect(refusals(facts)).toEqual([]);
    const line = evaluate(facts).map(checkLine).at(-1);
    expect(line).toContain("bbbbbbb passed");
    expect(line).toContain("3 documents");
  });

  it("passes when HEAD itself is tested", () => {
    expect(refusals(factsWith())).toEqual([]);
  });

  it("refuses another branch", () => {
    expectOnlyRefusal({ state: { branch: "chore/x" } }, "✗ Branch", "chore/x");
  });

  it("refuses a detached HEAD", () => {
    expectOnlyRefusal({ state: { branch: "" } }, "✗ Branch", "detached");
  });

  it("refuses commits that are not pushed", () => {
    expectOnlyRefusal(
      { distance: { onlyHere: 2, onlyOnGitHub: 0 } },
      "2 commits only here",
    );
  });

  it("refuses commits that only GitHub has", () => {
    expectOnlyRefusal(
      { distance: { onlyHere: 0, onlyOnGitHub: 1 } },
      "1 commit only in origin/main",
    );
  });

  it("names every reason at once, and at most 10 files", () => {
    const changedFiles = Array.from({ length: 13 }, (_, index) => `f${index}.ts`);
    const found = refusals(
      factsWith({
        state: { branch: "x", changedFiles },
        distance: { onlyHere: 1, onlyOnGitHub: 1 },
        installed: {},
        tests: { tested: null },
      }),
    );
    expect(found).toHaveLength(5);
    expect(found[1]).toContain("f9.ts and 3 more");
    expect(found[1]).not.toContain("f10.ts");
  });
});

describe("package check", () => {
  it("refuses a different version", () => {
    expectOnlyRefusal(
      { installed: { ...INSTALLED, "node_modules/beta": { version: "2.0.1" } } },
      "beta is 2.0.1, not 2.0.0",
    );
  });

  it("refuses a missing package", () => {
    expectOnlyRefusal(
      { installed: { "node_modules/alpha": { version: "1.0.0" } } },
      "beta is not installed",
    );
  });

  it("refuses an extra package", () => {
    expectOnlyRefusal(
      { installed: { ...INSTALLED, "node_modules/extra": { version: "1.0.0" } } },
      "extra is not in package-lock.json",
    );
  });

  it("starts without any installed package", () => {
    const source = readFileSync(
      path.join(REPO_ROOT, "scripts/release.ts"),
      "utf8",
    );
    const imported = [
      ...source.matchAll(/^(?:import\b|\} from\b)[^;"]*"([^"]+)";/gm),
    ].map((match) => match[1]);
    expect(imported).toContain("node:fs");
    expect(imported.filter((name) => !name.startsWith("node:"))).toEqual([]);
  });

  it("passes when only an optional package is missing", () => {
    expect(INSTALLED).not.toHaveProperty(["node_modules/other-system"]);
    expect(refusals(factsWith())).toEqual([]);
  });
});

describe("tests on GitHub", () => {
  it("refuses when there is no run", () => {
    expectOnlyRefusal({ tests: { tested: null } }, "✗ Tests", "no run");
  });

  it("refuses a run that is still going", () => {
    const run = runOf(HEAD, null, "in_progress");
    expectOnlyRefusal(runs(run), "still running", run.url);
  });

  it("refuses a failed run", () => {
    const run = runOf(HEAD, "failure");
    expectOnlyRefusal(runs(run), "ended with failure", run.url);
  });

  it("refuses a cancelled run", () => {
    const run = runOf(HEAD, "cancelled");
    expectOnlyRefusal(runs(run), "ended with cancelled", run.url);
  });

  it("refuses two runs of one commit when one failed", () => {
    expectOnlyRefusal(runs(runOf(HEAD), runOf(HEAD, "failure")), "failure");
  });

  it("refuses a source file after the tested commit", () => {
    expectOnlyRefusal(since("docs/a.md", "src/main.ts"), "1 file", "src/main.ts");
  });

  it("refuses a file under tests/", () => {
    expectOnlyRefusal(since("tests/a.test.ts"), "tests/a.test.ts");
  });

  it("refuses a Markdown file that is not in the root", () => {
    expectOnlyRefusal(since("public/a.md"), "public/a.md");
  });

  it("refuses an unexpected answer of gh", () => {
    const run = {
      head_sha: HEAD,
      status: "completed",
      conclusion: "success",
      html_url: "https://github.example/1",
    };
    expect(parseRuns(JSON.stringify({ workflow_runs: [run] }))).toEqual([
      {
        commit: HEAD,
        status: "completed",
        conclusion: "success",
        url: run.html_url,
      },
    ]);
    for (const answer of [
      "",
      "[]",
      '{"message":"Not Found"}',
      '{"workflow_runs":{}}',
      JSON.stringify({ workflow_runs: [{ ...run, conclusion: undefined }] }),
      JSON.stringify({ workflow_runs: [run, { ...run, head_sha: 1 }] }),
    ])
      expect(() => parseRuns(answer)).toThrow(/unexpected answer/);
  });
});

function git(root: string, ...args: string[]): string {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function temporaryRepository(): string {
  const root = path.join(temporaryFolder(), "repo");
  mkdirSync(root);
  git(root, "init", "-b", "main");
  write(root, "src/old.ts", "export const old = 1;\n");
  commit(root, "first");
  return root;
}

function commit(root: string, message: string): string {
  git(root, "add", "-A");
  git(root, "commit", "-m", message);
  return git(root, "rev-parse", "HEAD");
}

const answerOf = (...found: WorkflowRun[]): string =>
  JSON.stringify({
    workflow_runs: found.map((run) => ({
      head_sha: run.commit,
      status: run.status,
      conclusion: run.conclusion,
      html_url: run.url,
    })),
  });

const testRefusals = (tests: TestFacts): string[] =>
  refusals({ ...factsWith(), tests: { ok: true, value: tests } });

describe("facts of a temporary repository", () => {
  it("refuses a changed file and an untracked file", () => {
    const root = temporaryRepository();
    const read = (): string[] =>
      refusals(collectFacts(root, () => answerOf())).filter((line) =>
        line.startsWith("✗ Files"),
      );
    expect(read()).toEqual([]);
    write(root, "src/old.ts", "export const old = 2;\n");
    expect(read()[0]).toMatch(/1 changed or untracked file: src\/old\.ts$/);
    git(root, "checkout", "--", "src/old.ts");
    write(root, "public/新.txt", "new\n");
    expect(read()[0]).toMatch(/1 changed or untracked file: public\/新\.txt$/);
  });

  it("does not write the index", () => {
    const root = temporaryRepository();
    const index = path.join(root, ".git/index");
    // Same bytes, another time: a plain git status would refresh the index.
    utimesSync(path.join(root, "src/old.ts"), 1_000_000_000, 1_000_000_000);
    const before = readFileSync(index);
    const { state } = collectFacts(root, () => answerOf());
    expect(state).toMatchObject({ ok: true, value: { changedFiles: [] } });
    expect(readFileSync(index).equals(before)).toBe(true);
  });

  it("refuses a checkout that changes during the checks", () => {
    const refusalsAfter = (change: (root: string) => void): string => {
      const root = temporaryRepository();
      const facts = collectFacts(root, () => {
        change(root);
        return answerOf();
      });
      return refusals(facts).join("\n");
    };
    expect(refusalsAfter((root) => git(root, "checkout", "-b", "x"))).toContain(
      "✗ Branch: x, not main",
    );
    expect(refusalsAfter((root) => write(root, "new.ts", "new\n"))).toContain(
      "new.ts",
    );
    expect(
      refusalsAfter((root) => {
        write(root, "new.ts", "new\n");
        commit(root, "new");
      }),
    ).toContain("HEAD moved");
  });

  it("counts the commits of main and origin/main after a fetch", () => {
    const root = temporaryRepository();
    const origin = path.join(path.dirname(root), "origin.git");
    git(root, "clone", "--bare", root, origin);
    git(root, "remote", "add", "origin", origin);
    const other = path.join(path.dirname(root), "other");
    git(root, "clone", origin, other);
    const distance = () => collectFacts(root, () => answerOf()).distance;
    expect(distance()).toEqual({
      ok: true,
      value: { onlyHere: 0, onlyOnGitHub: 0 },
    });
    write(other, "a.txt", "a\n");
    commit(other, "theirs");
    git(other, "push", "origin", "main");
    write(root, "b.txt", "b\n");
    commit(root, "ours");
    expect(distance()).toEqual({
      ok: true,
      value: { onlyHere: 1, onlyOnGitHub: 1 },
    });
  });

  it("runs the other checks when the fetch and gh fail", () => {
    const root = temporaryRepository();
    const packages = JSON.stringify({ packages: INSTALLED });
    write(root, "package-lock.json", packages);
    write(root, ".gitignore", "node_modules\n");
    commit(root, "lock file");
    write(root, "node_modules/.package-lock.json", packages);
    const checks = evaluate(
      collectFacts(root, () => {
        throw Error("gh api failed: no network");
      }),
    );
    expect(checks.map((check) => [check.title, check.ok])).toEqual([
      ["Branch", true],
      ["Files", true],
      ["GitHub", false],
      ["Packages", true],
      ["Tests", false],
    ]);
    expect(checks[2].facts).toContain("git fetch failed");
    expect(checks[4].facts).toContain("no network");
  });

  it("refuses when a list of packages cannot be read", () => {
    const { packages } = collectFacts(temporaryRepository(), () => answerOf());
    expect(packages.ok).toBe(false);
  });

  it("refuses a newer ancestor that failed although an older one passed", () => {
    const root = temporaryRepository();
    const older = git(root, "rev-parse", "HEAD");
    write(root, "docs/a.md", "a\n");
    const newer = commit(root, "newer");
    write(root, "docs/b.md", "b\n");
    const head = commit(root, "head");
    const tests = readTests(root, head, [runOf(newer, "failure"), runOf(older)]);
    expect(tests.tested?.commit).toBe(newer);
    expect(testRefusals(tests)[0]).toContain("failure");
  });

  it("refuses a file that moves from src/ to docs/ after the tested commit", () => {
    const root = temporaryRepository();
    const tested = git(root, "rev-parse", "HEAD");
    mkdirSync(path.join(root, "docs"));
    git(root, "mv", "src/old.ts", "docs/旧.ts");
    const head = commit(root, "move");
    const tests = readTests(root, head, [runOf(tested)]);
    expect([...tests.changedSince].sort()).toEqual(["docs/旧.ts", "src/old.ts"]);
    expect(testRefusals(tests)[0]).toContain("src/old.ts");
  });

  it("stages the files of the commit without documents or later edits", () => {
    const root = temporaryRepository();
    write(root, "functions/api/session.ts", "checked source\n");
    write(root, "public/a.md", "part of the build\n");
    write(root, "docs/计划/plan.md", "plan\n");
    write(root, "README.md", "readme\n");
    write(root, ".gitignore", "node_modules\n.env\n");
    const head = commit(root, "all");
    write(root, "node_modules/alpha/index.js", "alpha\n");
    write(root, "functions/api/session.ts", "later edit\n");
    write(root, ".env", "ignored by git\n");
    const source = path.join(path.dirname(root), "source");
    mkdirSync(source);
    stageSource(root, head, source);
    expect(readdirSync(source).sort()).toEqual([
      ".gitignore",
      "functions",
      "node_modules",
      "public",
      "src",
    ]);
    const text = (file: string): string =>
      readFileSync(path.join(source, file), "utf8");
    expect(text("functions/api/session.ts")).toBe("checked source\n");
    expect(text("public/a.md")).toBe("part of the build\n");
    expect(text("node_modules/alpha/index.js")).toBe("alpha\n");
  });

  it("takes the own run of a merge commit before those of its parents", () => {
    const root = temporaryRepository();
    git(root, "checkout", "-b", "side");
    write(root, "side.txt", "side\n");
    const side = commit(root, "side");
    git(root, "checkout", "main");
    write(root, "main.txt", "main\n");
    const main = commit(root, "main");
    git(root, "merge", "--no-ff", "-m", "merge", "side");
    const merge = git(root, "rev-parse", "HEAD");
    const parents = [runOf(side), runOf(main)];
    const tests = readTests(root, merge, [...parents, runOf(merge, "failure")]);
    expect(tests.tested?.commit).toBe(merge);
    expect(testRefusals(tests)[0]).toContain("failure");
    // Without a run of its own, the other side of the merge counts as changed.
    expect(testRefusals(readTests(root, merge, parents))).toHaveLength(1);
  });
});

const SECRET = "INSERT INTO students VALUES ('Ada Test');";
const START = new Date(2026, 11, 24, 9, 5).getTime();
const BACKUP_NAME = "class-db-2026-12-24-0905-before-1.2.3.sql";
const PAGES: Record<string, string> = {
  "/": "index.html",
  "/help": "help.html",
  "/roadmap": "roadmap.html",
  "/teacher": "teacher.html",
};

interface Scenario {
  facts?: ReleaseFacts;
  stateAfterBuild?: Partial<RepoState>;
  stateAfterExport?: Partial<RepoState>;
  packagesAfterBuild?: string[];
  packagesAfterExport?: string[];
  /** What happens in the staged source or the backup folder meanwhile. */
  duringExport?: (source: string, backup: string) => void;
  /** The step that fails. */
  fails?: "build" | "export" | "deploy";
  exported?: string;
  /** How long the site takes to answer one round. */
  liveRoundMs?: number;
  /** Changes what the site answers in one round, counted from 1. */
  live?: (url: string, round: number) => string | null | undefined;
}

function falseTools(scenario: Scenario = {}) {
  const folder = temporaryFolder();
  const backupFolder = path.join(folder, "private");
  const backup = path.join(backupFolder, BACKUP_NAME);
  let source = "";
  const events: string[] = [];
  const commands: { line: string; options?: RunOptions }[] = [];
  const logged: string[] = [];
  let modeDuringExport: number | null = null;
  let clock = START;
  let round = 0;
  const tools: ReleaseTools = {
    backupFolder,
    stageSource: (commitHash, destination) => {
      expect(commitHash).toBe(HEAD);
      expect(readdirSync(destination)).toEqual([]);
      source = destination;
      write(source, "package.json", '{"version":"1.2.3"}');
    },
    readFacts: () => scenario.facts ?? factsWith(),
    readState: () => {
      events.push("state");
      return {
        branch: "main",
        changedFiles: [],
        head: HEAD,
        ...scenario.stateAfterBuild,
        ...(events.includes("export") ? scenario.stateAfterExport : {}),
      };
    },
    packageProblems: () =>
      (events.includes("export")
        ? scenario.packagesAfterExport
        : scenario.packagesAfterBuild) ?? [],
    run: (command, args, options) => {
      const step =
        command === "npm" ? "build" : args[1] === "d1" ? "export" : "deploy";
      events.push(step);
      commands.push({ line: [command, ...args].join(" "), options });
      // No command reads the checkout, which can change at any time.
      expect(source).not.toBe("");
      expect(options?.cwd).toBe(source);
      if (step === "build")
        for (const file of Object.values(PAGES))
          write(source, `dist/${file}`, `<script src="/assets/main-Ab_1.js">${file}`);
      if (step === "export") {
        const file = args[args.indexOf("--output") + 1];
        // The export runs in a folder of its own, not under the final name.
        expect(path.dirname(path.dirname(file))).toBe(backupFolder);
        expect(existsSync(backup)).toBe(false);
        modeDuringExport = statSync(file).mode & 0o777;
        writeFileSync(file, scenario.exported ?? SECRET);
        scenario.duringExport?.(source, backup);
      }
      if (scenario.fails === step) throw Error(`${step} failed`);
    },
    fetchPage: async (url, timeoutMs) => {
      expect(timeoutMs).toBeGreaterThan(0);
      expect(timeoutMs).toBeLessThanOrEqual(15_000);
      const page = new URL(url).pathname;
      // The pages of a round are asked together, "/" first.
      if (page === "/") {
        events.push("fetch");
        round++;
        clock += Math.min(scenario.liveRoundMs ?? 0, timeoutMs);
      }
      const answer = scenario.live?.(page, round);
      if (answer === null) throw Error("no answer");
      return answer === undefined
        ? readFileSync(path.join(source, "dist", PAGES[page]))
        : Buffer.from(answer);
    },
    wait: async (ms) => {
      events.push(`wait ${ms}`);
      clock += ms;
    },
    // The time of day stands still: only the other clock can end the wait.
    now: () => START,
    monotonicNow: () => clock,
    log: (line) => logged.push(line),
  };
  return {
    tools,
    events,
    commands,
    backup,
    source: () => source,
    output: () => logged.join("\n"),
    modeDuringExport: () => modeDuringExport,
    elapsed: () => clock - START,
  };
}

describe("deployment", () => {
  it("runs the steps in order and reports the release", async () => {
    const site = falseTools();
    expect(await release(["--deploy"], site.tools)).toBe(0);
    expect(site.events).toEqual([
      "build",
      "state",
      "export",
      "state",
      "deploy",
      "fetch",
    ]);
    expect(site.commands.map(({ line }) => line)).toEqual([
      "npm run build",
      expect.stringMatching(
        /^npx wrangler d1 export ap-calculus-practice --remote --skip-confirmation --output \S/,
      ),
      `npx wrangler pages deploy dist --project-name ap-calculus-practice --branch main --commit-hash ${HEAD}`,
    ]);
    for (const part of ["1.2.3", HEAD, "assets/main-Ab_1.js", site.backup])
      expect(site.output()).toContain(part);
  });

  it("removes the staged source after a success and after a failure", async () => {
    for (const scenario of [{}, { fails: "build" }, { fails: "deploy" }] as const) {
      const site = falseTools(scenario);
      await release(["--deploy"], site.tools);
      expect(site.source()).not.toBe("");
      expect(existsSync(path.dirname(site.source()))).toBe(false);
    }
  });

  it("keeps the export private and out of the output", async () => {
    const site = falseTools();
    await release(["--deploy"], site.tools);
    expect(readFileSync(site.backup, "utf8")).toBe(SECRET);
    expect(site.modeDuringExport()).toBe(0o600);
    expect(statSync(site.backup).mode & 0o777).toBe(0o600);
    expect(readdirSync(path.dirname(site.backup))).toEqual([BACKUP_NAME]);
    expect(site.commands[1].options).toEqual({
      cwd: site.source(),
      env: { WRANGLER_WRITE_LOGS: "false" },
      umask: 0o077,
      quiet: true,
    });
    expect(site.output()).not.toContain("Ada Test");
  });

  it("does nothing after a refused check", async () => {
    const site = falseTools({ facts: factsWith({ state: { branch: "x" } }) });
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.events).toEqual([]);
    expect(site.output()).toContain("Nothing was deployed");
  });

  it("does nothing after a failed build", async () => {
    const site = falseTools({ fails: "build" });
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.events).toEqual(["build"]);
    expect(site.output()).toContain("Nothing was deployed");
  });

  it.each<[string, Scenario]>([
    ["HEAD", { stateAfterBuild: { head: OLDER } }],
    ["the branch", { stateAfterBuild: { branch: "x" } }],
    ["a file", { stateAfterBuild: { changedFiles: ["src/main.ts"] } }],
    ["a package", { packagesAfterBuild: ["alpha is 9.0.0, not 1.0.0"] }],
  ])("does nothing after the build when %s moved", async (_, scenario) => {
    const site = falseTools(scenario);
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.events).toEqual(["build", "state"]);
    expect(existsSync(site.backup)).toBe(false);
  });

  it.each<[string, Scenario, string]>([
    ["HEAD", { stateAfterExport: { head: OLDER } }, "HEAD moved"],
    [
      "a server function",
      { stateAfterExport: { changedFiles: ["functions/api/session.ts"] } },
      "functions/api/session.ts",
    ],
    [
      "a package",
      { packagesAfterExport: ["alpha is 9.0.0, not 1.0.0"] },
      "alpha is 9.0.0",
    ],
    [
      "a file of the build",
      {
        duringExport: (source) =>
          write(source, "dist/assets/main-Ab_1.js", "another build"),
      },
      "dist changed",
    ],
  ])("does not deploy when %s changed during the export", async (_, scenario, reason) => {
    const site = falseTools(scenario);
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.events).not.toContain("deploy");
    expect(site.output()).toContain(reason);
    expect(site.output()).toContain("Nothing was deployed");
  });

  it("does not deploy after a failed export", async () => {
    const site = falseTools({ fails: "export" });
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.events).toEqual(["build", "state", "export"]);
    expect(readdirSync(path.dirname(site.backup))).toEqual([]);
  });

  it("does not deploy after an empty export", async () => {
    const site = falseTools({ exported: "" });
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.events).toEqual(["build", "state", "export"]);
    expect(site.output()).toContain("empty");
  });

  it("never overwrites a backup", async () => {
    const site = falseTools();
    mkdirSync(path.dirname(site.backup));
    writeFileSync(site.backup, "older backup");
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.events).toEqual(["build", "state"]);
    expect(readFileSync(site.backup, "utf8")).toBe("older backup");
  });

  it("never overwrites a backup that appears during the export", async () => {
    const site = falseTools({
      duringExport: (_, backup) => writeFileSync(backup, "other backup"),
    });
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.events).toEqual(["build", "state", "export"]);
    expect(readFileSync(site.backup, "utf8")).toBe("other backup");
  });

  it("says how to go back when the deployment itself fails", async () => {
    const site = falseTools({ fails: "deploy" });
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.events.at(-1)).toBe("deploy");
    expect(site.output()).toContain("can have changed");
    expect(site.output()).toContain("Rollback to this deployment");
    expect(site.output()).toContain(`has the commit ${HEAD.slice(0, 7)}`);
    expect(existsSync(site.backup)).toBe(true);
  });

  it("passes when a live page becomes equal at the third try", async () => {
    const site = falseTools({
      live: (page, round) => {
        if (page !== "/help" || round >= 3) return undefined;
        return round === 1 ? "old page" : null;
      },
    });
    expect(await release(["--deploy"], site.tools)).toBe(0);
    expect(site.events.slice(5)).toEqual([
      "fetch",
      "wait 5000",
      "fetch",
      "wait 5000",
      "fetch",
    ]);
  });

  it("counts the 5 seconds from the start of a round", async () => {
    const stale = (page: string, round: number) =>
      page === "/help" && round === 1 ? "old page" : undefined;
    const fast = falseTools({ liveRoundMs: 2_000, live: stale });
    expect(await release(["--deploy"], fast.tools)).toBe(0);
    expect(fast.events.slice(5)).toEqual(["fetch", "wait 3000", "fetch"]);
    const slow = falseTools({ liveRoundMs: 6_000, live: stale });
    expect(await release(["--deploy"], slow.tools)).toBe(0);
    expect(slow.events.slice(5)).toEqual(["fetch", "fetch"]);
  });

  it("tries once more just before the end of the 5 minutes", async () => {
    // Round 60 starts at 295 seconds.
    const site = falseTools({
      live: (page, round) =>
        page === "/help" && round <= 60 ? "old page" : undefined,
    });
    expect(await release(["--deploy"], site.tools)).toBe(0);
    expect(site.elapsed()).toBeGreaterThan(297_000);
    expect(site.elapsed()).toBeLessThan(5 * 60_000);
  });

  it("stops at 5 minutes when every answer is slow", async () => {
    const site = falseTools({ liveRoundMs: 14_000, live: () => "old page" });
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.elapsed()).toBe(5 * 60_000);
  });

  it("times out with the names of the pages and the way back", async () => {
    const site = falseTools({
      live: (page) =>
        page === "/help" ? "old page" : page === "/teacher" ? null : undefined,
    });
    expect(await release(["--deploy"], site.tools)).toBe(1);
    expect(site.output()).toContain("not the build: /help, /teacher");
    expect(site.output()).toContain("Rollback to this deployment");
    expect(site.elapsed()).toBeGreaterThan(4 * 60_000);
    expect(site.elapsed()).toBeLessThanOrEqual(5 * 60_000);
  });

  it("deploys with no option except --deploy", async () => {
    const check = falseTools();
    expect(await release([], check.tools)).toBe(0);
    expect(check.events).toEqual([]);
    expect(check.output()).toContain("Nothing was deployed");
    expect(check.output()).toContain("npm run release -- --deploy");
    for (const argv of [
      ["--help"],
      ["deploy"],
      ["--deploy=true"],
      ["--deploy", "--force"],
      ["--deploy", "--deploy"],
      [""],
    ]) {
      const site = falseTools();
      expect(await release(argv, site.tools)).toBe(1);
      expect(site.events).toEqual([]);
      expect(site.output()).toContain("Usage:");
    }
  });
});

// The build of a release has no document at all (see stageSource), so one that
// needs a document fails there. This finds the usual forms before a release.
const DOCUMENT_REFERENCE =
  /["'`(=](?:\.{0,2}\/)*docs\/[^"'`)\s]*|[^"'`(=\s]+\.md(?=[?#"'`)])/g;

function filesIn(folder: string): string[] {
  return readdirSync(path.join(REPO_ROOT, folder), {
    withFileTypes: true,
  }).flatMap((entry) => {
    const file = `${folder}/${entry.name}`;
    return entry.isDirectory() ? filesIn(file) : [file];
  });
}

describe("sources of the build", () => {
  it.each([
    'import text from "../README.md?raw";',
    'import "../docs/a.css";',
    'new URL("../../docs/a.png", import.meta.url)',
    'import.meta.glob("../docs/*.json")',
    "a { background: url(/docs/a.png); }",
    '<img src="/docs/a.png">',
  ])("the search finds %s", (source) => {
    expect(source.match(DOCUMENT_REFERENCE)).toHaveLength(1);
  });

  it("name no file in docs/ and no Markdown file", () => {
    const files = [
      ...filesIn("src"),
      ...filesIn("functions"),
      "index.html",
      "help.html",
      "roadmap.html",
      "teacher.html",
      "vite.config.ts",
    ].filter((file) => /\.(?:ts|css|html)$/.test(file));
    expect(files).toContain("src/main.ts");
    expect(
      files.flatMap((file) =>
        (
          readFileSync(path.join(REPO_ROOT, file), "utf8").match(
            DOCUMENT_REFERENCE,
          ) ?? []
        ).map((found) => `${file}: ${found}`),
      ),
    ).toEqual([]);
  });
});
