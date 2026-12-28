import * as Schema from "effect/Schema";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const decodeJson = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Any));

const factsLimit = 9000;
const diffLimit = 90_000;
const failureLimit = 7000;
const maxCheckRepairs = 3;
const killAfterMs = 5000;

const thrift = `Every request you make rereads this whole conversation, so make few requests and keep what they return small.
- Do several things per request. Read every range you need with one Bash call (sed -n over several files), and make independent edits together.
- Search for names first, then read only the ranges that matter. Don't print whole large files, logs or lockfiles.
- Run only the narrowest test that covers your change, with its output cut to the failures. The full checks, including lint and types, run by themselves after you finish and any failure comes back to you, so don't run them. Commands stop after 3 minutes.
- Delete only files you created in this session. Put scratch files in $TMPDIR, which is yours alone.
- Don't commit, push, open pull requests, start other agents or contact anyone.`;

const rules = `You are the implementer. Edit this checkout directly. ${thrift}
Follow the repository's AGENTS.md. Meet the whole brief, including failure cases, ordering between related records and existing behaviour that must stay. Add or extend the tests that would have caught the problem. Refactor what you touch only when it makes the change simpler.
When it works, read your whole diff once and cut what the brief doesn't need: spare layers, options, duplicated code, leftovers and tests that would never catch a real fault.
Finish with a short plain summary: what changed, what you decided, and anything in the brief you could not do or verify.`;

const user = process.getuid?.() ?? 0;
/** Temporary folders every Claude Code session on the machine shares, and which its sandbox always lets commands write to. */
const sharedFolders = ["/tmp", "/private/tmp"].flatMap((temporary) => [`${temporary}/claude`, `${temporary}/claude-${user}`]);
const namesSharedFolder = new RegExp(String.raw`/tmp/+(claude(-${user})?(?![\w-])|\*)|\bclaude-${user}(?![\w-])`, "u");
const isInside = (folder, parent) => folder === parent || folder.startsWith(`${parent}/`);

/** Sessions may not name the shared folders in a command, so a checkout kept there would be unusable. */
export function refuseSharedFolder(folder) {
  if (sharedFolders.some((shared) => isInside(folder, shared))) throw new Error(`Move ${folder} out of the temporary folder that Claude Code sessions share.`);
}

const quote = (text) => `'${text.replaceAll("'", String.raw`'\''`)}'`;

const clip = (text, limit) => (text.length <= limit ? text : `${text.slice(0, limit / 3)}\n[... ${text.length - limit} characters cut ...]\n${text.slice(-(limit * 2) / 3)}`);

const git = (repo, args, env = {}) => {
  const result = spawnSync("git", ["-C", repo, ...args], { encoding: "utf8", maxBuffer: 256_000_000, env: { ...process.env, ...env } });
  if (result.status !== 0) throw new Error(`git ${args[0]} failed: ${result.stderr.trim()}`);
  return result.stdout;
};

const running = new Set();
let stopping = false;

/** Signals a process and everything it started. */
function signal(child, name) {
  try {
    process.kill(-child.pid, name);
  } catch (error) {
    // The group has already ended. macOS reports that as EPERM while its last process is being cleared away.
    if (error.code !== "ESRCH" && error.code !== "EPERM") throw error;
  }
}

