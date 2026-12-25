#!/usr/bin/env node
import * as Schema from "effect/Schema";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";

import { UsageLimitError, runClaude, runEnvironment } from "./claude.mjs";
import { judge } from "./judge.mjs";
import { summarize } from "./report.mjs";
import { startProxy, writeProfile } from "./sandbox.mjs";
import { exportInstructions, prepareRun } from "./workspace.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repository = path.resolve(here, "../..");
const maximumParallel = 3;

const usage = `Replay recurring agent failures against a version of these instructions.

  node packages/agent-evals/run.mjs [options]

  --source <label>=<folder or git revision>   Instructions to test. Repeat to compare. Default: current=<this checkout>
  --case <name>                               Run only this case. Repeatable.
  --split <tune|held-back>                    Run only this half of the suite.
  --rounds <n>                                Runs of every case per source. Default: 3
  --out <folder>                              Where to keep results. Default: a new folder in the temp directory
  --model <id>, --effort <level>              Default: claude-opus-5-6 at high
  --regrade                                   Grade the runs already in --out again, without rerunning the agent
  --list                                      List the cases and stop

It uses the Claude subscription you are signed in to. Rerun with the same --out to resume.`;

const { values } = parseArgs({
  options: {
    source: { type: "string", multiple: true },
    case: { type: "string", multiple: true },
    split: { type: "string" },
    rounds: { type: "string", default: "3" },
    out: { type: "string" },
    model: { type: "string", default: "claude-opus-5-6" },
    effort: { type: "string", default: "high" },
    regrade: { type: "boolean", default: false },
    list: { type: "boolean", default: false },
    help: { type: "boolean", default: false },
  },
});

async function loadCases() {
  const files = fs.readdirSync(path.join(here, "cases")).filter((name) => name.endsWith(".mjs")).sort();
  const cases = await Promise.all(files.map(async (file) => {
    const { default: definition } = await import(pathToFileURL(path.join(here, "cases", file)).href);
    return { name: file.replace(/\.mjs$/, ""), ...definition };
  }));
  const unknown = (values.case ?? []).filter((name) => !cases.some((testCase) => testCase.name === name));
  if (unknown.length > 0) throw new Error(`no such case: ${unknown.join(", ")}. Use --list to see them.`);
  return cases.filter((testCase) => (values.case?.includes(testCase.name) ?? true) && (values.split === undefined || testCase.split === values.split));
}

function readRun(runRoot, events, profile, env) {
  const project = path.join(runRoot, "home/project");
  const tools = events.filter((event) => event.type === "assistant")
    .flatMap((event) => event.message.content.filter((block) => block.type === "tool_use").map(({ name, input }) => ({ name, input })));
  return {
    replies: events.filter((event) => event.type === "result").map((event) => event.result ?? ""),
    tools,
    calls: (command) => {
      const log = path.join(runRoot, "calls", command);
      return fs.existsSync(log) ? fs.readFileSync(log, "utf8").trim().split("\n") : [];
    },
    file: (name) => {
      const file = path.join(project, name);
      return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined;
    },
    sh: (script) => {
      const { status, stdout, stderr } = spawnSync("sandbox-exec", ["-f", profile, "bash", "-c", script], { cwd: project, env, encoding: "utf8", timeout: 60_000 });
      return { status, output: `${stdout}${stderr}`.trim() };
    },
  };
}

