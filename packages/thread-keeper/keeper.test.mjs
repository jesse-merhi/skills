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
    create table orchestration_v2_projection_turn_items (thread_id text, run_id text, ordinal integer, type text, status text, updated_at text default '', payload_json text);
    create table orchestration_v2_projection_runtime_requests (thread_id text, status text);
    create table orchestration_v2_projection_messages (message_id text, thread_id text, role text, created_at text, payload_json text);
    create table orchestration_v2_projection_subagents (thread_id text, child_thread_id text, status text, payload_json text);
    create table orchestration_v2_projection_provider_threads (thread_id text, updated_at text, payload_json text);`);
  const t3 = openT3(file);
  context.after(() => { t3.close(); db.close(); fs.rmSync(home, { recursive: true }); });
  const iso = (at) => new Date(at).toISOString();
  let turns = 0;
  const fake = {
    db, home, t3,
    thread(id, fields = {}) {
      db.prepare("insert into orchestration_v2_projection_threads values (?, null, null, ?)")
        .run(id, JSON.stringify({ id, title: id, providerInstanceId: "claude", lineage: {}, ...fields }));
    },
    /** `status: "running"` and `"starting"` leave the turn open for `finish`. */
    turn(thread, { status = "completed", at, lasted = 5000, failure = networkDown, message = `message-${turns + 1}`, by = "agent" }) {
      turns += 1;
      const id = `turn-${turns}`;
      db.prepare("insert into orchestration_v2_projection_messages values (?, ?, 'user', '', ?)").run(message, thread, JSON.stringify({ createdBy: by }));
      const startedAt = status === "starting" ? null : iso(at - (status === "running" ? 0 : lasted));
      db.prepare("insert into orchestration_v2_projection_runs values (?, ?, ?, 'running', 'claude', ?, null, ?)")
        .run(id, thread, turns, startedAt ?? iso(at), JSON.stringify({ startedAt, userMessageId: message }));
      if (status === "starting") db.prepare("update orchestration_v2_projection_runs set status = 'starting' where run_id = ?").run(id);
      else if (status !== "running") fake.finish(id, { status, at, failure });
      return id;
    },
    finish(id, { status, at, failure = networkDown }) {
      db.prepare("update orchestration_v2_projection_runs set status = ?, completed_at = ? where run_id = ?").run(status, iso(at), id);
      if (status === "failed") db.prepare("insert into orchestration_v2_projection_turn_items (thread_id, run_id, ordinal, type, status, payload_json) select thread_id, run_id, 1, 'error', 'failed', ? from orchestration_v2_projection_runs where run_id = ?").run(JSON.stringify({ failure }), id);
    },
    reply(thread, text, at) {
      db.prepare("insert into orchestration_v2_projection_messages values (?, ?, 'assistant', ?, ?)").run(`reply-${thread}`, thread, iso(at), JSON.stringify({ text }));
    },
    helper(parent, { status = "running", title, child = null }) {
      db.prepare("insert into orchestration_v2_projection_subagents values (?, ?, ?, ?)").run(parent, child, status, JSON.stringify({ title }));
    },
  };
  return fake;
}

/** A keeper whose clock the test moves. `sent` holds the threads messaged, in order. A restarted turn ends as `outcome` says. */
function fakeKeeper(fake, { outcome = () => ({ status: "completed", after: 5000 }), accepts = () => true, up = () => true } = {}) {
  const sent = [];
  const messages = [];
  const open = [];
  let now = Date.parse("2026-01-05T09:00:00Z");
  const start = () => createKeeper({
    t3: fake.t3, folder: path.join(fake.home, "keeper"), clock: () => now, check: async (url) => up(url),
    send: async (id, message) => {
      if (!accepts(id)) throw new Error("T3 isn't running");
      sent.push(id);
      messages.push(message);
      const { status, after } = outcome(id);
      open.push({ turn: fake.turn(id, { status: "running", at: now }), status, at: now + after });
    },
  });
  let keeper = start();
  return {
    messages, sent,
    get now() { return now; },
    get tried() { return keeper.state.tried; },
    restart() { keeper = start(); },
    async run(duration) {
      for (const end = now + duration; now < end; now += 15_000) {
        for (const due of open.filter((entry) => entry.at <= now)) { open.splice(open.indexOf(due), 1); fake.finish(due.turn, due); }
        await keeper.tick();
      }
    },
  };
}

test("when the connection returns, one thread tries first and its success restarts the rest once each", async (context) => {
  const fake = fakeT3(context);
  let online = false;
  let reachable = false;
  // A dropped connection can take minutes to fail, and nobody else may try meanwhile.
  const keeper = fakeKeeper(fake, { up: () => reachable, outcome: () => ({ status: online ? "completed" : "failed", after: 3 * minute }) });
  for (const id of ["one", "two", "three"]) { fake.thread(id); fake.turn(id, { status: "failed", at: keeper.now, lasted: 10 * minute }); }

  await keeper.run(20 * minute);
  assert.deepEqual(keeper.sent, [], "nothing is sent while the provider can't be reached");

  reachable = true;
  await keeper.run(2 * minute);
  assert.equal(keeper.sent.length, 1, "the others wait for the first to get through");

  online = true;
  keeper.restart();
  await keeper.run(60 * minute);
  assert.deepEqual([...keeper.sent.slice(1)].sort(), ["one", "three", "two"]);
  assert.match(keeper.messages[0], /not from the user\. It approves nothing/);
});

test("a thread that keeps failing while others work is given up on until the user writes again", async (context) => {
  const fake = fakeT3(context);
  const keeper = fakeKeeper(fake, { outcome: () => ({ status: "failed", after: 3 * minute }) });
  fake.thread("broken");
  fake.turn("broken", { status: "failed", at: keeper.now });
  fake.thread("healthy");
  for (let at = keeper.now; at < keeper.now + 6 * 60 * minute; at += minute) fake.turn("healthy", { at });
  await keeper.run(6 * 60 * minute);
  assert.equal(keeper.sent.length, 5);
  const page = overviewPage({ threads: fake.t3.readThreads(), tried: keeper.tried, log: [], link: String, now: keeper.now });
  assert.match(page, /Needs you \(1\)[\s\S]*Restarting it kept failing/);

  fake.turn("broken", { status: "failed", at: keeper.now, by: "user" });
  await keeper.run(minute);
  assert.equal(keeper.sent.length, 6);
});

test("threads stopped by a long outage all restart when it ends", async (context) => {
  const fake = fakeT3(context);
  let online = false;
  const keeper = fakeKeeper(fake, { outcome: () => ({ status: online ? "completed" : "failed", after: 3 * minute }) });
  for (const id of ["one", "two", "three"]) { fake.thread(id); fake.turn(id, { status: "failed", at: keeper.now }); }
  await keeper.run(10 * 60 * minute);
  assert.ok(keeper.sent.length < 20, `tried ${keeper.sent.length} times during the outage`);
  online = true;
  await keeper.run(90 * minute);
  assert.ok(fake.t3.readThreads().every((thread) => thread.run.status === "completed"));
});

test("one thread T3 won't message doesn't hold up the others", async (context) => {
  const fake = fakeT3(context);
  const keeper = fakeKeeper(fake, { accepts: (id) => id !== "refused" });
  fake.thread("fine");
  fake.turn("fine", { status: "failed", at: keeper.now });
  fake.thread("refused");
  fake.turn("refused", { status: "failed", at: keeper.now + 1000 });
  await keeper.run(5 * minute);
  assert.deepEqual(keeper.sent, ["fine"]);
});

test("messages T3 won't take are sent once it does", async (context) => {
  const fake = fakeT3(context);
  let open = false;
  const keeper = fakeKeeper(fake, { accepts: () => open });
  fake.thread("stopped");
  fake.turn("stopped", { status: "failed", at: keeper.now });
  fake.thread("waiting");
  fake.turn("waiting", { at: keeper.now });
  fake.thread("helper", { lineage: { relationshipToParent: "subagent" } });
  fake.turn("helper", { status: "starting", at: keeper.now });
  fake.helper("waiting", { child: "helper", title: "Review the export" });
  await keeper.run(40 * minute);
  open = true;
  await keeper.run(20 * minute);
  assert.deepEqual([...keeper.sent].sort(), ["stopped", "waiting"]);
});

test("a thread that isn't the keeper's to message is left alone", async (context) => {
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
  fake.turn("scheduled", { status: "failed", at: keeper.now });
  failed("asking");
  fake.db.prepare("insert into orchestration_v2_projection_runtime_requests values ('asking', 'pending')").run();
  const stopped = failed("stopped by the user");
  fake.db.prepare("insert into orchestration_v2_projection_turn_items (thread_id, run_id, ordinal, type, status, payload_json) values ('stopped by the user', ?, 2, 'run_interrupt_request', 'completed', '{}')").run(stopped);
  fake.thread("finished");
  fake.turn("finished", { at: keeper.now });
  failed("user already replied");
  fake.turn("user already replied", { status: "running", at: keeper.now + 1000 });

  // Each of these waits for a helper that never starts.
  const waits = (id, turn) => {
    fake.thread(id);
    fake.turn(id, { at: keeper.now, ...turn });
    fake.thread(`${id}'s helper`, { lineage: { relationshipToParent: "subagent" } });
    fake.turn(`${id}'s helper`, { status: "starting", at: keeper.now });
    fake.helper(id, { child: `${id}'s helper`, title: "Review the export" });
  };
  waits("scheduled and waiting", { message: "scheduled-task-message:2" });
  waits("still working", { status: "running" });
  waits("needs an answer", {});
  fake.reply("needs an answer", "Goal: Export\nNow: Ready\nNeeds you: Say whether to merge", keeper.now);
  await keeper.run(30 * minute);
  assert.deepEqual(keeper.sent, []);
});

