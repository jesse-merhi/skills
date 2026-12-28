import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { leanBuild, refuseSharedFolder } from "./lean-build.mjs";

// Stands in for Claude Code. Each launch takes the next step of the scenario and records what it was asked.
const standIn = `#!${process.execPath}
import { spawnSync } from "node:child_process";
import fs from "node:fs";
const root = process.env.SCENARIO;
const steps = JSON.parse(fs.readFileSync(root + "/steps.json", "utf8"));
const at = fs.readdirSync(root).filter((name) => name.startsWith("asked-")).length;
const step = steps[at];
fs.writeFileSync(root + "/asked-" + at + ".json", JSON.stringify({ args: process.argv.slice(2), prompt: fs.readFileSync(0, "utf8"), temporary: spawnSync("/bin/sh", ["-c", '. "$CLAUDE_ENV_FILE"; printf %s "$TMPDIR"'], { encoding: "utf8" }).stdout }));
if (step.write) fs.writeFileSync("price.js", step.write);
if (step.create) fs.writeFileSync(step.create, "export {};");
const usage = { input_tokens: 2, cache_read_input_tokens: 1000, cache_creation_input_tokens: 500 };
const emit = (event) => console.log(JSON.stringify(event));
// Claude Code repeats a message's usage for each block it streams.
for (const id of ["one", "one", "two"]) emit({ type: "assistant", message: { id, usage } });
if (step.vanish) process.exit(1);
emit({ type: "result", subtype: step.stop ?? "success", is_error: step.stop !== undefined, session_id: "session-" + at, result: step.say ?? "done", total_cost_usd: step.usd ?? 0.5 });
`;

const taxCheck = "grep -q withTax price.js || { echo 'error: no tax'; exit 1; }";

async function build(t, steps, { maxUsd = 8, findings, checks = [taxCheck], timeoutMs = 20_000 } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "lean build's-")));
  const { PATH } = process.env;
  t.after(() => {
    process.env.PATH = PATH;
    fs.rmSync(root, { recursive: true });
  });
  const repo = path.join(root, "repo");
  fs.mkdirSync(path.join(root, "bin"));
  fs.mkdirSync(repo);
  fs.writeFileSync(path.join(root, "bin", "claude"), standIn, { mode: 0o755 });
  fs.writeFileSync(path.join(root, "package.json"), '{"type":"module"}');
  fs.writeFileSync(path.join(root, "steps.json"), JSON.stringify(steps));
  fs.writeFileSync(path.join(root, "brief.md"), "`totalPrice` in `price.js` must include tax.\n");
  fs.writeFileSync(path.join(repo, "price.js"), "export const totalPrice = 1;\n");
  const git = (...args) => assert.equal(spawnSync("git", ["-C", repo, "-c", "user.name=Test", "-c", "user.email=test@example.com", ...args]).status, 0);
  git("init", "-q");
  git("add", "-A");
  git("commit", "-qm", "Start");
  if (findings !== undefined) fs.writeFileSync(path.join(repo, "price.js"), "export const withTax = 1;\n");
  Object.assign(process.env, { SCENARIO: root, PATH: `${path.join(root, "bin")}:${PATH}` });
  const report = await leanBuild({ repo, briefFile: path.join(root, "brief.md"), findings, base: "HEAD", checks, out: path.join(root, "out"), model: "test", maxUsd, timeoutMs });
  const asked = fs.readdirSync(root).filter((name) => name.startsWith("asked-")).sort().map((name) => JSON.parse(fs.readFileSync(path.join(root, name), "utf8")));
  for (const launch of asked) launch.settings = JSON.parse(fs.readFileSync(launch.args[launch.args.indexOf("--settings") + 1], "utf8"));
  return { repo, report, asked };
}