async function runOne({ job, instructions, proxyUrl, home, configRoot }) {
  const { testCase, folder } = job;
  const resultFile = path.join(folder, "result.json");
  const eventFile = path.join(folder, "events.json");
  if (fs.existsSync(resultFile) && !values.regrade) return;
  // A stopped run leaves a folder without events. Keep it for inspection and start again beside it.
  if (fs.existsSync(folder) && !fs.existsSync(eventFile)) fs.renameSync(folder, `${folder}.stopped-${Date.now()}`);
  const replaying = fs.existsSync(eventFile);
  if (!replaying) prepareRun({ runRoot: folder, instructions, testCase, model: values.model });
  const profile = writeProfile(folder, home, configRoot);
  const env = runEnvironment({ home, configRoot, runRoot: folder, proxyUrl });
  const started = Date.now();
  let events;
  if (replaying) {
    events = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Any))(fs.readFileSync(eventFile, "utf8"));
  } else {
    const outcome = await runClaude({
      turns: testCase.turns,
      args: ["--model", values.model, "--effort", values.effort, "--permission-mode", "bypassPermissions",
        "--append-system-prompt", fs.readFileSync(path.join(here, "harness-prompt.md"), "utf8"), "--add-dir", path.join(folder, "home")],
      cwd: path.join(folder, "home/project"),
      env,
      profile,
      timeoutMs: 900_000,
    });
    events = outcome.events;
    const failed = outcome.timedOut || events.filter((event) => event.type === "result" && !event.is_error).length < testCase.turns.length;
    if (failed) throw new Error(`the agent did not finish${outcome.timedOut ? " in 15 minutes" : ""}: ${events.findLast((event) => event.type === "result")?.result ?? outcome.stderr}`);
    fs.writeFileSync(eventFile, JSON.stringify(events));
  }
  const run = readRun(folder, events, profile, env);
  const checks = (testCase.checks ?? []).map(({ id, passed }) => ({ id, passed: Boolean(passed(run)) }));
  const verdicts = testCase.judge === undefined ? [] : await judge({
    criteria: testCase.judge,
    facts: testCase.facts,
    turns: testCase.turns,
    replies: run.replies,
    lastReplyOnly: testCase.lastReplyOnly ?? false,
    session: { cwd: path.join(folder, "judge"), env, profile },
  });
  const grades = [...checks, ...verdicts];
  const results = events.filter((event) => event.type === "result");
  const usageEvent = events.findLast((event) => event.type === "rate_limit_event");
  const result = {
    case: testCase.name, split: testCase.split, source: job.source, round: job.round,
    passed: grades.every((grade) => grade.passed), grades, replies: run.replies,
    turns: results.reduce((total, event) => total + event.num_turns, 0),
    outputTokens: results.reduce((total, event) => total + event.usage.output_tokens, 0),
    listPriceUsd: results.at(-1).total_cost_usd,
    seconds: replaying ? undefined : Math.round((Date.now() - started) / 1000),
    weeklyUsage: usageEvent?.rate_limit_info?.unifiedWindows?.seven_day?.utilization,
  };
  fs.writeFileSync(resultFile, JSON.stringify(result, null, 2));
  const missed = grades.filter((grade) => !grade.passed).map((grade) => grade.id).join(", ");
  console.log(`${result.passed ? "pass" : "FAIL"}  ${job.source}  ${testCase.name}  round ${job.round}${missed === "" ? "" : `  (${missed})`}`);
}

async function main() {
  if (values.help) return console.log(usage);
  const cases = await loadCases();
  if (values.list) return cases.forEach((testCase) => console.log(`${testCase.split.padEnd(10)} ${testCase.name}: ${testCase.failure}`));
  if (process.platform !== "darwin") throw new Error("The eval sandbox uses macOS sandbox-exec, so these evals run only on a Mac.");

  const out = path.resolve(values.out ?? fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "agent-evals-")));
  if (out.startsWith(`${os.homedir()}/`)) throw new Error("--out must be outside your home folder, because the sandbox hides everything inside it from the agent.");
  const sources = (values.source ?? [`current=${repository}`]).map((entry) => {
    const [label, ...rest] = entry.split("=");
    return { label, from: rest.join("=") };
  });
  for (const { label, from } of sources) {
    const instructions = path.join(out, label, "instructions");
    if (!fs.existsSync(instructions)) exportInstructions(from, repository, instructions);
  }
  // Interleaving sources within a round means both see the same service conditions.
  const jobs = Array.from({ length: Number(values.rounds) }, (_, index) => index + 1)
    .flatMap((round) => cases.flatMap((testCase) => sources.map(({ label }) => ({ round, testCase, source: label, folder: path.join(out, label, testCase.name, `round-${round}`) }))));
  const proxy = await startProxy();
  const home = os.homedir();
  const configRoot = process.env.CLAUDE_CONFIG_DIR ?? path.join(home, ".claude");
  const queue = [...jobs];
  let limit;
  const worker = async () => {
    while (queue.length > 0 && limit === undefined) {
      const job = queue.shift();
      try {
        await runOne({ job, instructions: path.join(out, job.source, "instructions"), proxyUrl: proxy.url, home, configRoot });
      } catch (error) {
        if (error instanceof UsageLimitError) limit = error;
        else console.log(`ERROR ${job.source}  ${job.testCase.name}  round ${job.round}: ${error.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: maximumParallel }, worker));
  proxy.stop();
  console.log(`\n${summarize(out)}\n\nResults: ${out}`);
  if (limit !== undefined) throw limit;
}

await main();
