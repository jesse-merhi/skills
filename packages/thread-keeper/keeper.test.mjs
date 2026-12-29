import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

import { look } from "./keeper.mjs";
import { openT3 } from "./t3.mjs";

const minute = 60_000;
const networkDown = { class: "transport_error", message: "getaddrinfo ENOTFOUND api.anthropic.com" };

/** A T3 database with only what the keeper reads, and a clock the test moves. `sent` holds the threads messaged, in order. */
function setUp(context, { send = () => {}, reachable = () => true, outcome = () => "completed" } = {}) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "thread-keeper-"));
  const file = path.join(folder, "statev2.sqlite");
  const db = new DatabaseSync(file);
  db.exec(`
    create table orchestration_v2_projection_threads (thread_id text, archived_at text, deleted_at text, payload_json text);
    create table orchestration_v2_projection_runs (run_id text, thread_id text, ordinal integer, status text, requested_at text, completed_at text, payload_json text);
    create table orchestration_v2_projection_turn_items (thread_id text, run_id text, ordinal integer, type text, status text, payload_json text);
    create table orchestration_v2_projection_runtime_requests (thread_id text, status text);
    create table orchestration_v2_projection_messages (message_id text, thread_id text, created_at text, payload_json text);
    create table orchestration_v2_projection_subagents (thread_id text, child_thread_id text, status text, payload_json text);`);
  const t3 = openT3(file);
  context.after(() => { t3.close(); db.close(); fs.rmSync(folder, { recursive: true }); });
  const iso = (at) => new Date(at).toISOString();
  const refused = new Map();
  const sent = [];
  const messages = [];
  const running = [];
  let now = Date.parse("2026-01-05T09:00:00Z");
  let turns = 0;

  const self = {
    db, messages, sent,
    thread(id, turn, fields = {}) {
      db.prepare("insert into orchestration_v2_projection_threads values (?, null, null, ?)").run(id, JSON.stringify({ id, title: id, providerInstanceId: "claude", lineage: {}, ...fields }));
      return self.turn(id, turn);
    },
    turn(thread, { status, failure = networkDown, by = "agent", message = `message-${turns}`, text = "" }) {
      turns += 1;
      const ended = !["running", "starting"].includes(status);
      db.prepare("insert into orchestration_v2_projection_messages values (?, ?, ?, ?)").run(message, thread, iso(now), JSON.stringify({ createdBy: by, text }));
      db.prepare("insert into orchestration_v2_projection_runs values (?, ?, ?, ?, ?, ?, ?)")
        .run(`turn-${turns}`, thread, turns, status, iso(now), ended ? iso(now) : null, JSON.stringify({ startedAt: ["starting", "cancelled"].includes(status) ? null : iso(now), userMessageId: message }));
      db.prepare("insert into orchestration_v2_projection_turn_items values (?, ?, 1, 'error', 'failed', ?)").run(thread, `turn-${turns}`, JSON.stringify({ failure }));
      return `turn-${turns}`;
    },
    helper(parent, id = `${parent}'s helper`) {
      self.thread(id, { status: "starting" }, { lineage: { relationshipToParent: "subagent" } });
      db.prepare("insert into orchestration_v2_projection_subagents values (?, ?, 'running', ?)").run(parent, id, JSON.stringify({ title: "Review the export" }));
    },
    finish(id, status) {
      db.prepare("update orchestration_v2_projection_runs set status = ?, completed_at = ? where run_id = ?").run(status, iso(now), id);
    },
    async run(duration) {
      for (const end = now + duration; now < end; now += 15_000) {
        for (const due of running.filter((turn) => turn.at <= now)) {
          running.splice(running.indexOf(due), 1);
          self.finish(due.id, due.status);
        }
        await look({ t3, refused, now, reachable: async () => reachable(), send: async (id, text) => {
          send(id);
          sent.push(id);
          messages.push(text);
          // A dropped connection can take minutes to fail.
          running.push({ id: self.turn(id, { status: "running", text }), status: outcome(id), at: now + 3 * minute });
        } });
      }
    },
  };
  return self;
}

test("stopped threads restart once each when the connection returns", async (context) => {
  let online = false;
  const t3 = setUp(context, { reachable: () => online });
  for (const id of ["one", "two", "three", "four"]) t3.thread(id, { status: "failed" });
  await t3.run(60 * minute);
  assert.deepEqual(t3.sent, []);
  online = true;
  await t3.run(60 * minute);
  assert.deepEqual([...t3.sent].sort(), ["four", "one", "three", "two"]);
  assert.match(t3.messages[0], /not from the user\. It approves nothing/);
});

