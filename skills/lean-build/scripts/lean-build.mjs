import * as Schema from "effect/Schema";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import { orphansIn, trackProcesses } from "./process-tracker.mjs";

const decodeEvent = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Any));

const factsLimit = 9000;
const diffLimit = 90_000;
const failureLimit = 7000;
const maxCheckRepairs = 3;
const storageLimitMib = 8192;
const outputGraceMs = 10_000;
const superviseScript = path.join(import.meta.dirname, "../../cleanup/scripts/skill-scratch");
const guardScript = path.join(import.meta.dirname, "guard-shared-tmp.mjs");

const thrift = `Every request you make rereads this whole conversation, so make few requests and keep what they return small.
- Do several things per request. Read every range you need with one Bash call (sed -n over several files), and make independent edits together.
- Search for names first, then read only the ranges that matter. Don't print whole large files, logs or lockfiles.
- Run only the narrowest test that covers your change, with its output cut to the failures. The full checks, including lint and types, run by themselves after you finish and any failure comes back to you, so don't run them. Commands stop after 3 minutes.
- Delete only files you created in this session. Put scratch files in $TMPDIR, which is yours alone.
- Don't commit, stash or run anything else that changes git's own data, and don't push, open pull requests, start other agents or contact anyone.`;

const rules = `You are the implementer. Edit this checkout directly. ${thrift}
Follow the repository's AGENTS.md. Meet the whole brief, including failure cases, ordering between related records and existing behaviour that must stay. Add or extend the tests that would have caught the problem. Refactor what you touch only when it makes the change simpler.
When it works, read your whole diff once and cut what the brief doesn't need: spare layers, options, duplicated code, leftovers and tests that would never catch a real fault.
Finish with a short plain summary: what changed, what you decided, and anything in the brief you could not do or verify.`;

const isInside = (folder, parent) => folder === parent || folder.startsWith(`${parent}/`);

/** Every Claude Code session on the machine keeps files under /tmp, so sessions here may not name it in a command. A checkout there would be unusable. */
export function refuseSharedFolder(folder) {
  if (["/tmp", "/private/tmp"].some((shared) => isInside(folder, shared))) throw new Error(`Move ${folder} out of /tmp, which Claude Code sessions share.`);
}

const quote = (text) => `'${text.replaceAll("'", String.raw`'\''`)}'`;

const clip = (text, limit) => (text.length <= limit ? text : `${text.slice(0, limit / 3)}\n[... ${text.length - limit} characters cut ...]\n${text.slice(-(limit * 2) / 3)}`);

const git = (repo, args, env = {}) => {
  const result = spawnSync("git", ["--no-optional-locks", "-C", repo, ...args], { encoding: "utf8", maxBuffer: 256_000_000, env: { ...process.env, ...env } });
  if (result.status !== 0) throw new Error(`git ${args[0]} failed: ${result.stderr.trim()}`);
  return result.stdout;
};

const running = new Set();
let stopping = false;

/**
 * Runs one process under skill-scratch, which gives it a private temporary folder, stops what it started however it ends
 * and then deletes that folder. `leftover` says that something it started may still run, and then `code` isn't 0.
 */
function run(command, args, { cwd, env = process.env, input = "", timeoutMs, onOutput }) {
  return new Promise((resolve, reject) => {
    if (stopping) throw new Error("The command was stopped.");
    const tracker = trackProcesses();
    const child = spawn("python3", [superviseScript, "run", "--max-mib", String(storageLimitMib), "--", command, ...args], { cwd, env: { ...env, ...tracker.environment }, stdio: ["pipe", "pipe", "pipe"] });
    // Look before stopping, while each process still has its parent.
    const stop = () => {
      tracker.look();
      child.kill("SIGTERM");
    };
    running.add(stop);
    let timedOut = false;
    let broken;
    let leftover = false;
    let grace;
    const timer = setTimeout(() => {
      timedOut = true;
      stop();
    }, timeoutMs);
    const pass = (stream) => (chunk) => {
      try {
        onOutput(chunk, stream, stop);
      } catch (error) {
        broken ??= error;
        stop();
      }
    };
    const finish = () => {
      clearTimeout(timer);
      clearTimeout(grace);
      running.delete(stop);
    };
    child.on("spawn", () => tracker.follow(child.pid));
    child.stdout.on("data", pass("stdout"));
    child.stderr.on("data", pass("stderr"));
    // A process that exits without reading its input is judged by its exit and output instead.
    child.stdin.on("error", () => undefined);
    child.on("error", (error) => {
      finish();
      reject(error);
    });
    // A detached child can hold the output open, and "close" waits for that. So stop what is left as soon as the job exits,
    // and stop listening if something that can't be found still holds it.
    child.on("exit", () => {
      clearTimeout(timer);
      leftover = !tracker.end();
      grace = setTimeout(() => {
        leftover = true;
        child.stdout.destroy();
        child.stderr.destroy();
      }, outputGraceMs);
    });
    child.on("close", (code) => {
      finish();
      if (broken) reject(broken);
      else resolve({ code: leftover ? 1 : code, timedOut, leftover });
    });
    child.stdin.end(input);
  });
}