test("a failed check goes to a fresh session with the brief, the change so far and the failure", async (t) => {
  const { report, asked } = await build(t, [{ write: "export const totalPrice = 2;\n", usd: 1 }, { write: "export const withTax = 2;\n", say: "added the tax", usd: 1.5 }]);
  assert.equal(report.status, "checks pass");
  assert.equal(report.usd, 2.5);
  assert.equal(report.sessions[0].requests, 2);
  assert.match(report.summary, /added the tax/u);
  assert.match(asked[0].prompt, /price\.js:1:export const totalPrice = 1/u);
  assert.match(asked[1].prompt, /must include tax[\s\S]*\+export const totalPrice = 2[\s\S]*error: no tax/u);
  assert.ok(!asked[1].args.includes("--resume"));
});

test("review findings are fixed in the existing change, which is checked again", async (t) => {
  const { report, asked } = await build(t, [{ write: "export const withTax = 2;\n", create: "tax.js" }], { findings: "withTax ignores zero-rated items." });
  assert.equal(report.status, "checks pass");
  assert.match(fs.readFileSync(report.diffFile, "utf8"), /\+export \{\};/u, "the diff includes files the change adds");
  assert.match(asked[0].prompt, /\+export const withTax = 1;[\s\S]*ignores zero-rated items/u);
});

test("a check that keeps failing or a spent budget never counts as passing", async (t) => {
  assert.equal((await build(t, [{ write: "export const totalPrice = 2;\n" }, {}, {}, {}])).report.status, "checks failing");
  const { report } = await build(t, [{ write: "export const totalPrice = 2;\n", usd: 3 }], { maxUsd: 3 });
  assert.equal(report.status, "checks failing");
  assert.match(report.stopped, /spending limit/u);
  assert.equal((await build(t, [{ stop: "error_max_turns" }])).report.status, "stopped");
  assert.equal((await build(t, [{}], { checks: ["true"] })).report.status, "stopped", "a session that changed nothing");
  await assert.rejects(build(t, [], { checks: [""] }), /empty/u);
});

test("a check stopped at the time limit fails, even if it exits cleanly or leaves a process behind", async (t) => {
  for (const check of ["trap 'exit 0' TERM; sleep 60 & wait", "sleep 60 & echo ok", "trap '' TERM; while true; do sleep 1; done"]) {
    // A budget for one session, so the failure isn't sent to a repair.
    const { report } = await build(t, [{ write: "export const withTax = 2;\n", usd: 1 }], { checks: [check], timeoutMs: 3000, maxUsd: 1 });
    assert.equal(report.status, "checks failing", check);
    assert.equal(report.checks[0].timedOut, true);
  }
});

test("a session cut off before it reports its cost isn't counted as free", async (t) => {
  const { report } = await build(t, [{ vanish: true }]);
  assert.equal(report.status, "stopped");
  assert.equal(report.usdIsComplete, false);
  assert.equal(report.sessions[0].requests, 2);
});

test("each session gets its own temporary folder and can't touch the one other sessions share", async (t) => {
  const { asked } = await build(t, [{ write: "export const totalPrice = 2;\n" }, { write: "export const withTax = 2;\n" }]);
  assert.notEqual(asked[0].temporary, asked[1].temporary);
  for (const { settings, temporary } of asked) {
    assert.equal(settings.sandbox.enabled, true);
    assert.equal(settings.sandbox.allowUnsandboxedCommands, false);
    assert.deepEqual(settings.sandbox.filesystem.allowWrite, [temporary]);
    const guard = (command) => spawnSync("/bin/sh", ["-c", settings.hooks.PreToolUse.at(-1).hooks[0].command], { input: JSON.stringify({ tool_input: { command } }) }).status;
    assert.equal(guard(`rm -r /private/tmp/claude-${process.getuid()}/m`), 2);
    assert.equal(guard(`cd /tmp && rm claude-${process.getuid()}/m`), 2);
    assert.equal(guard("rm -rf /tmp/*"), 2);
    assert.equal(guard("rm -r $TMPDIR/m && grep -rn claude-3-5-sonnet src"), 0);
  }
  assert.throws(() => refuseSharedFolder("/private/tmp/claude/checkout"), /Move/u);
  refuseSharedFolder("/private/tmp/claude-other/checkout");
});