test("a thread that keeps failing gets eight tries, until the user writes again", async (context) => {
  const t3 = setUp(context, { outcome: () => "failed" });
  t3.thread("broken", { status: "failed" });
  await t3.run(12 * 60 * minute);
  assert.equal(t3.sent.length, 8);
  t3.turn("broken", { status: "failed", by: "user" });
  await t3.run(30_000);
  assert.equal(t3.sent.length, 9);
});

test("messages T3 doesn't take are delayed, and refused threads don't hold up the rest", async (context) => {
  let fault = "The T3 command is missing.";
  const t3 = setUp(context, { send: (id) => { if (fault || id.startsWith("refused")) throw new Error(fault ?? "Its worktree can't be restored."); } });
  for (let index = 0; index < 25; index += 1) t3.thread(`refused ${index}`, { status: "failed" });
  for (const id of ["one", "two", "three"]) t3.thread(id, { status: "failed" });
  await t3.run(20 * minute);
  fault = null;
  await t3.run(10 * minute);
  assert.deepEqual([...t3.sent].sort(), ["one", "three", "two"]);
});

test("a turn that failed after the user added to it restarts", async (context) => {
  const t3 = setUp(context);
  const turn = t3.thread("steered", { status: "running" });
  t3.turn("steered", { status: "cancelled", by: "user" });
  await t3.run(minute);
  t3.finish(turn, "failed");
  await t3.run(minute);
  assert.deepEqual(t3.sent, ["steered"]);
});

test("an idle thread is told once when a helper it waits for never starts", async (context) => {
  const t3 = setUp(context);
  t3.thread("idle", { status: "completed" });
  t3.helper("idle");
  t3.thread("still working", { status: "running" });
  t3.helper("still working");
  await t3.run(14 * minute);
  assert.deepEqual(t3.sent, [], "a helper gets time to start");
  await t3.run(60 * minute);
  assert.deepEqual(t3.sent, ["idle"]);
  assert.match(t3.messages[0], /"Review the export"/);
});

test("a thread whose replacement helpers never start either isn't told forever", async (context) => {
  let helpers = 0;
  const t3 = setUp(context, { outcome: (id) => { helpers += 1; t3.helper(id, `helper ${helpers}`); return "completed"; } });
  t3.thread("idle", { status: "completed" });
  t3.helper("idle");
  await t3.run(24 * 60 * minute);
  assert.equal(t3.sent.length, 3);
});

test("a thread that isn't the keeper's to message is left alone", async (context) => {
  const t3 = setUp(context);
  t3.thread("refused", { status: "failed", failure: { message: "Request blocked by safeguards. The connection was closed." } });
  t3.thread("limit", { status: "failed", failure: { class: "usage_limit", message: "connection closed: usage limit reached" } });
  t3.thread("unrecognised", { status: "failed", failure: { message: "something new" } });
  t3.thread("subagent", { status: "failed" }, { lineage: { relationshipToParent: "subagent" } });
  t3.thread("task from a linked computer", { status: "failed" }, { delegatedFrom: { environmentId: "other" } });
  t3.thread("workflow step", { status: "failed" }, { lineage: { workflowStep: true } });
  t3.thread("compacted while idle", { status: "failed", text: "/compact" });
  t3.thread("user already replied", { status: "failed" });
  t3.turn("user already replied", { status: "running" });

  // Each of these has failed, and has a twin that waits for a helper that never starts.
  const both = (id, fields, change = () => {}) => {
    change(id, t3.thread(id, { status: "failed" }, fields));
    change(`${id}, waiting`, t3.thread(`${id}, waiting`, { status: "completed" }, fields));
    t3.helper(`${id}, waiting`);
  };
  both("settled", { settledOverride: "settled" });
  both("snoozed", { snoozedUntil: "2026-02-01T00:00:00Z" });
  both("asking", {}, (id) => t3.db.prepare("insert into orchestration_v2_projection_runtime_requests values (?, 'pending')").run(id));
  both("asked to link a computer", {}, (id, turn) => t3.db.prepare("insert into orchestration_v2_projection_turn_items values (?, ?, 2, 'link_request', 'waiting', '{}')").run(id, turn));
  both("stopped by the user", {}, (id, turn) => t3.db.prepare("insert into orchestration_v2_projection_turn_items values (?, ?, 2, 'run_interrupt_request', 'completed', '{}')").run(id, turn));
  // The last turn is T3's own follow-up to a scheduled one.
  t3.thread("scheduled", { status: "completed", message: "scheduled-task-message:1" });
  t3.turn("scheduled", { status: "failed" });
  await t3.run(60 * minute);
  assert.deepEqual(t3.sent, []);
});
