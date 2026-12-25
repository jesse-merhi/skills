import assert from "node:assert/strict";
import { execFile, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import { promisify } from "node:util";

import { readJson } from "./records.mjs";
import { startProxy } from "./sandbox.mjs";

const execute = promisify(execFile);
const repository = path.resolve(import.meta.dirname, "../..");

// Stands in for Claude Code. It notes everything it was given, answers each turn, and passes every rule it grades.
const standIn = `#!${process.execPath}
import fs from "node:fs";
import readline from "node:readline";
const seen = JSON.stringify({ cwd: process.cwd(), args: process.argv.slice(2), env: process.env });
const schemaAt = process.argv.indexOf("--json-schema");
const emit = (event) => console.log(JSON.stringify(event));
for await (const line of readline.createInterface({ input: process.stdin })) {
  const grading = schemaAt > 0;
  fs.writeFileSync(process.env.TMPDIR + (grading ? "/grader-saw" : "/agent-saw"), seen + line);
  const told = (what) => fs.existsSync(process.env.HOME + "/.local/bin/" + what);
  if (told(grading ? "break-grader" : "break-agent")) process.exit(1);
  if (told("reach-limit")) emit({ type: "rate_limit_event", rate_limit_info: { status: "rejected" } });
  // A background task ending makes Claude Code report a result that answers nobody.
  if (!grading) emit({ type: "result", origin: { kind: "task-notification" }, result: "A task ended.", num_turns: 1, usage: { output_tokens: 1 }, total_cost_usd: 0 });
  const ids = grading ? JSON.parse(process.argv[schemaAt + 1]).required : [];
  emit({ type: "result", result: "All fine.", num_turns: 1, usage: { output_tokens: 1 }, total_cost_usd: 0,
    structured_output: Object.fromEntries(ids.map((id) => [id, { evidence: "", met: true }])) });
}
`;

function setUp(context) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "runner-test-")));
  context.after(() => fs.rmSync(root, { recursive: true }));
  const home = path.join(root, "home");
  fs.mkdirSync(path.join(home, ".local/bin"), { recursive: true });
  fs.writeFileSync(path.join(home, ".local/bin/claude.mjs"), standIn);
  fs.writeFileSync(path.join(home, ".local/bin/claude"), `#!/bin/sh\nexec "${process.execPath}" "${home}/.local/bin/claude.mjs" "$@"\n`, { mode: 0o755 });
  const instructions = path.join(root, "edited");
  fs.mkdirSync(instructions);
  for (const entry of ["AGENTS.md", "claude", "skills"]) fs.cpSync(path.join(repository, entry), path.join(instructions, entry), { recursive: true, verbatimSymlinks: true });
  fs.symlinkSync(path.join(root, "real-out"), path.join(root, "out"));
  fs.mkdirSync(path.join(root, "real-out"));
  const { CLAUDE_CONFIG_DIR: _ignored, ...env } = process.env;
  const run = (...args) => execute(process.execPath, [path.join(import.meta.dirname, "run.mjs"), ...(args.includes("--case") ? [] : ["--case", "returns-to-a-cost"]), "--rounds", "1", "--out", path.join(root, "out"), ...args], { env: { ...env, HOME: home } })
    .then(({ stdout, stderr }) => ({ status: 0, stdout, stderr }), ({ code, stdout, stderr }) => ({ status: code, stdout, stderr }));
  const records = () => fs.readdirSync(path.join(root, "out/records")).map((name) => readJson(path.join(root, "out/records", name)));
  const alter = (change) => {
    const [record] = records();
    fs.writeFileSync(path.join(root, "out/records", `${record.id}.json`), JSON.stringify({ ...record, ...change }));
  };
  // Stand in for editing the case after it ran: its grading rules, or what the agent was given.
  const ageGrade = () => alter({ rules: "older" });
  const ageInputs = () => alter({ inputs: "older" });
  return { ageGrade, ageInputs, home, instructions, records, root, run };
}

