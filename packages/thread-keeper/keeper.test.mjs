import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

import { createKeeper } from "./keeper.mjs";
import { overviewPage } from "./overview.mjs";
import { openT3 } from "./t3.mjs";

const minute = 60_000;
const networkDown = { class: "transport_error", message: "getaddrinfo ENOTFOUND api.anthropic.com" };

/** A T3 folder with only the tables and columns this program reads. */
function fakeT3(context) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "thread-keeper-"));
  fs.mkdirSync(path.join(home, "userdata"));
  const file = path.join(home, "userdata/statev2.sqlite");
  const db = new DatabaseSync(file);
  db.exec(`
    create table orchestration_v2_projection_threads (thread_id text, archived_at text, deleted_at text, payload_json text);
    create table orchestration_v2_projection_runs (run_id text, thread_id text, ordinal integer, status text, provider_instance_id text, requested_at text, completed_at text, payload_json text);
    create table orchestration_v2_projection_turn_items (thread_id text, run_id text, ordinal integer, type text, status text, payload_json text);
    create table orchestration_v2_projection_runtime_requests (thread_id text, status text);
    create table orchestration_v2_projection_messages (thread_id text, role text, created_at text, payload_json text);
    create table orchestration_v2_projection_subagents (thread_id text, child_thread_id text, status text, payload_json text);`);
  const t3 = openT3(file);
  context.after(() => { t3.close(); db.close(); fs.rmSync(home, { recursive: true }); });
  const iso = (at) => new Date(at).toISOString();
  let turns = 0;
  return {
    db, home, t3,
    thread(id, fields = {}) {
      db.prepare("insert into orchestration_v2_projection_threads values (?, null, null, ?)")
        .run(id, JSON.stringify({ id, title: id, providerInstanceId: "claude", lineage: {}, ...fields }));
    },
    turn(thread, { status = "completed", at, lasted = 5000, failure = networkDown, message = "message" }) {
      turns += 1;
      db.prepare("insert into orchestration_v2_projection_runs values (?, ?, ?, ?, 'claude', ?, ?, ?)")
        .run(`turn-${turns}`, thread, turns, status, iso(at - lasted), ["running", "starting"].includes(status) ? null : iso(at), JSON.stringify({ startedAt: status === "starting" ? null : iso(at - lasted), userMessageId: message }));
      if (status === "failed") db.prepare("insert into orchestration_v2_projection_turn_items values (?, ?, 1, 'error', 'failed', ?)").run(thread, `turn-${turns}`, JSON.stringify({ failure }));
      return `turn-${turns}`;
    },
    reply(thread, text, at) {
      db.prepare("insert into orchestration_v2_projection_messages values (?, 'assistant', ?, ?)").run(thread, iso(at), JSON.stringify({ text }));
    },
  };
}

/** A keeper whose clock the test moves. `sent` holds the threads messaged, in order. */
function fakeKeeper({ home, t3 }, { onSend = () => {}, up = () => true } = {}) {
  const sent = [];
  const messages = [];
  let now = Date.parse("2026-01-05T09:00:00Z");
  const start = () => createKeeper({
    t3, folder: path.join(home, "keeper"), clock: () => now, check: async (url) => up(url),
    send: async (id, message) => { sent.push(id); messages.push(message); onSend(id, now); },
  });
  let keeper = start();
  return {
    messages, sent, now,
    restart() { keeper = start(); },
    async run(duration) { for (const end = now + duration; now < end; now += 15_000) await keeper.tick(); },
  };
}

test("when the connection returns, one thread tries first and its success restarts the rest once each", async (context) => {
  const fake = fakeT3(context);
  let online = false;
  let reachable = false;
  const keeper = fakeKeeper(fake, {
    up: () => reachable,
    onSend: (id, now) => fake.turn(id, { status: online ? "completed" : "failed", at: now + 5000 }),
  });
  for (const id of ["one", "two", "three"]) { fake.thread(id); fake.turn(id, { status: "failed", at: keeper.now, lasted: 10 * minute }); }

  await keeper.run(20 * minute);
  assert.deepEqual(keeper.sent, [], "nothing is sent while the provider can't be reached");

  reachable = true;
  await keeper.run(minute);
  assert.equal(keeper.sent.length, 1, "the others wait for the first to get through");

  online = true;
  keeper.restart();
  await keeper.run(30 * minute);
  assert.deepEqual([...keeper.sent.slice(1)].sort(), ["one", "three", "two"]);
  assert.match(keeper.messages[0], /not from the user\. It approves nothing/);

  await keeper.run(60 * minute);
  assert.equal(keeper.sent.length, 4, "a thread that worked is left alone");
});

