#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";

import { UsageLimitError, isAnswer, runClaude, runEnvironment } from "./claude.mjs";
import { judge } from "./judge.mjs";
import { fingerprintFolder, inputsOf, isGraded, openRecords, randomId, readJson, rulesOf } from "./records.mjs";
import { summarize } from "./report.mjs";
import { startProxy, writeProfile } from "./sandbox.mjs";
import { exportInstructions, prepareRun, readHarnessPrompt } from "./workspace.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repository = path.resolve(here, "../..");
const maximumParallel = 3;

const usage = `Replay recurring agent failures against a version of these instructions.

  node packages/agent-evals/run.mjs [options]

  --source <label>=<folder or git revision>   Instructions to test. Repeat to compare. Default: current=<this checkout>
  --case <name>                               Run only this case. Repeatable.
  --split <tune|held-back>                    Run only this half of the suite.
  --rounds <n>                                Runs of every case per source. Default: 6
  --out <folder>                              Where to keep results. Default: a new folder in the temp directory
  --model <id>, --effort <level>              Default: claude-opus-5-6 at high
  --regrade                                   After editing a rule, grade the finished runs in --out again. Never starts the agent
  --list                                      List the cases and stop

It uses the Claude subscription you are signed in to. Rerun with the same --out to resume. It refuses if the instructions, model or cases have changed since.`;

const { values } = parseArgs({
  options: {
    source: { type: "string", multiple: true },
    case: { type: "string", multiple: true },
    split: { type: "string" },
    rounds: { type: "string", default: "6" },
    out: { type: "string" },
    model: { type: "string", default: "claude-opus-5-6" },
    effort: { type: "string", default: "high" },
    regrade: { type: "boolean", default: false },
    list: { type: "boolean", default: false },
    help: { type: "boolean", default: false },
  },
});

const rounds = Number(values.rounds);

async function loadCases() {
  const files = fs.readdirSync(path.join(here, "cases")).filter((name) => name.endsWith(".mjs")).sort();
  const cases = await Promise.all(files.map(async (file) => {
    const { default: definition } = await import(pathToFileURL(path.join(here, "cases", file)).href);
    return { name: file.replace(/\.mjs$/, ""), ...definition };
  }));
  return cases;
}

function selectCases(cases) {
  const unknown = (values.case ?? []).filter((name) => !cases.some((testCase) => testCase.name === name));
  if (unknown.length > 0) throw new Error(`no such case: ${unknown.join(", ")}. Use --list to see them.`);
  const selected = cases.filter((testCase) => (values.case?.includes(testCase.name) ?? true) && (values.split === undefined || testCase.split === values.split));
  if (selected.length === 0) throw new Error("no case matches --case and --split. Use --list to see them.");
  return selected;
}

