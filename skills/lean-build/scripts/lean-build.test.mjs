import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { setTimeout } from "node:timers/promises";

import { leanBuild, refuseSharedFolder } from "./lean-build.mjs";

const script = path.join(import.meta.dirname, "lean-build.mjs");

// Stands in for Claude Code. Each launch takes the next step of the scenario and records what it was asked.
const standIn = `#!${process.execPath}
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const root = path.dirname(process.cwd());
const steps = JSON.parse(fs.readFileSync(root + "/steps.json", "utf8"));
const at = fs.readdirSync(root).filter((name) => name.startsWith("asked-")).length;
const step = steps[at];
fs.writeFileSync(root + "/asked-" + at + ".json", JSON.stringify({ args: process.argv.slice(2), prompt: fs.readFileSync(0, "utf8"), temporary: process.env.SKILL_SCRATCH }));
if (step.write) fs.writeFileSync("price.js", step.write);
if (step.run) spawnSync("/bin/sh", ["-c", step.run], { stdio: "ignore" });
if (step.detach) spawn(step.detach[0], step.detach.slice(1), { stdio: "ignore", detached: true }).unref();
if (step.create) fs.writeFileSync(step.create, "export {};");
const usage = { input_tokens: 2, cache_read_input_tokens: 1000, cache_creation_input_tokens: 500 };
const emit = (event) => console.log(JSON.stringify(event));
// Claude Code repeats a message's usage for each block it streams.
for (const id of ["one", "one", "two"]) emit({ type: "assistant", message: { id, usage } });
if (step.vanish) process.exit(1);
emit({ type: "result", subtype: step.stop ?? "success", is_error: step.stop !== undefined, session_id: "session-" + at, result: step.say ?? "done", total_cost_usd: step.usd ?? 0.5 });
`;

const taxCheck = "grep -q withTax price.js || { echo 'error: no tax'; exit 1; }";

// The command refuses folders under /tmp, which is where Linux and sandboxed sessions keep temporary files.
const base = path.join(import.meta.dirname, "../../../node_modules/.cache");
fs.mkdirSync(base, { recursive: true });
const bin = fs.mkdtempSync(path.join(base, "lean-build-bin-"));
fs.writeFileSync(path.join(bin, "claude"), standIn, { mode: 0o755 });
fs.writeFileSync(path.join(bin, "package.json"), '{"type":"module"}');
process.env.PATH = `${bin}:${process.env.PATH}`;
after(() => fs.rmSync(bin, { recursive: true }));

/** A repository whose stand-in sessions take these steps. Each test has its own, so they can run together. */
function setUp(t, steps, { dirty = false } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(base, "lean build's-")));
  t.after(() => fs.rmSync(root, { recursive: true }));
  const repo = path.join(root, "repo");
  fs.mkdirSync(repo);
  fs.writeFileSync(path.join(root, "steps.json"), JSON.stringify(steps));
  fs.writeFileSync(path.join(root, "brief.md"), "`totalPrice` in `price.js` must include tax.\n");
  fs.writeFileSync(path.join(repo, "price.js"), "export const totalPrice = 1;\n");
  const git = (...args) => assert.equal(spawnSync("git", ["-C", repo, "-c", "user.name=Test", "-c", "user.email=test@example.com", ...args]).status, 0);
  git("init", "-q");
  git("add", "-A");
  git("commit", "-qm", "Start");
  if (dirty) fs.writeFileSync(path.join(repo, "price.js"), "export const withTax = 1;\n");
  return { root, repo, briefFile: path.join(root, "brief.md"), out: path.join(root, "out") };
}

async function build(t, steps, { maxUsd = 8, findings, checks = [taxCheck], timeoutMs = 20_000 } = {}) {
  const { root, repo, briefFile, out } = setUp(t, steps, { dirty: findings !== undefined });
  const report = await leanBuild({ repo, briefFile, findings, base: "HEAD", checks, out, model: "test", effort: "medium", maxUsd, timeoutMs });
  const asked = fs.readdirSync(root).filter((name) => name.startsWith("asked-")).sort().map((name) => JSON.parse(fs.readFileSync(path.join(root, name), "utf8")));
  for (const launch of asked) launch.settings = JSON.parse(fs.readFileSync(launch.args[launch.args.indexOf("--settings") + 1], "utf8"));
  return { root, repo, report, asked };
}

const built = { write: "export const withTax = 2;\n" };

