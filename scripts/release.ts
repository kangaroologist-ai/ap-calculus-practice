import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
// Import nothing here that needs an installed package: the check must start,
// and name what is missing, also when the packages are not complete.

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROJECT = "ap-calculus-practice";
const SITE_URL = "https://ap-calculus-practice.pages.dev";
const RUNS_PATH = `repos/kangaroologist-ai/${PROJECT}/actions/workflows/check.yml/runs?event=push&per_page=100`;
const LIVE_PAGES = [
  { url: "/", file: "index.html" },
  { url: "/help", file: "help.html" },
  { url: "/roadmap", file: "roadmap.html" },
  { url: "/teacher", file: "teacher.html" },
];
const LIVE_LIMIT_MS = 5 * 60_000;
const LIVE_INTERVAL_MS = 5_000;
const LAST_ROUND_MS = 2_000;
const REQUEST_LIMIT_MS = 15_000;
const MAX_NAMES = 10;

const USAGE = `Usage: npm run release [-- --deploy]

  (no option)   Check that HEAD can be released. Deploys nothing.
  --deploy      Run the same checks, then build, back up, deploy and check the live site.`;

// A deployment can also fail before Cloudflare has it; then a rollback would
// put an older version live.
const wayBack = (head: string): string =>
  `The live site can have changed. This script does not roll back.
To go back: Cloudflare dashboard, Pages project ${PROJECT}, Deployments. Only when the newest one there has the commit ${head.slice(0, 7)}: "Rollback to this deployment" on the one before.`;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
const short = (commit: string): string => commit.slice(0, 7);
const count = (value: number, noun: string): string =>
  `${value} ${noun}${value === 1 ? "" : "s"}`;

function listNames(names: string[]): string {
  const rest = names.length - MAX_NAMES;
  const shown = names.slice(0, MAX_NAMES).join(", ");
  return rest > 0 ? `${shown} and ${rest} more` : shown;
}

// ---------------------------------------------------------------------------
// Decisions: plain facts in, checks out. No process, no clock.

/** A fact that could not be read keeps its reason; its check then refuses. */
export type Fact<T> = { ok: true; value: T } | { ok: false; error: string };

export interface RepoState {
  /** Empty when HEAD is detached. */
  branch: string;
  changedFiles: string[];
  head: string;
}

export interface Distance {
  onlyHere: number;
  onlyOnGitHub: number;
}

export interface LockPackage {
  version?: unknown;
  optional?: unknown;
}

export interface PackageLists {
  installed: Record<string, LockPackage>;
  locked: Record<string, LockPackage>;
}

export interface WorkflowRun {
  commit: string;
  status: string;
  conclusion: string | null;
  url: string;
}

export interface TestFacts {
  head: string;
  /** Null when no ancestor of HEAD has a run. */
  tested: { commit: string; runs: WorkflowRun[] } | null;
  /** Files that differ between the tested commit and HEAD. */
  changedSince: string[];
}

export interface ReleaseFacts {
  state: Fact<RepoState>;
  distance: Fact<Distance>;
  packages: Fact<PackageLists>;
  tests: Fact<TestFacts>;
}

export interface Check {
  ok: boolean;
  title: string;
  facts: string;
}

/** Only these files can differ from the tested commit: no build reads them. */
export function isDocument(file: string): boolean {
  return (
    file.startsWith("docs/") || (!file.includes("/") && file.endsWith(".md"))
  );
}

/** `ancestors` starts with HEAD and has each commit before its parents. */
export function findTested(
  ancestors: string[],
  runs: WorkflowRun[],
): TestFacts["tested"] {
  for (const commit of ancestors) {
    const own = runs.filter((run) => run.commit === commit);
    if (own.length) return { commit, runs: own };
  }
  return null;
}