/** Runs one process in a group of its own, and stops the whole group at the time limit. */
function run(command, args, { cwd, env, input = "", timeoutMs, onOutput }) {
  return new Promise((resolve, reject) => {
    if (stopping) throw new Error("The command was stopped.");
    const child = spawn(command, args, { cwd, env, stdio: ["pipe", "pipe", "pipe"], detached: true });
    running.add(child);
    let timedOut = false;
    let kill;
    const timer = setTimeout(() => {
      timedOut = true;
      signal(child, "SIGTERM");
      kill = setTimeout(() => {
        signal(child, "SIGKILL");
        // A process that left the group can still hold the output open.
        child.stdout.destroy();
        child.stderr.destroy();
      }, killAfterMs);
    }, timeoutMs);
    const finish = () => {
      clearTimeout(timer);
      clearTimeout(kill);
      running.delete(child);
    };
    child.stdout.on("data", (chunk) => onOutput(chunk, "stdout"));
    child.stderr.on("data", (chunk) => onOutput(chunk, "stderr"));
    // A process that exits without reading its input is judged by its exit and output instead.
    child.stdin.on("error", () => undefined);
    child.on("error", (error) => {
      finish();
      reject(error);
    });
    child.on("close", (code) => {
      finish();
      resolve({ code, timedOut });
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

/** The limits every session runs under. The user's own settings still load as well, because they can carry required security hooks. */
export function sessionSettings(scratch) {
  return {
    // Claude Code needs the shared folder for its own bookkeeping, so the sandbox can't block it. Sessions get a private
    // TMPDIR instead, and this hook refuses any command that names the shared one. It stops mistakes, not an attacker.
    hooks: { PreToolUse: [{ matcher: "Bash", hooks: [{ type: "command", command: `${quote(process.execPath)} ${quote(import.meta.filename)} --guard` }] }] },
    sandbox: { enabled: true, failIfUnavailable: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false, filesystem: { allowWrite: [scratch] } },
  };
}

async function runSession({ repo, out, label, prompt, model, effort, budget, timeoutMs }) {
  // Sessions run shell commands unattended. Give each its own temporary folder, because the usual one is shared with
  // every other session on the machine, and let nothing outside it and the checkout be written.
  const scratch = fs.realpathSync(fs.mkdtempSync(path.join(out, `${label}-tmp-`)));
  // The sandbox resets TMPDIR to the shared folder. Claude Code runs this file before each command, after that reset.
  const prelude = path.join(out, `${label}-env.sh`);
  fs.writeFileSync(prelude, `export ${["TMPDIR", "CLAUDE_TMPDIR", "CLAUDE_CODE_TMPDIR"].map((name) => `${name}=${quote(scratch)}`).join(" ")} TMPPREFIX=${quote(`${scratch}/zsh`)}\n`);
  const settings = path.join(out, `${label}-settings.json`);
  fs.writeFileSync(settings, JSON.stringify(sessionSettings(scratch)));
  const args = ["-p", "--model", model, "--effort", effort, "--output-format", "stream-json", "--verbose",
    "--strict-mcp-config", "--disable-slash-commands", "--no-chrome", "--permission-mode", "dontAsk",
    "--append-system-prompt", rules, "--max-budget-usd", budget.toFixed(2), "--settings", settings,
    // The sandbox covers shell commands only, so limit the editing tools to the same folders.
    "--tools", "Bash,Read,Edit,Write", "--allowedTools", `Bash,Read,Edit(/${repo}/**),Edit(/${scratch}/**)`];
  const env = { ...process.env, CLAUDE_ENV_FILE: prelude,
    // Use the subscription, never an API key that happens to be set.
    ANTHROPIC_API_KEY: undefined,
    // The 5-minute cache is cheaper to write than the default 1-hour one, but a longer pause means paying for the whole
    // conversation again. So stop any command after 3 minutes and allow none in the background, whose late notices would also replace the summary.
    CLAUDE_CODE_PROMPT_CACHE_TTL: "5m", BASH_MAX_TIMEOUT_MS: "180000", CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: "1" };
  const log = path.join(out, `${label}.jsonl`);
  fs.writeFileSync(log, "");
  let stderr = "";
  const started = Date.now();
  const { timedOut } = await run("claude", args, { cwd: repo, env, input: prompt, timeoutMs, onOutput: (chunk, stream) => {
    if (stream === "stdout") fs.appendFileSync(log, chunk);
    else stderr += chunk;
  } });
  const events = fs.readFileSync(log, "utf8").split("\n").flatMap((line) => {
    try {
      return line.startsWith("{") ? [decodeJson(line)] : [];
    } catch {
      return []; // Stopping a session can cut its last line short.
    }
  });
  fs.rmSync(scratch, { recursive: true, force: true });
  const result = events.findLast((event) => event.type === "result");
  const reason = timedOut ? "it hit the time limit" : result ? result.subtype : `it ended without a result: ${clip(stderr.trim(), 600)}`;
  return { label, ok: !timedOut && result?.subtype === "success" && !result.is_error, reason, text: result?.result ?? "",
    usd: result?.total_cost_usd ?? null, seconds: Math.round((Date.now() - started) / 1000), models: Object.keys(result?.modelUsage ?? {}), ...usageOf(events) };
}

async function runCheck({ repo, out, command, index, timeoutMs }) {
  const started = Date.now();
  let output = "";
  const { code, timedOut } = await run("/bin/sh", ["-c", command], { cwd: repo, timeoutMs, onOutput: (chunk) => { output += chunk; } });
  if (timedOut) output += "\nerror: this check hit the time limit and was stopped, or left a process running\n";
  fs.writeFileSync(path.join(out, `check-${index}.log`), output);
  return { command, passed: code === 0 && !timedOut, timedOut, seconds: Math.round((Date.now() - started) / 1000), output };
}

/** The part of a failed check worth paying to read: the lines around each error, then the end. */
export function failureText(output) {
  const lines = output.replace(/\u001B\[[\d;]*m/gu, "").split("\n");
  const keep = new Set();
  for (const [index, line] of lines.entries()) if (/\b(error|fail(ed|ure)?|expected|received|✗|✘)\b|\(fail\)|error TS/iu.test(line)) for (let near = index - 3; near <= index + 8; near += 1) keep.add(near);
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
  const diff = git(repo, ["diff", ...options, base], { GIT_INDEX_FILE: index });
  fs.rmSync(index);
  return diff;
}

/** Builds the brief's change, or with `findings` fixes the change already in the checkout, until its checks pass. */
export async function leanBuild({ repo, briefFile, findings, base, checks, out, model, effort, maxUsd, timeoutMs }) {
  if (checks.length === 0 || checks.some((check) => !check.trim())) throw new Error("Give at least one check, and no empty ones.");
  if (isInside(out, repo)) throw new Error("Put the output folder outside the checkout, or its logs become part of the change.");
  fs.mkdirSync(out, { recursive: true });
  if (findings === undefined && git(repo, ["status", "--porcelain"]).trim()) throw new Error("Commit or stash the checkout's changes first, so the diff holds only this change.");
  const brief = fs.readFileSync(briefFile, "utf8");
  const change = { repo, base, out };
  const sessions = [];
  // A session that was cut off may not have reported its cost.
  const spent = () => sessions.reduce((sum, session) => sum + (session.usd ?? 0), 0);
  const session = async (options) => {
    const budget = maxUsd - spent();
    if (budget < 0.2) throw new Error(`The $${maxUsd} spending limit is used up.`);
    const done = await runSession({ repo, out, model, effort, timeoutMs, budget, ...options, label: `${sessions.length + 1}-${options.label}` });
    sessions.push(done);
    if (!done.ok) throw new Error(`${done.label} stopped: ${done.reason}${done.usd === null ? " Its cost is unknown and not in the total." : ""}`);
    return done;
  };
  // Fixes start fresh too. Reopening the builder's session after the checks means paying for its whole conversation again.
  const fix = (label, work) => session({ label, prompt: `# Brief\n${brief}\n\n# Current diff\n${clip(diffOf(change), diffLimit)}\n\n${work}` });
  const start = () => {
    if (findings !== undefined) return fix("fix", `# Review findings to fix\n${findings}\n\nCheck each finding against the code. Fix the real ones with the smallest change that settles them, and test each fix. In your summary, answer every finding: fixed or rejected, with the evidence.`);
    const facts = gatherFacts(repo, brief);
    fs.writeFileSync(path.join(out, "facts.md"), facts);
    return session({ label: "build", prompt: `# Brief\n${brief}\n\n# Facts found by searching (a starting point, not a limit)\n${facts}` });
  };
  let checkResults = [];
  let stopped;
  let summary = "";
  try {
    summary = (await start()).text;
    if (!diffOf(change).trim()) throw new Error("The session changed nothing.");
    for (let repairs = 0; ; repairs += 1) {
      checkResults = await Promise.all(checks.map((command, index) => runCheck({ repo, out, command, index, timeoutMs })));
      const failed = checkResults.filter((check) => !check.passed);
      if (failed.length === 0) break;
      if (repairs === maxCheckRepairs) throw new Error(`Checks still fail after ${maxCheckRepairs} repairs.`);
      const repair = await fix("repair", `# Checks that failed\n${failed.map((check) => `$ ${check.command}\n${failureText(check.output)}`).join("\n\n")}\n\nThe change is built, and only these checks are left. Fix their cause and don't weaken a check. If a failure comes from the machine and not this change, say so and change nothing. Summarize only what you fixed.`);
      summary += `\n\n${repair.text}`;
    }
  } catch (error) {
    stopped = error.message;
  }
  const checksPassed = checkResults.length > 0 && checkResults.every((check) => check.passed);
  const diffFile = path.join(out, "change.diff");
  fs.writeFileSync(diffFile, diffOf(change));
  const report = {
    status: checkResults.length > 0 && !checksPassed ? "checks failing" : stopped ? "stopped" : "checks pass",
    stopped, summary, usd: Number(spent().toFixed(2)), usdIsComplete: sessions.every((done) => done.usd !== null),
    checks: checkResults.map(({ output, ...check }) => check),
    sessions: sessions.map(({ text, ...rest }) => rest),
    changed: diffOf(change, "--stat=160").trim(), diffFile,
  };
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2));
  return report;
}

const help = `lean-build --brief FILE --out DIR --check 'COMMAND' [--check ...] [--findings FILE]
           [--repo DIR] [--base REF] [--model ID] [--effort medium] [--max-usd 8] [--timeout-minutes 30]
Builds one agreed change in a short Claude session, runs your checks and sends failures to a fresh one. Leaves the change uncommitted.
--findings fixes the review findings in FILE in the change already in the checkout, instead of building.
--timeout-minutes applies to each session and each check. --max-usd covers every session in the run.`;

const positive = (name, text) => {
  const value = Number(text);
  if (!(value > 0)) throw new Error(`--${name} needs a number above 0.`);
  return value;
};

if (import.meta.main && process.argv[2] === "--guard") {
  if (namesSharedFolder.test(decodeJson(fs.readFileSync(0, "utf8")).tool_input.command)) {
    console.error("Other sessions keep files in that temporary folder. Use $TMPDIR, which is yours alone.");
    process.exitCode = 2;
  }
} else if (import.meta.main) {
  const { values } = parseArgs({ options: {
    repo: { type: "string", default: process.cwd() }, brief: { type: "string" }, base: { type: "string", default: "HEAD" }, check: { type: "string", multiple: true, default: [] }, out: { type: "string" },
    model: { type: "string", default: "claude-opus-5-6" }, effort: { type: "string", default: "medium" }, "max-usd": { type: "string", default: "8" }, findings: { type: "string" }, "timeout-minutes": { type: "string", default: "30" }, help: { type: "boolean" } } });
  if (values.help || !values.brief || !values.out || values.check.length === 0) {
    console.log(help);
    process.exitCode = values.help ? 0 : 2;
  } else {
    // Sessions and checks run in groups of their own, so they would outlive this command if it were stopped.
    for (const name of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(name, () => {
      stopping = true;
      for (const child of running) signal(child, "SIGTERM");
      setTimeout(() => {
        for (const child of running) signal(child, "SIGKILL");
        console.error("Stopped. The checkout may hold a partial change.");
        process.exit(1);
      }, killAfterMs);
    });
    const repo = fs.realpathSync(values.repo);
    fs.mkdirSync(values.out, { recursive: true });
    const out = fs.realpathSync(values.out);
    refuseSharedFolder(repo);
    refuseSharedFolder(out);
    const report = await leanBuild({ repo, briefFile: values.brief, findings: values.findings && fs.readFileSync(values.findings, "utf8"), base: git(repo, ["rev-parse", values.base]).trim(), checks: values.check, out, model: values.model, effort: values.effort,
      maxUsd: positive("max-usd", values["max-usd"]), timeoutMs: positive("timeout-minutes", values["timeout-minutes"]) * 60_000 });
    console.log(JSON.stringify(report, null, 1));
    process.exitCode = report.status === "checks pass" ? 0 : 1;
  }
}