function readRun(runRoot, events, profile, env) {
  const project = path.join(runRoot, "home/project");
  const tools = events.filter((event) => event.type === "assistant")
    .flatMap((event) => event.message.content.filter((block) => block.type === "tool_use").map(({ name, input }) => ({ name, input })));
  return {
    replies: events.filter(isAnswer).map((event) => event.result ?? ""),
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

function parseSources() {
  const sources = (values.source ?? [`current=${repository}`]).map((entry) => {
    const [label, ...rest] = entry.split("=");
    return { label, from: rest.join("=") };
  });
  for (const { label, from } of sources) if (!/^[\w.-]+$/.test(label) || from === "") throw new Error("--source needs a label and a folder or revision, such as changed=.");
  if (new Set(sources.map(({ label }) => label)).size < sources.length) throw new Error("each --source needs its own label");
  return sources;
}

/** Copies each version's instructions into --out once. On a resume it checks that nothing has changed since. */
function prepareSources(out) {
  const file = path.join(out, "suite.json");
  const settings = { model: values.model, effort: values.effort };
  const suite = fs.existsSync(file) ? readJson(file) : { ...settings, sources: {} };
  if (suite.model !== settings.model || suite.effort !== settings.effort) throw new Error(`${out} was started with ${suite.model} at ${suite.effort}. Use a new --out.`);
  const sources = parseSources();
  for (const { label, from } of sources) {
    const id = randomId();
    const folder = path.join(out, "sources", id);
    exportInstructions(from, repository, folder);
    const contents = fingerprintFolder(folder);
    const known = suite.sources[label];
    if (known === undefined) {
      suite.sources[label] = { id, from, contents };
      fs.writeFileSync(file, JSON.stringify(suite, null, 2));
      continue;
    }
    fs.rmSync(folder, { recursive: true });
    if (known.contents !== contents) throw new Error(`the instructions for "${label}" have changed since ${out} was started. Use a new --out.`);
  }
  return sources.map(({ label }) => ({ label, instructions: path.join(out, "sources", suite.sources[label].id) }));
}

/** Runs the agent and returns its events, or throws if it didn't answer every turn. */
async function runAgent({ testCase, instructions, runRoot, env, profile }) {
  const outcome = await runClaude({
    turns: testCase.turns,
    args: ["--model", values.model, "--effort", values.effort, "--permission-mode", "bypassPermissions",
      "--append-system-prompt", readHarnessPrompt(instructions), "--add-dir", path.join(runRoot, "home")],
    cwd: path.join(runRoot, "home/project"),
    env,
    profile,
    timeoutMs: 900_000,
  });
  const answered = outcome.events.filter((event) => isAnswer(event) && !event.is_error).length;
  if (outcome.timedOut) throw new Error("the agent did not finish in 15 minutes");
  if (answered < testCase.turns.length) throw new Error(`the agent did not finish: ${outcome.events.findLast((event) => event.type === "result")?.result ?? outcome.stderr}`);
  return outcome.events;
}

async function grade({ testCase, events, runRoot, env, profile }) {
  const run = readRun(runRoot, events, profile, env);
  const checks = (testCase.checks ?? []).map(({ id, passed }) => ({ id, passed: Boolean(passed(run)) }));
  const verdicts = testCase.judge === undefined ? [] : await judge({
    criteria: testCase.judge,
    facts: testCase.facts,
    turns: testCase.turns,
    replies: run.replies,
    lastReplyOnly: testCase.lastReplyOnly ?? false,
    session: { cwd: path.join(runRoot, "judge"), env, profile },
  });
  const grades = [...checks, ...verdicts];
  const results = events.filter((event) => event.type === "result");
  const usageEvent = events.findLast((event) => event.type === "rate_limit_event");
  return {
    passed: grades.every((entry) => entry.passed), grades, replies: run.replies,
    turns: results.reduce((total, event) => total + event.num_turns, 0),
    outputTokens: results.reduce((total, event) => total + event.usage.output_tokens, 0),
    listPriceUsd: results.at(-1).total_cost_usd,
    weeklyUsage: usageEvent?.rate_limit_info?.unifiedWindows?.seven_day?.utilization,
  };
}

/** Records every run up front, so one that never starts still shows in the score, and returns those left to do. */
function planJobs({ out, cases, records }) {
  const saved = records.all();
  // Checked before anything is added, so a refused rerun leaves the folder as it was.
  for (const testCase of cases) {
    if (saved.some((record) => record.case === testCase.name && record.inputs !== inputsOf(testCase))) throw new Error(`the case "${testCase.name}" has changed since ${out} was started. Use a new --out.`);
  }
  const sources = values.regrade ? undefined : prepareSources(out);
  const instructionsFor = new Map(sources?.map(({ label, instructions }) => [label, instructions]));
  // Taking turns between sources within a round means both see the same service conditions.
  for (const round of Array.from({ length: values.regrade ? 0 : rounds }, (_, index) => index + 1)) {
    for (const testCase of cases) {
      for (const { label } of sources) {
        if (saved.some((record) => record.source === label && record.case === testCase.name && record.round === round)) continue;
        const record = { id: randomId(), source: label, case: testCase.name, split: testCase.split, round, inputs: inputsOf(testCase) };
        records.save(record);
        saved.push(record);
      }
    }
  }
  return saved.sort((left, right) => left.round - right.round).flatMap((record) => {
    const testCase = cases.find(({ name }) => name === record.case);
    if (testCase === undefined || isGraded(record, testCase)) return [];
    const started = fs.existsSync(path.join(out, "events", `${record.id}.json`));
    return started || instructionsFor.has(record.source) ? [{ testCase, record, instructions: instructionsFor.get(record.source) }] : [];
  });
}

async function runJob({ testCase, instructions, record }, { out, records, home, proxy }) {
  const runRoot = path.join(out, "runs", record.id);
  const eventFile = path.join(out, "events", `${record.id}.json`);
  const env = runEnvironment({ home, runRoot, proxyUrl: proxy.url });
  if (!fs.existsSync(eventFile)) {
    // An attempt that stopped partway is kept for inspection.
    if (fs.existsSync(runRoot)) fs.renameSync(runRoot, `${runRoot}.stopped-${Date.now()}`);
    prepareRun({ runRoot, instructions, testCase, model: values.model });
    const started = Date.now();
    const events = await runAgent({ testCase, instructions, runRoot, env, profile: writeProfile({ runRoot, out, home, proxyPort: proxy.port }) });
    fs.writeFileSync(eventFile, JSON.stringify(events));
    record.seconds = Math.round((Date.now() - started) / 1000);
  }
  const profile = writeProfile({ runRoot, out, home, proxyPort: proxy.port });
  const result = { ...record, ...(await grade({ testCase, events: readJson(eventFile), runRoot, env, profile })), rules: rulesOf(testCase) };
  records.save(result);
  const missed = result.grades.filter((entry) => !entry.passed).map((entry) => entry.id).join(", ");
  console.log(`${result.passed ? "pass" : "FAIL"}  ${result.source}  ${result.case}  round ${result.round}${missed === "" ? "" : `  (${missed})`}`);
}

function openOutput() {
  const out = path.resolve(values.out ?? fs.mkdtempSync(path.join(os.tmpdir(), "session-")));
  if (values.regrade && !fs.existsSync(path.join(out, "records"))) throw new Error("--regrade needs the --out folder of an earlier run");
  fs.mkdirSync(path.join(out, "events"), { recursive: true });
  // The sandbox sees real paths, so a symlink such as /tmp would leave the agent unable to write.
  const real = fs.realpathSync(out);
  if (/\/(scratchpad|\.artifact-work)(\/|$)/.test(real)) throw new Error("--out can't be inside a session's scratchpad, because Claude Code doesn't load CLAUDE.md there.");
  return real;
}

async function main() {
  if (values.help) return console.log(usage);
  if (!Number.isInteger(rounds) || rounds < 1) throw new Error("--rounds must be a whole number above 0.");
  const allCases = await loadCases();
  const cases = selectCases(allCases);
  if (values.list) return cases.forEach((testCase) => console.log(`${testCase.split.padEnd(10)} ${testCase.name}: ${testCase.failure}`));
  if (process.platform !== "darwin") throw new Error("The eval sandbox uses macOS sandbox-exec, so these evals run only on a Mac.");

  const home = os.homedir();
  const out = openOutput();
  if (`${out}/`.startsWith(`${home}/`)) throw new Error("--out must be outside your home folder, because the sandbox hides everything inside it from the agent.");
  const records = openRecords(out);
  const queue = planJobs({ out, cases, records });
  const proxy = await startProxy();
  let limit;
  const worker = async () => {
    while (queue.length > 0 && limit === undefined) {
      const job = queue.shift();
      try {
        await runJob(job, { out, records, home, proxy });
      } catch (error) {
        if (error instanceof UsageLimitError) limit = error;
        else console.log(`ERROR ${job.record.source}  ${job.record.case}  round ${job.record.round}: ${error.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: maximumParallel }, worker));
  proxy.stop();
  const { table, unfinished } = summarize({ records: records.all(), cases: allCases, sources: Object.keys(readJson(path.join(out, "suite.json")).sources) });
  console.log(`\n${table}\n\nResults: ${out}`);
  if (limit !== undefined) throw limit;
  if (unfinished > 0) process.exitCode = 1;
}

await main();