export function packageProblems({ installed, locked }: PackageLists): string[] {
  const problems: string[] = [];
  const nameOf = (key: string): string => key.replace(/^node_modules\//, "");
  for (const [key, entry] of Object.entries(installed)) {
    if (key === "") continue;
    if (!Object.hasOwn(locked, key)) {
      problems.push(`${nameOf(key)} is not in package-lock.json`);
      continue;
    }
    const wanted = locked[key].version;
    if (typeof wanted !== "string" || entry.version !== wanted)
      problems.push(
        `${nameOf(key)} is ${String(entry.version)}, not ${String(wanted)}`,
      );
  }
  for (const [key, entry] of Object.entries(locked)) {
    // Optional packages are for other systems, so npm leaves them out here.
    if (key === "" || Object.hasOwn(installed, key) || entry.optional === true)
      continue;
    problems.push(`${nameOf(key)} is not installed`);
  }
  return problems;
}

function branchProblem(state: RepoState): string | null {
  if (state.branch === "main") return null;
  return state.branch === ""
    ? "detached HEAD, not main"
    : `${state.branch}, not main`;
}

function changedProblem(state: RepoState): string | null {
  const files = state.changedFiles;
  return files.length
    ? `${count(files.length, "changed or untracked file")}: ${listNames(files)}`
    : null;
}

function testCheck({ head, tested, changedSince }: TestFacts): Omit<Check, "title"> {
  if (tested === null)
    return {
      ok: false,
      facts: `no run of check.yml for ${short(head)} or its ancestors`,
    };
  const problems: string[] = [];
  for (const run of tested.runs) {
    if (run.status !== "completed")
      problems.push(
        `the run of ${short(tested.commit)} is still running (${run.status}): ${run.url}`,
      );
    else if (run.conclusion !== "success")
      problems.push(
        `the run of ${short(tested.commit)} ended with ${run.conclusion ?? "no conclusion"}: ${run.url}`,
      );
  }
  const others = changedSince.filter((file) => !isDocument(file));
  if (others.length)
    problems.push(
      `${count(others.length, "file")} changed since the tested commit ${short(tested.commit)}: ${listNames(others)}`,
    );
  if (problems.length) return { ok: false, facts: problems.join("; ") };
  const urls = tested.runs.map((run) => run.url).join(", ");
  const since = changedSince.length
    ? `; HEAD ${short(head)} differs only in ${count(changedSince.length, "document")}: ${listNames(changedSince)}`
    : "";
  return {
    ok: true,
    facts: `${short(tested.commit)} passed (${urls})${since}`,
  };
}

function judge<T>(
  title: string,
  fact: Fact<T>,
  decide: (value: T) => Omit<Check, "title">,
): Check {
  return fact.ok
    ? { title, ...decide(fact.value) }
    : { title, ok: false, facts: fact.error };
}

export function evaluate(facts: ReleaseFacts): Check[] {
  return [
    judge("Branch", facts.state, (state) => {
      const problem = branchProblem(state);
      return {
        ok: problem === null,
        facts: problem ?? `main at ${short(state.head)}`,
      };
    }),
    judge("Files", facts.state, (state) => {
      const problem = changedProblem(state);
      return {
        ok: problem === null,
        facts: problem ?? "no changed or untracked file",
      };
    }),
    judge("GitHub", facts.distance, ({ onlyHere, onlyOnGitHub }) => ({
      ok: onlyHere === 0 && onlyOnGitHub === 0,
      facts: `${count(onlyHere, "commit")} only here, ${count(onlyOnGitHub, "commit")} only in origin/main`,
    })),
    judge("Packages", facts.packages, (lists) => {
      const problems = packageProblems(lists);
      return {
        ok: problems.length === 0,
        facts: problems.length
          ? `${count(problems.length, "difference")}: ${listNames(problems)} (npm ci installs the locked versions)`
          : `${count(Object.keys(lists.installed).length, "package")} as in package-lock.json`,
      };
    }),
    judge("Tests", facts.tests, testCheck),
  ];
}

export const checkLine = (check: Check): string =>
  `${check.ok ? "✓" : "✗"} ${check.title}: ${check.facts}`;

// ---------------------------------------------------------------------------
// Reader: git, gh and two JSON files.

function read(root: string, command: string, args: string[]): string {
  try {
    return execFileSync(command, args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
      // A question for a password would wait for ever.
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
      timeout: 60_000,
    });
  } catch (error) {
    const stderr = (error as { stderr?: unknown }).stderr;
    const text =
      typeof stderr === "string" && stderr.trim() ? stderr : messageOf(error);
    // The subcommand can come after a `-c name=value`.
    const subcommand = args.find((arg) => /^[a-z][a-z-]*$/.test(arg)) ?? "";
    throw Error(
      `${command} ${subcommand} failed: ${text.trim().split("\n")[0]}`,
    );
  }
}

