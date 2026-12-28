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

/** Temporary folders every Claude Code session on the machine shares, and which its sandbox always lets commands write to. */
const sharedFolders = ["/tmp", "/private/tmp"].flatMap((temporary) => [`${temporary}/claude`, `${temporary}/claude-${process.getuid?.() ?? 0}`]);

/** Sessions may not name the shared folders in a command, so a checkout kept there would be unusable. */
export function refuseSharedFolder(folder) {
  if (sharedFolders.some((shared) => folder === shared || folder.startsWith(`${shared}/`))) throw new Error(`Move ${folder} out of the temporary folder that Claude Code sessions share.`);
}

const clip = (text, limit) => (text.length <= limit ? text : `${text.slice(0, limit / 3)}\n[... ${text.length - limit} characters cut ...]\n${text.slice(-(limit * 2) / 3)}`);

const git = (repo, ...args) => {
  const result = spawnSync("git", ["-C", repo, ...args], { encoding: "utf8", maxBuffer: 256_000_000 });
  if (result.status !== 0) throw new Error(`git ${args[0]} failed: ${result.stderr.trim()}`);
  return result.stdout;
};

/** Finds what the brief names, without a model: matching files, where each name appears and what usually changes with them. */
export function gatherFacts(repo, brief) {
  const names = [...new Set([...brief.matchAll(/`([^`\n]{3,120})`/gu)].map((match) => match[1].trim()))];
  const tracked = git(repo, "ls-files").split("\n").filter(Boolean);
  const files = new Set(names.flatMap((name) => tracked.filter((file) => file === name || (name.includes(".") && file.endsWith(`/${name}`)))));
  const mentions = names
    .filter((name) => /^[\w$.-]+$/u.test(name) && !name.includes("/"))
    .map((name) => {
      const lines = spawnSync("git", ["-C", repo, "grep", "-nFw", "-e", name], { encoding: "utf8", maxBuffer: 64_000_000 }).stdout.split("\n").filter(Boolean);
      return lines.length === 0 ? undefined : `${name} (${lines.length} lines):\n${lines.slice(0, 12).map((line) => `  ${line.slice(0, 170)}`).join("\n")}`;
    })
    .filter(Boolean);
  const together = new Map();
  for (const file of files) {
    for (const commit of git(repo, "log", "-12", "--format=%H", "--", file).split("\n").filter(Boolean)) {
      const changed = git(repo, "show", "--name-only", "--format=", commit).split("\n").filter(Boolean);
      if (changed.length > 30) continue;
      for (const other of changed) if (!files.has(other) && tracked.includes(other)) together.set(other, (together.get(other) ?? 0) + 1);
    }
  }
  const neighbours = [...together].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]).slice(0, 15);
  const size = (file) => fs.readFileSync(path.join(repo, file), "utf8").split("\n").length;
  return clip([
    "Files the brief names:", ...[...files].map((file) => `  ${file} (${size(file)} lines)`),
    "\nFiles that often change with them:", ...neighbours.map(([file, count]) => `  ${file} (${count} times)`),
    "\nWhere the named identifiers appear:", ...mentions,
  ].join("\n"), factsLimit);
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

/** Adds the runner's own limits to the caller's settings. The caller can tighten them, but not turn the sandbox off. */
export function sessionSettings({ scratch, extra }) {
  const given = extra ? decodeJson(fs.readFileSync(extra, "utf8")) : {};
  const files = given.sandbox?.filesystem ?? {};
  return {
    ...given,
    // Claude Code needs the shared folder for its own bookkeeping, so the sandbox can't block it. Sessions get a private
    // TMPDIR instead, and this hook refuses any command that names the shared one. It stops mistakes, not an attacker.
    hooks: { ...given.hooks, PreToolUse: [...(given.hooks?.PreToolUse ?? []), { matcher: "Bash", hooks: [{ type: "command", command: `'${process.execPath}' '${import.meta.filename}' --guard` }] }] },
    sandbox: {
      ...given.sandbox, enabled: true, failIfUnavailable: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false,
      filesystem: { ...files, allowWrite: [scratch] },
    },
  };
}

export function runSession({ repo, out, label, prompt, model, budget, settings, timeoutMs }) {
  const args = ["-p", "--model", model, "--effort", "high", "--output-format", "stream-json", "--verbose",
    "--strict-mcp-config", "--disable-slash-commands", "--no-chrome",
    "--tools", "Bash,Read,Edit,Write",
    "--permission-mode", "dontAsk",
    "--append-system-prompt", rules, "--max-budget-usd", budget.toFixed(2)];
  // Sessions run shell commands unattended. Give each its own temporary folder, because the usual one is shared with
  // every other session on the machine, and let nothing outside it and the checkout be written.
  const scratch = fs.realpathSync(fs.mkdtempSync(path.join(out, `${label}-tmp-`)));
  // The sandbox resets TMPDIR to the shared folder. Claude Code runs this file before each command, after that reset.
  const prelude = path.join(out, `${label}-env.sh`);
  fs.writeFileSync(prelude, `export TMPDIR='${scratch}' TMPPREFIX='${scratch}/zsh' CLAUDE_TMPDIR='${scratch}' CLAUDE_CODE_TMPDIR='${scratch}'\n`);
  const merged = path.join(out, `${label}-settings.json`);
  fs.writeFileSync(merged, JSON.stringify(sessionSettings({ scratch, extra: settings })));
  // The sandbox covers shell commands only, so limit the editing tools to the same folders.
  args.push("--settings", merged, "--allowedTools", `Bash,Read,Edit(/${repo}/**),Edit(/${scratch}/**)`);
  return new Promise((resolve, reject) => {
    const started = Date.now();
    // The 5-minute cache is cheaper to write than the default 1-hour one, but a longer pause means paying for the whole
    // conversation again. So stop any command after 3 minutes and allow none in the background, whose late notices would also replace the summary.
    const child = spawn("claude", args, { cwd: repo, stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, CLAUDE_ENV_FILE: prelude, CLAUDE_CODE_PROMPT_CACHE_TTL: "5m", BASH_MAX_TIMEOUT_MS: "180000", CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: "1" } });
    const log = fs.createWriteStream(path.join(out, `${label}.jsonl`));
    const events = [];
    let buffered = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGTERM"), timeoutMs);
    child.stdout.on("data", (chunk) => {
      log.write(chunk);
      buffered += chunk;
      const lines = buffered.split("\n");
      buffered = lines.pop();
      for (const line of lines) if (line.startsWith("{")) events.push(decodeJson(line));
    });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", () => {
      clearTimeout(timer);
      log.end();
      const result = events.findLast((event) => event.type === "result");
      if (!result) {
        reject(new Error(`${label} ended without a result: ${clip(stderr.trim(), 600)}`));
        return;
      }
      resolve({ label, session: result.session_id, ok: result.subtype === "success" && !result.is_error, reason: result.subtype, text: result.result ?? "",
        usd: result.total_cost_usd ?? 0, seconds: Math.round((Date.now() - started) / 1000), models: Object.keys(result.modelUsage ?? {}), ...usageOf(events) });
    });
    child.stdin.end(prompt);
  });
}

function runCheck({ repo, out, command, index, timeoutMs }) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn("/bin/sh", ["-c", command], { cwd: repo, stdio: ["ignore", "pipe", "pipe"], detached: true });
    let output = "";
    // The check may start test workers of its own, so stop its whole group.
    const timer = setTimeout(() => {
      output += "\nerror: this check hit the time limit and was stopped\n";
      process.kill(-child.pid, "SIGTERM");
    }, timeoutMs);
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    child.on("close", (code) => {
      clearTimeout(timer);
      fs.writeFileSync(path.join(out, `check-${index}.log`), output);
      resolve({ command, passed: code === 0, seconds: Math.round((Date.now() - started) / 1000), output });
    });
  });
}

/** The part of a failed check worth paying to read: the lines around each error, then the end. */
export function failureText(output) {
  const lines = output.replace(/\u001B\[[\d;]*m/gu, "").split("\n");
  const keep = new Set();
  for (const [index, line] of lines.entries()) if (/\b(error|fail(ed|ure)?|expected|received|✗|✘)\b|\(fail\)|error TS/iu.test(line)) for (let near = index - 3; near <= index + 8; near += 1) keep.add(near);
  for (let index = lines.length - 15; index < lines.length; index += 1) keep.add(index);
  return clip([...keep].filter((index) => index >= 0 && index < lines.length).sort((a, b) => a - b).map((index) => lines[index]).join("\n"), failureLimit);
}

/** Diffs the checkout against its base, counting files that git doesn't track yet. */
const diffOf = (repo, base, ...options) => {
  git(repo, "add", "-A", "--intent-to-add");
  return git(repo, "diff", ...options, base);
};

/** Builds the brief's change, or with `findings` fixes the change already in the checkout, until its checks pass. */
export async function leanBuild({ repo, briefFile, findings, base, checks, out, model, maxUsd, settings, timeoutMs }) {
  fs.mkdirSync(out, { recursive: true });
  if (findings === undefined && git(repo, "status", "--porcelain").trim()) throw new Error("Commit or stash the checkout's changes first, so the diff holds only this change.");
  const brief = fs.readFileSync(briefFile, "utf8");
  const sessions = [];
  const spent = () => sessions.reduce((sum, session) => sum + session.usd, 0);
  const session = async (options) => {
    const budget = maxUsd - spent();
    if (budget < 0.2) throw new Error("budget");
    const done = await runSession({ repo, out, model, settings, timeoutMs, budget, ...options, label: `${sessions.length + 1}-${options.label}` });
    sessions.push(done);
    if (!done.ok) throw new Error(`${done.label} stopped: ${done.reason}`);
    return done;
  };
  // Fixes start fresh too. Reopening the builder's session after the checks means paying for its whole conversation again.
  const fix = (label, work) => session({ label, prompt: `# Brief\n${brief}\n\n# Current diff\n${clip(diffOf(repo, base), diffLimit)}\n\n${work}` });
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
  fs.writeFileSync(diffFile, diffOf(repo, base));
  const report = {
    status: checkResults.length > 0 && !checksPassed ? "checks failing" : stopped ? "stopped" : "checks pass",
    stopped, summary, usd: Number(spent().toFixed(2)),
    checks: checkResults.map(({ output, ...check }) => check),
    sessions: sessions.map(({ text, ...rest }) => rest),
    changed: diffOf(repo, base, "--stat=160").trim(), diffFile,
  };
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2));
  return report;
}

if (import.meta.main && process.argv[2] === "--guard") {
  const { tool_input: input } = decodeJson(fs.readFileSync(0, "utf8"));
  if (/tmp\/+claude\b|\bclaude-\d+\b/u.test(input.command)) {
    console.error("Other sessions keep files in that temporary folder. Use $TMPDIR, which is yours alone.");
    process.exitCode = 2;
  }
} else if (import.meta.main) {
  const { values } = parseArgs({ options: {
    repo: { type: "string", default: process.cwd() }, brief: { type: "string" }, base: { type: "string", default: "HEAD" }, check: { type: "string", multiple: true, default: [] }, out: { type: "string" },
    model: { type: "string", default: "claude-opus-5-6" }, "max-usd": { type: "string", default: "8" }, findings: { type: "string" }, settings: { type: "string" }, "timeout-minutes": { type: "string", default: "30" }, help: { type: "boolean" } } });
  if (values.help || !values.brief || !values.out || values.check.length === 0) {
    console.log("lean-build --brief FILE --out DIR --check 'COMMAND' [--check ...] [--repo DIR] [--base REF] [--max-usd 8] [--findings FILE] [--settings FILE]\nBuilds one agreed change in a short Claude session, runs your checks and sends failures back. Leaves the change uncommitted.\n--findings fixes the review findings in FILE in the change already in the checkout, instead of building.");
    process.exitCode = values.help ? 0 : 2;
  } else {
    const repo = fs.realpathSync(values.repo);
    const out = path.resolve(values.out);
    refuseSharedFolder(repo);
    refuseSharedFolder(out);
    const report = await leanBuild({ repo, briefFile: values.brief, findings: values.findings && fs.readFileSync(values.findings, "utf8"), base: git(repo, "rev-parse", values.base).trim(), checks: values.check, out, model: values.model,
      maxUsd: Number(values["max-usd"]), settings: values.settings, timeoutMs: Number(values["timeout-minutes"]) * 60_000 });
    console.log(JSON.stringify(report, null, 1));
    process.exitCode = report.status === "checks pass" ? 0 : 1;
  }
}