test("a thread that keeps failing while others work is given up on", async (context) => {
  const fake = fakeT3(context);
  const keeper = fakeKeeper(fake, { onSend: (id, now) => fake.turn(id, { status: "failed", at: now + 5000 }) });
  fake.thread("broken");
  fake.turn("broken", { status: "failed", at: keeper.now });
  fake.thread("healthy");
  for (let hour = 0; hour < 6; hour += 1) fake.turn("healthy", { at: keeper.now + hour * 60 * minute + minute });
  await keeper.run(6 * 60 * minute);
  assert.ok(keeper.sent.length >= 3 && keeper.sent.length <= 4, `tried ${keeper.sent.length} times`);
});

test("a restart T3 didn't accept is tried again", async (context) => {
  const fake = fakeT3(context);
  let accepts = false;
  const keeper = fakeKeeper(fake, { onSend: (id, now) => {
    if (!accepts) { accepts = true; throw new Error("T3 is starting"); }
    fake.turn(id, { at: now + 5000 });
  } });
  fake.thread("one");
  fake.turn("one", { status: "failed", at: keeper.now });
  await keeper.run(30 * minute);
  assert.deepEqual(keeper.sent, ["one", "one"]);
});

test("a thread that isn't the keeper's to restart is never messaged", async (context) => {
  const fake = fakeT3(context);
  const keeper = fakeKeeper(fake);
  const failed = (id, fields, turn) => { fake.thread(id, fields); return fake.turn(id, { status: "failed", at: keeper.now, ...turn }); };
  failed("refused", {}, { failure: { message: "Request blocked by safeguards. The connection was closed." } });
  failed("limit", {}, { failure: { class: "usage_limit", message: "connection closed: usage limit reached" } });
  failed("unrecognised", {}, { failure: { message: "something new" } });
  failed("subagent", { lineage: { relationshipToParent: "subagent" } });
  failed("settled", { settledOverride: "settled" });
  failed("snoozed", { snoozedUntil: "2026-02-01T00:00:00Z" });
  failed("scheduled", {}, { message: "scheduled-task-message:1" });
  failed("asking");
  fake.db.prepare("insert into orchestration_v2_projection_runtime_requests values ('asking', 'pending')").run();
  const stopped = failed("stopped by the user");
  fake.db.prepare("insert into orchestration_v2_projection_turn_items values ('stopped by the user', ?, 2, 'run_interrupt_request', 'completed', '{}')").run(stopped);
  fake.thread("finished");
  fake.turn("finished", { at: keeper.now });
  failed("user already replied");
  fake.turn("user already replied", { status: "running", at: keeper.now + 1000 });
  await keeper.run(30 * minute);
  assert.deepEqual(keeper.sent, []);
});

test("an idle thread is told once when a helper it waits for never starts", async (context) => {
  const fake = fakeT3(context);
  const keeper = fakeKeeper(fake, { onSend: (id, now) => fake.turn(id, { at: now + 5000 }) });
  const wait = (parent, status) => {
    fake.thread(parent);
    fake.turn(parent, { status, at: keeper.now });
    const helper = `${parent}'s helper`;
    fake.thread(helper, { lineage: { relationshipToParent: "subagent" } });
    fake.turn(helper, { status: "starting", at: keeper.now });
    fake.db.prepare("insert into orchestration_v2_projection_subagents values (?, ?, 'running', ?)").run(parent, helper, JSON.stringify({ title: "Review the export" }));
  };
  wait("idle", "completed");
  wait("still working", "running");
  await keeper.run(14 * minute);
  assert.deepEqual(keeper.sent, [], "a helper gets time to start");
  await keeper.run(5 * minute);
  keeper.restart();
  await keeper.run(30 * minute);
  assert.deepEqual(keeper.sent, ["idle"]);
  assert.match(keeper.messages[0], /"Review the export"/);
});