const lines = (output: string): string[] => output.split("\n").filter(Boolean);

function attempt<T>(readFact: () => T): Fact<T> {
  try {
    return { ok: true, value: readFact() };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}

export function readState(root: string): RepoState {
  return {
    branch: read(root, "git", ["branch", "--show-current"]).trim(),
    changedFiles: lines(
      read(root, "git", [
        // Without this, git status can write a refreshed index.
        "--no-optional-locks",
        "-c",
        "core.quotePath=false",
        "status",
        "--porcelain",
        "--untracked-files=all",
      ]),
    ).map((line) => line.slice(3)),
    head: read(root, "git", ["rev-parse", "HEAD"]).trim(),
  };
}

function readDistance(root: string, head: string): Distance {
  read(root, "git", ["fetch", "origin"]);
  const output = read(root, "git", [
    "rev-list",
    "--left-right",
    "--count",
    `${head}...origin/main`,
  ]);
  const match = /^(\d+)\s+(\d+)$/.exec(output.trim());
  if (!match) throw Error("git rev-list gave an unexpected answer.");
  return { onlyHere: Number(match[1]), onlyOnGitHub: Number(match[2]) };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function readPackageList(
  root: string,
  file: string,
): Record<string, LockPackage> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path.join(root, file), "utf8"));
  } catch (error) {
    throw Error(`Could not read ${file}: ${messageOf(error)}`);
  }
  const packages = isRecord(parsed) ? parsed.packages : undefined;
  if (!isRecord(packages) || !Object.values(packages).every(isRecord))
    throw Error(`${file} has no list of packages.`);
  return packages as Record<string, LockPackage>;
}

const readPackages = (root: string): PackageLists => ({
  installed: readPackageList(root, "node_modules/.package-lock.json"),
  locked: readPackageList(root, "package-lock.json"),
});

/** An answer of another shape is an error, never "no run". */
export function parseRuns(answer: string): WorkflowRun[] {
  const unexpected = (): Error =>
    Error("GitHub gave an unexpected answer about the runs of check.yml.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(answer);
  } catch {
    throw unexpected();
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.workflow_runs))
    throw unexpected();
  return parsed.workflow_runs.map((run: unknown) => {
    if (
      !isRecord(run) ||
      typeof run.head_sha !== "string" ||
      typeof run.status !== "string" ||
      (run.conclusion !== null && typeof run.conclusion !== "string") ||
      typeof run.html_url !== "string"
    )
      throw unexpected();
    return {
      commit: run.head_sha,
      status: run.status,
      conclusion: run.conclusion,
      url: run.html_url,
    };
  });
}

export function readTests(
  root: string,
  head: string,
  runs: WorkflowRun[],
): TestFacts {
  const ancestors = lines(
    read(root, "git", ["rev-list", "--topo-order", "--max-count=500", head]),
  );
  const tested = findTested(ancestors, runs);
  // Without --no-renames, a file that moves from src/ to docs/ shows only its
  // new name. -z keeps names with Chinese characters as they are.
  const changedSince =
    tested === null
      ? []
      : read(root, "git", [
          "diff",
          "--name-only",
          "--no-renames",
          "-z",
          tested.commit,
          head,
        ])
          .split("\0")
          .filter(Boolean);
  return { head, tested, changedSince };
}

const askGitHub = (root: string): string => read(root, "gh", ["api", RUNS_PATH]);

/** Reads every fact, also when an early one fails. */
export function collectFacts(root: string, ask = askGitHub): ReleaseFacts {
  const state = attempt(() => readState(root));
  // One HEAD for all facts: another session can commit while they are read.
  const head = (): string => {
    if (!state.ok) throw Error(state.error);
    return state.value.head;
  };
  const distance = attempt(() => readDistance(root, head()));
  const packages = attempt(() => readPackages(root));
  const tests = attempt(() => readTests(root, head(), parseRuns(ask(root))));
  const clean =
    state.ok && !branchProblem(state.value) && !changedProblem(state.value);
  return {
    // A checkout that was clean must still be the same one after the slow
    // reads; one that was not clean keeps its first reasons.
    state: clean
      ? attempt(() => {
          const current = readState(root);
          if (current.head !== head())
            throw Error(
              `HEAD moved from ${short(head())} to ${short(current.head)} during the checks`,
            );
          return current;
        })
      : state,
    distance,
    packages,
    tests,
  };
}