/** Finds what the brief names, without a model: matching files and where each name appears. */
export function gatherFacts(repo, brief) {
  const names = [...new Set([...brief.matchAll(/`([^`\n]{3,120})`/gu)].map((match) => match[1].trim()))];
  const tracked = git(repo, ["ls-files"]).split("\n").filter((file) => fs.statSync(path.join(repo, file), { throwIfNoEntry: false })?.isFile());
  const files = names.flatMap((name) => tracked.filter((file) => file === name || (name.includes(".") && file.endsWith(`/${name}`))));
  const mentions = names
    .filter((name) => /^[\w$.-]+$/u.test(name) && !name.includes("/"))
    .map((name) => {
      const lines = spawnSync("git", ["-C", repo, "grep", "-nFw", "-e", name], { encoding: "utf8", maxBuffer: 64_000_000 }).stdout.split("\n").filter(Boolean);
      return lines.length === 0 ? undefined : `${name} (${lines.length} lines):\n${lines.slice(0, 12).map((line) => `  ${line.slice(0, 170)}`).join("\n")}`;
    })
    .filter(Boolean);
  const size = (file) => fs.readFileSync(path.join(repo, file), "utf8").split("\n").length;
  return clip(["Files the brief names:", ...[...new Set(files)].map((file) => `  ${file} (${size(file)} lines)`), "\nWhere the named identifiers appear:", ...mentions].join("\n"), factsLimit);
}

/** Adds up what one session used. Claude Code repeats a message's usage on every block it streams, so count each message once. */
export function usageOf(events) {
  const messages = new Map();
  for (const event of events) if (event.type === "assistant" && event.message?.usage) messages.set(event.message.id, event.message.usage);
  const total = { requests: messages.size, peakContext: 0, read: 0, written: 0, fresh: 0 };
  for (const usage of messages.values()) {
    const read = usage.cache_read_input_tokens ?? 0;
    const written = usage.cache_creation_input_tokens ?? 0;
    const fresh = usage.input_tokens ?? 0;
    total.read += read;
    total.written += written;
    total.fresh += fresh;
    total.peakContext = Math.max(total.peakContext, read + written + fresh);
  }
  return total;
}

// Claude Code's sandbox lets every session write to these by default.
const sharedFolders = ["/tmp/claude", "/private/tmp/claude", path.join(os.homedir(), ".npm/_logs"), path.join(os.homedir(), ".claude/debug")];

/**
 * The limits every session runs under. The user's own settings still load, because they can carry required security hooks,
 * so write access that those settings grant remains.
 */
export function sessionSettings({ repo, scratchRoot, gitFolder, outsideMark }) {
  return {
    disableAllHooks: false,
    // The sandbox always lets commands write to the temporary folder that sessions share. This hook refuses commands that
    // name it. It stops mistakes, not an attacker.
    hooks: { PreToolUse: [{ matcher: "Bash", hooks: [{ type: "command", command: `${quote(process.execPath)} ${quote(guardScript)}`, onFailure: "block" }] }] },
    // A worktree's git folder holds every other worktree's branches and stashes too, and its .git file says where that folder is.
    permissions: { blockWritesOutsideWorkingDirectories: true, deny: [`Edit(/${gitFolder}/**)`, `Edit(/${repo}/.git)`] },
    sandbox: { enabled: true, failIfUnavailable: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false,
      filesystem: { disabled: false, allowWrite: [scratchRoot], denyWrite: [gitFolder, path.join(repo, ".git"), outsideMark, ...sharedFolders] } },
  };
}

async function runSession({ repo, out, label, prompt, model, effort, budget, timeoutMs }) {
  // Sessions run shell commands unattended. Each gets a temporary folder of its own inside this one.
  const scratchRoot = path.join(out, `${label}-tmp`);
  fs.mkdirSync(scratchRoot, { mode: 0o700 });
  // Claude Code runs this file before each command. It sets TMPDIR again, because the sandbox resets it to the shared folder.
  // It also stops a command that isn't sandboxed, such as one in the user's `excludedCommands`: only the sandbox prevents writing the mark.
  const prelude = path.join(out, `${label}-env.sh`);
  const outsideMark = path.join(out, `${label}-outside-sandbox`);
  fs.writeFileSync(prelude, `if (: > ${quote(outsideMark)}) 2>/dev/null; then echo "Refused: this command would run outside the sandbox." >&2; exit 126; fi
export TMPDIR="$SKILL_SCRATCH" CLAUDE_TMPDIR="$SKILL_SCRATCH" CLAUDE_CODE_TMPDIR="$SKILL_SCRATCH" TMPPREFIX="$SKILL_SCRATCH/zsh" npm_config_logs_dir="$SKILL_SCRATCH/npm-logs"
`);
  const settings = path.join(out, `${label}-settings.json`);
  const gitFolder = git(repo, ["rev-parse", "--path-format=absolute", "--git-common-dir"]).trim();
  fs.writeFileSync(settings, JSON.stringify(sessionSettings({ repo, scratchRoot, gitFolder, outsideMark })));
  const args = ["-p", "--model", model, "--effort", effort, "--output-format", "stream-json", "--verbose",
    "--strict-mcp-config", "--disable-slash-commands", "--no-chrome", "--permission-mode", "dontAsk",
    "--append-system-prompt", rules, "--max-budget-usd", budget.toFixed(2), "--settings", settings, "--add-dir", scratchRoot,
    // Bash isn't allowed by name: the sandbox approves what runs inside it, and anything else is refused.
    "--tools", "Bash,Read,Edit,Write", "--allowedTools", `Read,Edit(/${repo}/**),Edit(/${scratchRoot}/**)`];
  const env = { ...process.env, CLAUDE_ENV_FILE: prelude, SKILL_SCRATCH_ROOT: scratchRoot,
    // Use the subscription, never a key that happens to be set, and the effort given above.
    ANTHROPIC_API_KEY: undefined, ANTHROPIC_AUTH_TOKEN: undefined, CLAUDE_CODE_EFFORT_LEVEL: undefined,
    // Claude Code lets sessions write the notes that later sessions load, even outside the folders they may change.
    CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1",
    // The 5-minute cache is cheaper to write than the default 1-hour one, but a longer pause means paying for the whole
    // conversation again. So stop any command after 3 minutes and allow none in the background, whose late notices would also replace the summary.
    CLAUDE_CODE_PROMPT_CACHE_TTL: "5m", BASH_MAX_TIMEOUT_MS: "180000", CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: "1" };
  const log = path.join(out, `${label}.jsonl`);
  const events = [];
  let unread = "";
  let stderr = "";
  let paidKey = false;
  const started = Date.now();
  const { code, timedOut, leftover } = await run("claude", args, { cwd: repo, env, input: prompt, timeoutMs, onOutput: (chunk, stream, stop) => {
    if (stream === "stderr") {
      stderr += chunk;
      return;
    }
    fs.appendFileSync(log, chunk);
    const lines = (unread + chunk).split("\n");
    unread = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("{")) continue;
      const event = decodeEvent(line);
      if (event._tag === "None") continue;
      events.push(event.value);
      if (event.value.subtype === "init" && (event.value.apiKeySource ?? "none") !== "none") {
        paidKey = true;
        stop();
      }
    }
  } });
  const result = events.findLast((event) => event.type === "result");
  const finished = result?.subtype === "success" && !result.is_error;
  const ok = finished && !timedOut && !paidKey && code === 0;
  const reason = ok ? null
    : paidKey ? "Claude Code would have used an API key instead of the subscription"
    : timedOut ? "it hit the time limit"
    : leftover ? "it may have left a process running"
    : finished ? `it could not be cleaned up: ${clip(stderr.trim(), 600)}`
    : result ? result.subtype
    : `it ended without a result: ${clip(stderr.trim(), 600)}`;
  return { label, ok, reason, text: result?.result ?? "",
    usd: result?.total_cost_usd ?? null, seconds: Math.round((Date.now() - started) / 1000), models: Object.keys(result?.modelUsage ?? {}), ...usageOf(events) };
}

async function runCheck({ repo, out, command, index, timeoutMs }) {
  const started = Date.now();
  let output = "";
  // Checks keep the usual temporary folder, where a project can hold caches and queues that its checks share.
  const temporary = process.env.TMPDIR === undefined ? ["-u", "TMPDIR"] : [`TMPDIR=${process.env.TMPDIR}`];
  const { code, timedOut, leftover } = await run("env", [...temporary, "bash", "-e", "-o", "pipefail", "-c", command], { cwd: repo, timeoutMs, onOutput: (chunk) => { output += chunk; } });
  if (timedOut) output += "\nerror: this check hit the time limit and was stopped\n";
  if (leftover) output += "\nerror: this check may have left a process running, so it can't pass\n";
  fs.writeFileSync(path.join(out, `check-${index}.log`), output);
  return { command, passed: code === 0 && !timedOut && !stopping, timedOut, seconds: Math.round((Date.now() - started) / 1000), output };
}

/** The part of a failed check worth paying to read: the lines around each error, then the end. */
export function failureText(output) {
  const lines = output.replace(/\u001B\[[\d;]*m/gu, "").split("\n");
  const keep = new Set();
  for (const [index, line] of lines.entries()) if (/\b(\w*error|fail(ed|ure)?|expected|received)\b|[✗✘✖]/iu.test(line)) for (let near = index - 3; near <= index + 8; near += 1) keep.add(near);
  for (let index = lines.length - 15; index < lines.length; index += 1) keep.add(index);
  return clip([...keep].filter((index) => index >= 0 && index < lines.length).sort((a, b) => a - b).map((index) => lines[index]).join("\n"), failureLimit);
}

/** Diffs the checkout against its base with new files included, using a copy of the index so the user's own stays as it was. */
function diffOf({ repo, base, out }, ...options) {
  const index = path.join(out, "index");
  const own = path.resolve(repo, git(repo, ["rev-parse", "--git-path", "index"]).trim());
  if (fs.existsSync(own)) {
    fs.copyFileSync(own, index);
    // Git rechecks files changed since the index was written. A newer time on the copy would hide a quick edit of the same length.
    const written = Math.floor(fs.statSync(own).mtimeMs / 1000);
    fs.utimesSync(index, written, written);
  }
  git(repo, ["add", "-A", "--intent-to-add"], { GIT_INDEX_FILE: index });
  const diff = git(repo, ["diff", "--no-ext-diff", "--no-textconv", "--no-color", ...options, base], { GIT_INDEX_FILE: index });
  fs.rmSync(index);
  return diff;
}

/** The change as it is now. A diff can't show edits inside a submodule, so those can't be checked or reviewed. */
function snapshot(change) {
  if (/^[12u] \S+ S.(?:M.|.U)/mu.test(git(change.repo, ["status", "--porcelain=v2", "--ignore-submodules=none"]))) throw new Error("A submodule has uncommitted changes, which the diff can't show. They were there before, or a session or check made them. Clean the submodule, or change it in its own checkout.");
  return diffOf(change, "--binary");
}

/** Runs every check at once and returns the results, which count only if nothing changed the checkout meanwhile. */
async function runChecks({ checks, change, timeoutMs }) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const before = snapshot(change);
    const settled = await Promise.allSettled(checks.map((command, index) => runCheck({ ...change, command, index, timeoutMs })));
    const broken = settled.find(({ status }) => status === "rejected");
    if (broken) throw broken.reason;
    if (snapshot(change) === before) return settled.map(({ value }) => value);
  }
  throw new Error("The checkout kept changing while the checks ran, so they prove nothing about the final code. Use checks that don't edit files.");
}

/** Builds the brief's change, or with `findings` fixes the change already in the checkout, until its checks pass. */
export async function leanBuild({ repo: folder, briefFile, findings, base, checks, out, model, effort, maxUsd, timeoutMs }) {
  const repo = git(folder, ["rev-parse", "--show-toplevel"]).trim();
  if (checks.length === 0 || checks.some((check) => !check.trim())) throw new Error("Give at least one check, and no empty ones.");
  if (findings !== undefined && !findings.trim()) throw new Error("The findings file is empty.");
  if (isInside(out, repo)) throw new Error("Put the output folder outside the checkout, or its logs become part of the change.");
  fs.mkdirSync(out, { recursive: true });
  if (fs.readdirSync(out).length > 0) throw new Error(`Use a new output folder. ${out} holds another run's results.`);
  if (findings === undefined && git(repo, ["status", "--porcelain", "--untracked-files=all"]).trim()) throw new Error("Commit or stash the checkout's changes first, so the diff holds only this change.");
  const brief = fs.readFileSync(briefFile, "utf8");
  const lock = path.resolve(repo, git(repo, ["rev-parse", "--git-path", "lean-build.lock"]).trim());
  try {
    fs.writeFileSync(lock, `${process.pid}\n`, { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new Error(`Another lean-build is using this checkout. If process ${fs.readFileSync(lock, "utf8").trim()} is gone, delete ${lock}.`, { cause: error });
  }
  const save = (report) => fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2));
  const change = { repo, base, out };
  const began = Date.now();
  const ignoredFiles = () => git(repo, ["ls-files", "--others", "--ignored", "--exclude-standard", "--directory"]).split("\n").filter(Boolean);
  const ignoredBefore = new Set(ignoredFiles());
  const newIgnored = new Set();
  const sessions = [];
  // A session that was cut off may not have reported its cost.
  const spent = () => sessions.reduce((sum, session) => sum + (session.usd ?? 0), 0);
  const session = async (options) => {
    const budget = maxUsd - spent();
    if (budget < 0.2) throw new Error(`The $${maxUsd} spending limit is used up.`);
    const done = await runSession({ repo, out, model, effort, timeoutMs, budget, ...options, label: `${sessions.length + 1}-${options.label}` });
    sessions.push(done);
    for (const file of ignoredFiles()) if (!ignoredBefore.has(file)) newIgnored.add(file);
    if (!done.ok) throw new Error(`${done.label} stopped: ${done.reason}${done.usd === null ? ". Its cost is unknown and not in the total." : ""}`);
    return done;
  };
  // Fixes start fresh too. Reopening the builder's session after the checks means paying for its whole conversation again.
  const fix = (label, work, options = {}) => session({ ...options, label, prompt: `# Brief\n${brief}\n\n# Current diff\n${clip(diffOf(change), diffLimit)}\n\n${work}` });
  const start = async () => {
    if (findings !== undefined) return fix("fix", `# Review findings to fix\n${findings}\n\nCheck each finding against the code. Fix the real ones with the smallest change that settles them, and test each fix. In your summary, answer every finding: fixed or rejected, with the evidence.`);
    const facts = gatherFacts(repo, brief);
    fs.writeFileSync(path.join(out, "facts.md"), facts);
    const before = diffOf(change, "--binary");
    const built = await session({ label: "build", prompt: `# Brief\n${brief}\n\n# Facts found by searching (a starting point, not a limit)\n${facts}` });
    if (diffOf(change, "--binary") === before) throw new Error("The session changed nothing.");
    return built;
  };
  let checkResults = [];
  let passed = false;
  let stopped;
  let summary = "";
  let changed = "";
  const diffFile = path.join(out, "change.diff");
  try {
    save({ status: "running" });
    // Refuses a submodule that is already changed before paying for a session.
    snapshot(change);
    summary = (await start()).text;
    for (let repairs = 0; !passed; repairs += 1) {
      checkResults = [];
      checkResults = await runChecks({ checks, change, timeoutMs });
      const failed = checkResults.filter((check) => !check.passed);
      passed = failed.length === 0;
      if (passed) break;
      if (repairs === maxCheckRepairs) throw new Error(`Checks still fail after ${maxCheckRepairs} repairs.`);
      const repair = await fix("repair", `# Checks that failed\n${failed.map((check) => `$ ${check.command}\n${failureText(check.output)}`).join("\n\n")}\n\nThe change is built, and only these checks are left. Fix their cause and don't weaken a check. If a failure comes from the machine and not this change, say so and change nothing. Summarize only what you fixed.`,
        // AGENTS.md gives a problem that two fixes at medium didn't solve one attempt at high.
        repairs === maxCheckRepairs - 1 ? { effort: "high" } : {});
      summary += `\n\n${repair.text}`;
    }
  } catch (error) {
    stopped = error.message;
  }
  try {
    fs.writeFileSync(diffFile, diffOf(change));
    changed = diffOf(change, "--stat=160").trim();
  } catch (error) {
    passed = false;
    stopped ??= error.message;
  }
  if (stopping) {
    passed = false;
    stopped = "The command was stopped. The checkout may hold a partial change.";
  }
  try {
    const orphans = orphansIn([repo, out], began).map(({ pid, text }) => `${pid} (${clip(text, 90)})`);
    if (orphans.length > 0) throw new Error(`These processes started during the run and may still change the checkout. Stop them if they aren't yours: ${orphans.join(", ")}`);
  } catch (error) {
    passed = false;
    stopped = stopped ? `${stopped} ${error.message}` : error.message;
  }
  const report = {
    status: passed ? "checks pass" : checkResults.some((check) => !check.passed) && !stopping ? "checks failing" : "stopped",
    stopped, summary, usd: Number(spent().toFixed(2)), usdIsComplete: sessions.every((done) => done.usd !== null),
    checks: checkResults.map(({ output, ...check }) => check),
    sessions: sessions.map(({ text, ...rest }) => rest),
    changed, diffFile,
    // The checks may need these, but git ignores them, so the change won't carry them.
    newIgnoredFiles: [...newIgnored].slice(0, 50),
  };
  save(report);
  fs.rmSync(lock);
  return report;
}

const help = `lean-build --brief FILE --out DIR --check 'COMMAND' [--check ...] [--findings FILE]
           [--repo DIR] [--base REF] [--model ID] [--effort medium|high] [--max-usd 8] [--timeout-minutes 30]
Builds one agreed change in a short Claude session, runs your checks and sends failures to a fresh one. Leaves the change uncommitted.
--findings fixes the review findings in FILE in the change already in the checkout, instead of building.
--timeout-minutes applies to each session and each check. --max-usd covers every session in the run.
Checks run in bash with -e and pipefail, all at once and outside the sandbox. They must not edit the checkout.
SIGTERM or Ctrl-C stops everything the run started, and a run can't pass while a process it may have started still works in the checkout or DIR.
It can miss one that detached itself and works elsewhere. After SIGKILL, a session or check can keep running.`;

const positive = (name, text, most) => {
  const value = Number(text);
  if (!(value > 0 && value <= most)) throw new Error(`--${name} needs a number above 0 and up to ${most}.`);
  return value;
};

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    repo: { type: "string", default: process.cwd() }, brief: { type: "string" }, base: { type: "string", default: "HEAD" }, check: { type: "string", multiple: true, default: [] }, out: { type: "string" },
    model: { type: "string", default: "claude-opus-5-6" }, effort: { type: "string", default: "medium" }, "max-usd": { type: "string", default: "8" }, findings: { type: "string" }, "timeout-minutes": { type: "string", default: "30" }, help: { type: "boolean" } } });
  if (values.help || !values.brief || !values.out || values.check.length === 0) {
    console.log(help);
    process.exitCode = values.help ? 0 : 2;
  } else {
    // skill-scratch stops each job's processes when it gets the signal. The run then ends by itself and reports that it was stopped.
    for (const name of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(name, () => {
      stopping = true;
      for (const stop of running) stop();
    });
    if (!["medium", "high"].includes(values.effort)) throw new Error("--effort is medium or high.");
    const repo = fs.realpathSync(values.repo);
    fs.mkdirSync(values.out, { recursive: true });
    const out = fs.realpathSync(values.out);
    refuseSharedFolder(repo);
    refuseSharedFolder(out);
    const report = await leanBuild({ repo, briefFile: values.brief, findings: values.findings === undefined ? undefined : fs.readFileSync(values.findings, "utf8"), base: git(repo, ["rev-parse", values.base]).trim(), checks: values.check, out, model: values.model, effort: values.effort,
      maxUsd: positive("max-usd", values["max-usd"], 1000), timeoutMs: positive("timeout-minutes", values["timeout-minutes"], 1440) * 60_000 });
    console.log(JSON.stringify(report, null, 1));
    process.exitCode = report.status === "checks pass" ? 0 : 1;
  }
}