describe("lean-build", { concurrency: true }, () => {
  it("a failed check goes to a fresh session with the brief, the change so far and the failure", async (t) => {
    const { report, asked } = await build(t, [{ write: "export const totalPrice = 2;\n", usd: 1 }, { write: "export const withTax = 2;\n", say: "added the tax", usd: 1.5 }]);
    assert.equal(report.status, "checks pass");
    assert.equal(report.usd, 2.5);
    assert.equal(report.sessions[0].requests, 2);
    assert.match(report.summary, /added the tax/u);
    assert.match(asked[0].prompt, /price\.js:1:export const totalPrice = 1/u);
    assert.match(asked[1].prompt, /must include tax[\s\S]*\+export const totalPrice = 2[\s\S]*error: no tax/u);
    assert.ok(!asked[1].args.includes("--resume"));
  });

  it("review findings are fixed in the existing change, which is checked again", async (t) => {
    const { report, asked } = await build(t, [{ write: "export const withTax = 2;\n", create: "tax.js" }], { findings: "withTax ignores zero-rated items." });
    assert.equal(report.status, "checks pass");
    assert.match(fs.readFileSync(report.diffFile, "utf8"), /\+export \{\};/u, "the diff includes files the change adds");
    assert.match(asked[0].prompt, /\+export const withTax = 1;[\s\S]*ignores zero-rated items/u);
  });

  it("a check that keeps failing or a spent budget never counts as passing", async (t) => {
    assert.equal((await build(t, [{ write: "export const totalPrice = 2;\n" }, {}, {}, {}])).report.status, "checks failing");
    const { report } = await build(t, [{ write: "export const totalPrice = 2;\n", usd: 3 }], { maxUsd: 3 });
    assert.equal(report.status, "checks failing");
    assert.match(report.stopped, /spending limit/u);
    assert.equal((await build(t, [{ stop: "error_max_turns" }])).report.status, "stopped");
    assert.equal((await build(t, [{}], { checks: ["true"] })).report.status, "stopped", "a session that changed nothing");
    await assert.rejects(build(t, [], { checks: [""] }), /empty/u);
    assert.equal((await build(t, [{ ...built, usd: 1 }], { checks: ["false; echo ok"], maxUsd: 1 })).report.status, "checks failing");
  });

  it("a check stopped at the time limit fails, even if it exits cleanly or ignores the signal", async (t) => {
    await Promise.all(["trap 'exit 0' TERM; sleep 60 & wait", "trap '' TERM; while true; do sleep 1; done"].map(async (check) => {
      // A budget for one session, so the failure isn't sent to a repair.
      const { report } = await build(t, [{ ...built, usd: 1 }], { checks: [check], timeoutMs: 20_000, maxUsd: 1 });
      assert.equal(report.status, "checks failing", check);
      assert.equal(report.checks[0].timedOut, true);
    }));
  });

  it("checks count only for the code that is left at the end", async (t) => {
    const { report } = await build(t, [built], { checks: [taxCheck, "sleep 0.5; echo broken >> price.js"] });
    assert.equal(report.status, "stopped");
    assert.match(report.stopped, /kept changing/u);
    // Leftover processes would break the code once the checks have passed. skill-scratch can't see the detached one.
    const breakLater = "while [ ! -e ../go ]; do sleep 0.1; done; echo broken > price.js";
    const breakLaterInNode = 'setInterval(() => { if (fs.existsSync("../go")) fs.writeFileSync("price.js", "broken"); }, 100)';
    const late = await build(t, [{ ...built, run: `(${breakLater}) >/dev/null 2>&1 &`, detach: [process.execPath, "-e", breakLaterInNode] }]);
    assert.equal(late.report.status, "checks pass");
    fs.writeFileSync(path.join(late.root, "go"), "");
    await setTimeout(1000);
    assert.match(fs.readFileSync(path.join(late.repo, "price.js"), "utf8"), /withTax/u);
    // macOS hides whose this one is.
    const unsure = await build(t, [{ ...built, detach: ["/bin/sh", "-c", breakLater] }]);
    if (unsure.report.status === "checks pass") {
      fs.writeFileSync(path.join(unsure.root, "go"), "");
      await setTimeout(1000);
      assert.match(fs.readFileSync(path.join(unsure.repo, "price.js"), "utf8"), /withTax/u);
    } else {
      const named = /may still change the checkout.*?(\d+) \(\/bin\/sh/u.exec(unsure.report.stopped);
      assert.ok(named, JSON.stringify(unsure.report));
      process.kill(Number(named[1]), "SIGKILL");
    }
  });

  it("a detached child that keeps a check's output open doesn't hold up the run", async (t) => {
    const hold = `${process.execPath} -e 'require("node:child_process").spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { detached: true, stdio: "inherit" }).unref()'`;
    const { report } = await build(t, [built], { checks: [hold] });
    assert.equal(report.status, "checks pass", report.stopped);
    assert.equal(report.checks[0].timedOut, false);
  });

  it("a command started in the background doesn't mistake itself for a leftover", async (t) => {
    const { root, repo } = setUp(t, []);
    const found = path.join(root, "found.json");
    const look = `const { orphansIn } = await import(${JSON.stringify(path.join(import.meta.dirname, "process-tracker.mjs"))});
for (let tries = 0; process.ppid !== 1 && tries < 30; tries += 1) await new Promise((done) => setTimeout(done, 100));
const { writeFileSync, renameSync } = await import("node:fs");
writeFileSync("../part", JSON.stringify(orphansIn([process.cwd()], 0)));
renameSync("../part", ${JSON.stringify(found)});`;
    spawnSync("/bin/sh", ["-c", '"$0" --input-type=module -e "$1" >/dev/null 2>&1 &', process.execPath, look], { cwd: repo });
    for (let tries = 0; !fs.existsSync(found) && tries < 200; tries += 1) await setTimeout(50);
    assert.deepEqual(JSON.parse(fs.readFileSync(found, "utf8")), []);
  });

  it("stopping the command stops its check and never leaves a passing report", async (t) => {
    const { root, repo, briefFile, out } = setUp(t, [built]);
    const check = "trap 'exit 0' TERM; echo $$ > ../pid; node ../detach.mjs & wait";
    fs.writeFileSync(path.join(root, "detach.mjs"), `import { spawn } from "node:child_process";
spawn("/bin/sh", ["-c", "trap '' TERM; while true; do sleep 0.2; date > ../alive; done"], { stdio: "ignore", detached: true });
`);
    const args = ["--repo", repo, "--brief", briefFile, "--out", out, "--check", check];
    const child = spawn(process.execPath, [script, ...args], { stdio: "ignore" });
    while (!fs.existsSync(path.join(root, "alive")) && child.exitCode === null) await setTimeout(50);
    child.kill("SIGTERM");
    await setTimeout(200);
    child.kill("SIGTERM");
    assert.deepEqual(await once(child, "exit"), [1, null]);
    assert.equal(JSON.parse(fs.readFileSync(path.join(out, "report.json"), "utf8")).status, "stopped");
    fs.rmSync(path.join(root, "alive"));
    await setTimeout(600);
    assert.ok(!fs.existsSync(path.join(root, "alive")), "nothing the check started is left");
    assert.match(spawnSync(process.execPath, [script, ...args], { encoding: "utf8" }).stderr, /new output folder/u);
  });

  it("a session cut off before it reports its cost isn't counted as free", async (t) => {
    const { report } = await build(t, [{ vanish: true }]);
    assert.equal(report.status, "stopped");
    assert.equal(report.usdIsComplete, false);
    assert.equal(report.sessions[0].requests, 2);
    const locked = await build(t, [{ ...built, usd: 0.5, run: 'cd "$SKILL_SCRATCH" && mkdir cache && touch cache/file && chmod 500 cache' }]);
    assert.equal(locked.report.usd, 0.5, "leftover files don't hide what a session cost");
  });

  it("each session gets its own temporary folder and can't touch the one other sessions share", async (t) => {
    const { repo, report, asked } = await build(t, [{ write: "export const totalPrice = 2;\n" }, { write: "export const withTax = 2;\n" }]);
    assert.notEqual(asked[0].temporary, asked[1].temporary);
    for (const [index, { settings, temporary }] of asked.entries()) {
      assert.ok(!fs.existsSync(temporary), "the folder is gone afterwards");
      assert.equal(settings.sandbox.enabled, true);
      assert.equal(settings.sandbox.allowUnsandboxedCommands, false);
      assert.deepEqual(settings.sandbox.filesystem.allowWrite, [path.dirname(temporary)]);
      assert.ok(settings.sandbox.filesystem.denyWrite.includes(path.join(repo, ".git")));
      const prelude = path.join(path.dirname(report.diffFile), `${report.sessions[index].label}-env.sh`);
      const { status, stdout } = spawnSync("/bin/sh", ["-c", '. "$1"; echo ran', "sh", prelude], { encoding: "utf8" });
      assert.deepEqual([status, stdout], [126, ""], "a command outside the sandbox is stopped");
      const [hook] = settings.hooks.PreToolUse[0].hooks;
      assert.equal(hook.onFailure, "block");
      const guard = (command) => spawnSync("/bin/sh", ["-c", hook.command], { input: JSON.stringify({ tool_input: { command } }) }).status;
      for (const command of ["rm -r /TMP/claude/m", "rm -r /private/tmp/claude/m", 'rm -rf "/tmp/claude-$(id -u)"', "rm -rf /tmp/cl*", "cd /tmp && rm -rf *", "find /tmp -delete", "tar -xf a.tar -C/tmp/claude", `rm -r claude-${process.getuid()}/m`]) assert.equal(guard(command), 2, command);
      for (const command of ["rm -r $TMPDIR/m", "ls src/tmp ./tmp ~/tmp", "grep -rn claude-3-5-sonnet src"]) assert.equal(guard(command), 0, command);
    }
    assert.throws(() => refuseSharedFolder("/private/tmp/checkout"), /Move/u);
    refuseSharedFolder("/private/tmpfiles/checkout");
  });
});