// ---------------------------------------------------------------------------
// Deployment: every tool comes from outside.

/**
 * Writes the files of one commit into an empty folder, so that nothing that
 * changes in the checkout can enter the build or the server functions. The
 * documents (see isDocument) stay out: a build that needs one fails here.
 */
export function stageSource(
  root: string,
  commit: string,
  destination: string,
): void {
  const archive = `${destination}.tar`;
  read(root, "git", [
    "archive",
    "--format=tar",
    `--output=${archive}`,
    commit,
    ":(exclude)docs",
    ":(exclude,glob)*.md",
  ]);
  read(root, "tar", ["-xf", archive, "-C", destination]);
  // The installed packages that the check compared with the lock file.
  symlinkSync(
    path.join(root, "node_modules"),
    path.join(destination, "node_modules"),
    "dir",
  );
}

export interface RunOptions {
  /** Default: the checkout. */
  cwd?: string;
  env?: Record<string, string>;
  umask?: number;
  /** Do not show the output of the command. */
  quiet?: boolean;
}

export interface LiveTools {
  /** Null when the page does not answer with status 200. */
  fetchPage: (url: string, timeoutMs: number) => Promise<Uint8Array | null>;
  wait: (ms: number) => Promise<void>;
  /** Milliseconds that a change of the system clock does not touch. */
  monotonicNow: () => number;
}

export interface ReleaseTools extends LiveTools {
  /** Null for the private folder of scripts/accounts.ts. */
  backupFolder: string | null;
  readFacts: () => ReleaseFacts;
  readState: () => RepoState;
  /** What the installed packages have different from the lock file now. */
  packageProblems: () => string[];
  /** Writes the files of the commit into an empty folder. */
  stageSource: (commit: string, destination: string) => void;
  /** Throws when the command fails. */
  run: (command: string, args: string[], options?: RunOptions) => void;
  /** The time of day, for the name of the backup. */
  now: () => number;
  log: (line: string) => void;
}

export interface BuiltPage {
  url: string;
  bytes: Uint8Array;
}

export function readPages(root: string): BuiltPage[] {
  return LIVE_PAGES.map(({ url, file }) => ({
    url,
    bytes: readFileSync(path.join(root, "dist", file)),
  }));
}

/** Waits until the live pages are the built ones; gives those that are not. */
export async function waitForLive(
  pages: BuiltPage[],
  tools: LiveTools,
): Promise<string[]> {
  const now = tools.monotonicNow;
  const end = now() + LIVE_LIMIT_MS;
  // The last round starts here, off the interval, so that the end of the 5
  // minutes is not left unused.
  const lastStart = end - LAST_ROUND_MS;
  let different = pages.map(({ url }) => url);
  for (;;) {
    const started = now();
    const timeout = Math.floor(Math.min(REQUEST_LIMIT_MS, end - started));
    if (timeout < 1) return different;
    const equal = await Promise.all(
      pages.map(async ({ url, bytes }) => {
        try {
          const live = await tools.fetchPage(`${SITE_URL}${url}`, timeout);
          return (
            live !== null && now() <= end && Buffer.from(live).equals(bytes)
          );
        } catch {
          return false;
        }
      }),
    );
    different = pages
      .filter((_, index) => !equal[index])
      .map(({ url }) => url);
    // The interval runs from start to start, so a slow round is not followed
    // by a wait.
    const current = now();
    if (!different.length || started >= lastStart || current >= end)
      return different;
    const next = Math.min(lastStart, started + LIVE_INTERVAL_MS);
    if (next > current) await tools.wait(next - current);
  }
}

function readVersion(root: string): string {
  const parsed: unknown = JSON.parse(
    readFileSync(path.join(root, "package.json"), "utf8"),
  );
  const version = isRecord(parsed) ? parsed.version : undefined;
  // The version becomes part of a file name.
  if (typeof version !== "string" || !/^[\w.+-]+$/.test(version))
    throw Error("package.json has no usable version.");
  return version;
}