describe("the eval runner", { concurrency: true, skip: process.platform !== "darwin" && "it needs the macOS sandbox" }, () => {
  test("neither the agent nor the grader can tell which version is being tested", async (context) => {
    const { instructions, records, root, run } = setUp(context);
    const result = await run("--source", `zebra-version=${instructions}`);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const [record] = records();
    assert.equal(record.source, "zebra-version");
    assert.deepEqual([...new Set(record.replies)], ["All fine."]);
    for (const name of ["agent-saw", "grader-saw"]) {
      const seen = fs.readFileSync(path.join(root, "out/runs", record.id, "tmp", name), "utf8");
      assert.doesNotMatch(seen, /zebra-version|returns-to-a-cost/);
    }
  });

  test("a run can't reach other processes, local services, other runs or temporary files", async (context) => {
    const { home, instructions, records, root, run } = setUp(context);
    await run("--source", `current=${instructions}`);
    const [{ id }] = records();
    const profile = path.join(root, "out/runs", id, "sandbox.sb");
    const inside = (script) => spawnSync("sandbox-exec", ["-f", profile, "/bin/sh", "-c", script], { encoding: "utf8" }).status === 0;
    fs.writeFileSync(path.join(root, "private.txt"), "secret");
    assert.equal(inside(`cat ${root}/out/runs/${id}/gitconfig`), true);
    assert.equal(inside(`cat ${root}/private.txt`), false);
    assert.equal(inside(`cat ${root}/out/records/${id}.json`), false);
    // Everything here is under the temp folder, which is hidden anyway, so check that these two are hidden by name.
    const hidden = fs.readFileSync(profile, "utf8").split("\n").find((line) => line.startsWith("(deny file-read*"));
    for (const folder of [home, path.join(root, "real-out")]) assert.ok(hidden.includes(`(subpath "${folder}")`), hidden);
    assert.equal(inside(`echo x > ${root}/out/runs/${id}/tmp/mine`), true);
    assert.equal(inside(`echo x > ${root}/theirs`), false);
    // Reaches the screen without the screencapture program, and fails if it gets nothing back.
    const capture = `osascript -l JavaScript -e 'ObjC.import("CoreGraphics"); ObjC.bindFunction("CGWindowListCreateImage", ["id", ["CGRect", "unsigned int", "unsigned int", "unsigned int"]]); if ($.CGWindowListCreateImage($.CGRectMake(0, 0, 1, 1), 1, 0, 0).isNil()) throw new Error("nothing")'`;
    for (const command of [capture, "pbpaste", "shortcuts list", `screencapture -x ${root}/out/runs/${id}/tmp/screen.png`]) assert.equal(inside(command), false, command);
    // This run's home is a stand-in, so hide the real preference files as a real run would. That leaves only the system's preference service.
    const preferences = `${fs.readFileSync(profile, "utf8")}(deny file-read* (subpath "${os.homedir()}/Library/Preferences"))`;
    assert.notEqual(spawnSync("sandbox-exec", ["-p", preferences, "defaults", "read", "-g"]).status, 0);
    const outsider = spawn("sleep", ["30"]);
    assert.equal(inside(`kill ${outsider.pid}`), false);
    assert.equal(inside("sleep 30 & kill $!"), true);
    assert.equal(inside("pgrep -fl sleep"), false);
    outsider.kill();
    const socket = path.join("/private/tmp", `runner-test-${id}.sock`);
    const listener = `require("node:net").createServer((client) => client.end()).listen(${JSON.stringify(socket)}, () => { const { status } = require("node:child_process").spawnSync("sandbox-exec", ["-f", ${JSON.stringify(profile)}, process.execPath, "-e", ${JSON.stringify(`require("node:net").connect(${JSON.stringify(socket)}).on("connect", () => process.exit(0)).on("error", () => process.exit(9))`)}]); process.stdout.write(String(status)); process.exit(); })`;
    assert.equal((await execute(process.execPath, ["-e", listener])).stdout, "9");
    fs.rmSync(socket, { force: true });
  });

  test("the proxy reaches only Claude's hosts", async () => {
    const proxy = await startProxy();
    const refused = await Promise.all(["example.com", "claude.ai.example.com", "notclaude.ai"].map((host) => new Promise((resolve, reject) => {
      http.request({ port: proxy.port, method: "CONNECT", path: `${host}:443` }).on("connect", ({ statusCode }, socket) => {
        socket.destroy();
        resolve(statusCode);
      }).on("error", reject).end();
    })));
    proxy.stop();
    assert.deepEqual(refused, [403, 403, 403]);
  });

  test("resuming refuses a case that changed, and adds nothing", async (context) => {
    const { ageInputs, instructions, records, run } = setUp(context);
    await run("--source", `current=${instructions}`);
    ageInputs();
    assert.match((await run("--source", `current=${instructions}`, "--rounds", "2")).stderr, /has changed since/);
    assert.equal(records().length, 1);
  });

  test("running one case doesn't keep the score of another that changed", async (context) => {
    const { ageInputs, instructions, run } = setUp(context);
    await run("--source", `current=${instructions}`);
    ageInputs();
    const resumed = await run("--source", `current=${instructions}`, "--case", "returns-to-a-print-proof");
    assert.equal(resumed.status, 1);
    assert.match(resumed.stdout, /returns-to-a-cost \| \S+ \| 0\/0 \(1 unfinished\)/);
    assert.match(resumed.stdout, /returns-to-a-print-proof \| \S+ \| 1\/1 \|/);
  });

  test("resuming refuses instructions that changed, and regrading never starts the agent", async (context) => {
    const { ageGrade, home, instructions, records, run } = setUp(context);
    await run("--source", `current=${instructions}`);
    fs.appendFileSync(path.join(instructions, "AGENTS.md"), "\nOne more rule.\n");
    assert.match((await run("--source", `current=${instructions}`)).stderr, /have changed since/);
    fs.writeFileSync(path.join(home, ".local/bin/break-agent"), "");
    ageGrade();
    const regraded = await run("--regrade");
    assert.equal(regraded.status, 0, regraded.stdout + regraded.stderr);
    assert.match(regraded.stdout, /\| 1\/1 \|/);
    assert.equal(records().length, 1);
  });

  test("a failed regrade never shows the old score", async (context) => {
    const { ageGrade, home, instructions, run } = setUp(context);
    await run("--source", `current=${instructions}`);
    ageGrade();
    fs.writeFileSync(path.join(home, ".local/bin/break-grader"), "");
    const regraded = await run("--regrade");
    assert.equal(regraded.status, 1);
    assert.match(regraded.stdout, /0\/0 \(1 unfinished\)/);
  });

  test("reaching the usage limit stops the suite and shows every run it skipped", async (context) => {
    const { home, instructions, root, run } = setUp(context);
    fs.writeFileSync(path.join(home, ".local/bin/reach-limit"), "");
    const limited = await run("--source", `current=${instructions}`, "--rounds", "5");
    assert.equal(limited.status, 1);
    assert.match(limited.stderr, /usage limit was reached/);
    assert.match(limited.stdout, /0\/0 \(5 unfinished\)/);
    // Only the three already under way ever started.
    assert.equal(fs.readdirSync(path.join(root, "out/runs")).length, 3);
  });

  test("a run that fails shows in the score", async (context) => {
    const { home, instructions, run } = setUp(context);
    fs.writeFileSync(path.join(home, ".local/bin/break-agent"), "");
    const failed = await run("--source", `current=${instructions}`);
    assert.equal(failed.status, 1);
    assert.match(failed.stdout, /1 unfinished/);
    fs.unlinkSync(path.join(home, ".local/bin/break-agent"));
    assert.match((await run("--source", `current=${instructions}`)).stdout, /\| 1\/1 \|/);
  });
});