test("an agent is sent back once for what its final reply leaves undone, and a broken check lets it finish", async (context) => {
  const fake = fakeT3(context);
  const server = http.createServer((_request, response) => response.end());
  await new Promise((resolve) => { server.listen(0, "127.0.0.1", resolve); });
  const used = `http://127.0.0.1:${server.address().port}/`;
  await new Promise((resolve) => { server.close(resolve); });
  const pull = (fields, snapshot) => ({ url: "https://example.com/pull/7", number: 7, source: "created", watch: null, ...fields, snapshot: { state: "open", isDraft: false, mergeability: "mergeable", ...snapshot } });
  fake.thread("unfinished", { pullRequests: [pull({}, { mergeability: "conflicting" })] });
  fake.turn("unfinished", { status: "running", at: Date.now() });
  fake.thread("finished", { pullRequests: [pull({ watch: {} })] });
  fake.turn("finished", { status: "running", at: Date.now() });
  fake.db.prepare("insert into orchestration_v2_projection_subagents values ('finished', null, 'completed', ?)").run(JSON.stringify({ title: "Code review of the export" }));
  fake.thread("asking while checks run", { pullRequests: [pull({}, { checksState: "pending" })] });
  fake.turn("asking while checks run", { status: "running", at: Date.now() });
  fake.db.prepare("insert into orchestration_v2_projection_subagents values ('asking while checks run', null, 'completed', ?)").run(JSON.stringify({ title: "Code review of the export" }));
  fake.thread("only read a pull request", { pullRequests: [pull({ source: "message" }, { mergeability: "conflicting", headBranch: "someone-else" })] });
  fake.turn("only read a pull request", { status: "running", at: Date.now() });

  const finish = (thread, reply, { again = false, home = fake.home } = {}) => {
    const { status, stdout } = spawnSync(process.execPath, [path.join(import.meta.dirname, "finish-check.mjs")], {
      encoding: "utf8", env: { ...process.env, T3CODE_HOME: home, T3CODE_THREAD_ID: thread },
      input: JSON.stringify({ stop_hook_active: again, last_assistant_message: reply }),
    });
    assert.equal(status, 0);
    return stdout === "" ? null : JSON.parse(stdout);
  };
  const closing = "\n\n**Goal:** Export reviews as CSV\n**Now:** Ready, not merged\n**Needs you:** nothing";

  const sentBack = finish("unfinished", `Done. Try it at ${used}`);
  assert.equal(sentBack.decision, "block");
  for (const expected of [/#7 conflicts/, /watch_pull_request/, /No code review/, new RegExp(used), /Goal:/]) assert.match(sentBack.reason, expected);
  assert.equal(finish("unfinished", "Done.", { again: true }), null);
  assert.equal(finish("finished", `Done.${closing}`), null);
  assert.equal(finish("asking while checks run", `Done.${closing.replace("nothing", "Say whether to merge")}`), null, "a watch would hide the question");
  assert.match(finish("asking while checks run", `Done.${closing}`).reason, /watch_pull_request/);
  assert.equal(finish("only read a pull request", "It looks fine."), null);
  assert.equal(finish("unfinished", "Done.", { home: path.join(fake.home, "missing") }), null);
});

test("the overview puts what the user must do first and can't be broken by a thread's own text", (context) => {
  const fake = fakeT3(context);
  const now = Date.now();
  fake.thread("<img src=x>");
  fake.turn("<img src=x>", { at: now });
  fake.reply("<img src=x>", "Done.\n\nGoal: Export reviews\nNow: Ready, not merged\nNeeds you: Say whether to merge", now);
  fake.thread("quiet");
  fake.turn("quiet", { at: now });
  fake.reply("quiet", "Done.\n\nGoal: Tidy\nNow: Merged\nNeeds you: nothing", now);
  const page = overviewPage({ threads: fake.t3.readThreads(), log: [], link: (id) => `/${id}`, now });
  assert.ok(page.indexOf("Say whether to merge") < page.indexOf("Nothing needed (1)"));
  assert.ok(!page.includes("<img"));
});