/** Other sessions use this checkout and the same installed packages. */
function assertNotMoved(head: string, tools: ReleaseTools, step: string): void {
  const state = tools.readState();
  const packages = tools.packageProblems();
  const problems = [
    branchProblem(state),
    changedProblem(state),
    state.head === head
      ? null
      : `HEAD moved from ${short(head)} to ${short(state.head)}`,
    packages.length ? listNames(packages) : null,
  ].filter((problem) => problem !== null);
  if (problems.length)
    throw Error(`The repository changed during ${step}: ${problems.join("; ")}`);
}

/** One hash for the names and bytes in dist, which git status does not show. */
function buildFingerprint(root: string): string {
  const dist = path.join(root, "dist");
  const hash = createHash("sha256");
  const visit = (folder: string): void => {
    for (const name of readdirSync(folder).sort()) {
      const file = path.join(folder, name);
      const relative = path.relative(dist, file);
      const stat = lstatSync(file);
      if (stat.isDirectory()) visit(file);
      else if (stat.isFile())
        hash
          .update(`${relative}\0`)
          .update(createHash("sha256").update(readFileSync(file)).digest());
      else throw Error(`dist/${relative} is not a normal file.`);
    }
  };
  visit(dist);
  return hash.digest("hex");
}

async function exportDatabase(
  version: string,
  source: string,
  tools: ReleaseTools,
): Promise<string> {
  const { DEFAULT_OUT, dateStamp, prepareOut } = await import("./accounts");
  const backupFolder = tools.backupFolder ?? DEFAULT_OUT;
  prepareOut(backupFolder);
  const now = tools.now();
  const date = new Date(now);
  const clock = [date.getHours(), date.getMinutes()]
    .map((value) => String(value).padStart(2, "0"))
    .join("");
  const file = path.join(
    backupFolder,
    `class-db-${dateStamp(now)}-${clock}-before-${version}.sql`,
  );
  if (existsSync(file)) throw Error(`The backup ${file} already exists.`);
  // The export gets its final name only when it is complete, so a release that
  // is killed leaves nothing that looks like a backup.
  const staging = mkdtempSync(path.join(backupFolder, ".incomplete-export-"));
  const staged = path.join(staging, path.basename(file));
  try {
    // wrangler writes into this file: it is private before it has content.
    writeFileSync(staged, "", { flag: "wx", mode: 0o600 });
    tools.run(
      "npx",
      [
        "wrangler",
        "d1",
        "export",
        PROJECT,
        "--remote",
        "--skip-confirmation",
        "--output",
        staged,
      ],
      // Quiet: wrangler prints a link that downloads the export without a login.
      {
        cwd: source,
        env: { WRANGLER_WRITE_LOGS: "false" },
        umask: 0o077,
        quiet: true,
      },
    );
    if (statSync(staged).size === 0)
      throw Error("The export of the class database is empty.");
    // Unlike a rename, a link fails when the name exists by now.
    linkSync(staged, file);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
  return file;
}

async function deploy(head: string, tools: ReleaseTools): Promise<number> {
  let staging: string | null = null;
  let started = false;
  try {
    // The real path: tools that follow the link of the temporary folder on a
    // Mac would see two names for one folder.
    staging = realpathSync(mkdtempSync(path.join(tmpdir(), "release-")));
    const source = path.join(staging, "source");
    mkdirSync(source);
    tools.stageSource(head, source);
    tools.run("npm", ["run", "build"], { cwd: source });
    assertNotMoved(head, tools, "the build");
    const fingerprint = buildFingerprint(source);
    const pages = readPages(source);
    const version = readVersion(source);
    const bundle = /assets\/main-[^"'\s]+\.js/.exec(
      Buffer.from(pages[0].bytes).toString("utf8"),
    )?.[0];
    if (bundle === undefined)
      throw Error("dist/index.html does not name the main bundle.");
    const backup = await exportDatabase(version, source, tools);
    tools.log(`✓ Backup: ${backup}`);
    if (buildFingerprint(source) !== fingerprint)
      throw Error("dist changed during the export.");
    assertNotMoved(head, tools, "the export");
    started = true;
    tools.run(
      "npx",
      [
        "wrangler",
        "pages",
        "deploy",
        "dist",
        "--project-name",
        PROJECT,
        "--branch",
        "main",
        "--commit-hash",
        head,
      ],
      // wrangler also takes functions/ and wrangler.toml from this folder.
      { cwd: source },
    );
    tools.log("Deployed. Comparing the live pages with the build, at most 5 minutes.");
    const different = await waitForLive(pages, tools);
    if (different.length)
      throw Error(
        `After 5 minutes these live pages are not the build: ${different.join(", ")}`,
      );
    tools.log("✓ The live pages are the build.");
    tools.log(`Version: ${version}`);
    tools.log(`Commit: ${head}`);
    tools.log(`Main bundle: ${bundle}`);
    tools.log(`Backup: ${backup}`);
    return 0;
  } catch (error) {
    tools.log(`✗ ${messageOf(error)}`);
    tools.log(started ? wayBack(head) : "Stopped. Nothing was deployed.");
    return 1;
  } finally {
    if (staging !== null)
      try {
        rmSync(staging, { recursive: true, force: true });
      } catch (error) {
        // The result of the deployment stands without this.
        tools.log(`Could not remove ${staging}: ${messageOf(error)}`);
      }
  }
}

/** Gives the exit code. */
export async function release(
  argv: string[],
  tools: ReleaseTools,
): Promise<number> {
  const wantsDeploy = argv.length === 1 && argv[0] === "--deploy";
  if (argv.length && !wantsDeploy) {
    tools.log(USAGE);
    return 1;
  }
  const facts = tools.readFacts();
  const checks = evaluate(facts);
  for (const check of checks) tools.log(checkLine(check));
  if (!facts.state.ok || checks.some((check) => !check.ok)) {
    tools.log("Refused. Nothing was deployed.");
    return 1;
  }
  if (wantsDeploy) return deploy(facts.state.value.head, tools);
  tools.log("All checks passed. Nothing was deployed.");
  tools.log("To deploy: npm run release -- --deploy");
  return 0;
}

function runCommand(
  command: string,
  args: string[],
  options: RunOptions = {},
): void {
  const output = options.quiet ? "ignore" : "inherit";
  // The command inherits the umask of this process.
  const before =
    options.umask === undefined ? undefined : process.umask(options.umask);
  try {
    execFileSync(command, args, {
      cwd: options.cwd ?? REPO_ROOT,
      stdio: ["ignore", output, output],
      env: { ...process.env, ...options.env },
    });
  } catch (error) {
    const status = (error as { status?: number | null }).status;
    const code = typeof status === "number" ? ` (exit code ${status})` : "";
    const hint =
      command === "npx" ? " Check `npx wrangler login` and the network." : "";
    throw Error(
      `${[command, ...args.slice(0, 3)].join(" ")} failed${code}.${hint}`,
    );
  } finally {
    if (before !== undefined) process.umask(before);
  }
}

export async function fetchPage(
  url: string,
  timeoutMs: number,
): Promise<Uint8Array | null> {
  const response = await fetch(url, {
    cache: "no-store",
    headers: { "cache-control": "no-cache" },
    // Also ends a body that stops halfway.
    signal: AbortSignal.timeout(timeoutMs),
  });
  return response.status === 200
    ? new Uint8Array(await response.arrayBuffer())
    : null;
}

async function main(): Promise<void> {
  try {
    process.exitCode = await release(process.argv.slice(2), {
      backupFolder: null,
      readFacts: () => collectFacts(REPO_ROOT),
      readState: () => readState(REPO_ROOT),
      packageProblems: () => packageProblems(readPackages(REPO_ROOT)),
      stageSource: (commit, destination) =>
        stageSource(REPO_ROOT, commit, destination),
      run: runCommand,
      fetchPage,
      wait: async (ms) => {
        await sleep(ms);
      },
      now: Date.now,
      monotonicNow: () => performance.now(),
      log: console.log,
    });
  } catch (error) {
    console.error(`release: ${messageOf(error)}`);
    process.exitCode = 1;
  }
}

const invoked = process.argv[1];
if (
  invoked !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(invoked)).href
) {
  void main();
}