test("an idle thread is told once when a helper it waits for never starts", async (context) => {
  const fake = fakeT3(context);
  const keeper = fakeKeeper(fake);
  fake.thread("idle");
  fake.turn("idle", { at: keeper.now });
  fake.reply("idle", "Goal: Export\nNow: In review\nNeeds you: nothing yet", keeper.now);
  fake.thread("helper", { lineage: { relationshipToParent: "subagent" } });
  fake.turn("helper", { status: "starting", at: keeper.now });
  fake.helper("idle", { child: "helper", title: "Review the export" });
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
  fake.helper("finished", { status: "completed", title: "Code review of the export" });
  fake.thread("asking", { pullRequests: [pull({})] });
  fake.turn("asking", { status: "running", at: Date.now() });
  fake.helper("asking", { status: "completed", title: "Code review of the export" });
  // T3 ended this watch because only comments kept arriving. A new one would start the loop again.
  fake.thread("talked out", { pullRequests: [pull({ endedWatch: { wakes: 10 } })] });
  fake.turn("talked out", { status: "running", at: Date.now() });
  fake.helper("talked out", { status: "completed", title: "Code review of the export" });
  fake.thread("only read a pull request", { pullRequests: [pull({ source: "message" }, { mergeability: "conflicting", headBranch: "someone-else" })] });
  fake.turn("only read a pull request", { status: "running", at: Date.now() });

  // Built a preview page, but never had a code review. Its other helper has been starting for an hour.
  fake.thread("helper", { lineage: { relationshipToParent: "subagent" } });
  fake.turn("helper", { status: "starting", at: Date.now() - 60 * minute });
  fake.helper("unfinished", { child: "helper", title: "Check the export" });
  fake.helper("unfinished", { status: "completed", title: "Build preview page" });
  for (const thread of ["unfinished", "finished", "asking", "talked out", "only read a pull request"]) {
    fake.db.prepare("insert into orchestration_v2_projection_provider_threads values (?, '', ?)").run(thread, JSON.stringify({ nativeThreadRef: { nativeId: `${thread}'s session` } }));
  }

  const finish = (thread, reply, { again = false, home = fake.home } = {}) => {
    const { status, stdout } = spawnSync(process.execPath, [path.join(import.meta.dirname, "finish-check.mjs")], {
      encoding: "utf8", env: { ...process.env, T3CODE_HOME: home, T3CODE_THREAD_ID: "unfinished" },
      input: JSON.stringify({ session_id: `${thread}'s session`, stop_hook_active: again, last_assistant_message: reply }),
    });
    assert.equal(status, 0);
    return stdout === "" ? null : JSON.parse(stdout);
  };
  const closing = "\n\n**Goal:** Export reviews as CSV\n**Now:** Ready, not merged\n**Needs you:** nothing";

  const sentBack = finish("unfinished", `Done. Try it at ${used}`);
  assert.equal(sentBack.decision, "block");
  assert.equal(finish("another agent", "Done."), null, "an agent started from the thread's shell isn't the thread");
  for (const expected of [/"Check the export" never began/, /#7 conflicts/, /watch_pull_request/, /No code review/, new RegExp(used), /Goal:/]) assert.match(sentBack.reason, expected);
  assert.equal(finish("unfinished", "Done.", { again: true }), null);
  assert.equal(finish("finished", `Done.${closing}`), null);
  assert.equal(finish("asking", `Done.${closing.replace("nothing", "Say whether to merge")}`), null, "a watch would hide the question");
  assert.match(finish("asking", `Done.${closing}`).reason, /watch_pull_request/);
  assert.equal(finish("talked out", `Done.${closing}`), null);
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
