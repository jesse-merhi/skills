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
    create table orchestration_v2_projection_messages (message_id text, payload_json text);
    create table orchestration_v2_projection_subagents (thread_id text, child_thread_id text, status text, payload_json text);`);
  const t3 = openT3(file);
  context.after(() => { t3.close(); db.close(); fs.rmSync(folder, { recursive: true }); });
  const iso = (at) => new Date(at).toISOString();
  const refused = new Set();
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
    turn(thread, { status, failure = networkDown, by = "agent", message = `message-${turns}` }) {
      turns += 1;
      const ended = !["running", "starting"].includes(status);
      db.prepare("insert into orchestration_v2_projection_messages values (?, ?)").run(message, JSON.stringify({ createdBy: by }));
      db.prepare("insert into orchestration_v2_projection_runs values (?, ?, ?, ?, ?, ?, ?)")
        .run(`turn-${turns}`, thread, turns, status, iso(now), ended ? iso(now) : null, JSON.stringify({ startedAt: status === "starting" ? null : iso(now), userMessageId: message }));
      db.prepare("insert into orchestration_v2_projection_turn_items values (?, ?, 1, 'error', 'failed', ?)").run(thread, `turn-${turns}`, JSON.stringify({ failure }));
      return `turn-${turns}`;
    },
    helper(parent) {
      self.thread(`${parent}'s helper`, { status: "starting" }, { lineage: { relationshipToParent: "subagent" } });
      db.prepare("insert into orchestration_v2_projection_subagents values (?, ?, 'running', ?)").run(parent, `${parent}'s helper`, JSON.stringify({ title: "Review the export" }));
    },
    async run(duration) {
      for (const end = now + duration; now < end; now += 15_000) {
        for (const due of running.filter((turn) => turn.at <= now)) {
          running.splice(running.indexOf(due), 1);
          db.prepare("update orchestration_v2_projection_runs set status = ?, completed_at = ? where run_id = ?").run(due.status, iso(now), due.id);
        }
        await look({ t3, refused, now, reachable: async () => reachable(), send: async (id, text) => {
          send(id);
          sent.push(id);
          messages.push(text);
          // A dropped connection can take minutes to fail.
          running.push({ id: self.turn(id, { status: "running" }), status: outcome(), at: now + 3 * minute });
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

test("a thread T3 refuses is dropped, but a closed T3 only delays messages", async (context) => {
  let open = false;
  let tries = 0;
  const t3 = setUp(context, { send: (id) => {
    if (!open) throw new Error("No running T3 Code server uses this folder.");
    if (id === "refused") { tries += 1; throw new Error("Its worktree can't be restored."); }
  } });
  for (const id of ["one", "two", "three", "refused"]) t3.thread(id, { status: "failed" });
  await t3.run(20 * minute);
  open = true;
  await t3.run(20 * minute);
  assert.deepEqual([...t3.sent].sort(), ["one", "three", "two"]);
  assert.equal(tries, 1);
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

test("a thread that isn't the keeper's to message is left alone", async (context) => {
  const t3 = setUp(context);
  t3.thread("refused", { status: "failed", failure: { message: "Request blocked by safeguards. The connection was closed." } });
  t3.thread("limit", { status: "failed", failure: { class: "usage_limit", message: "connection closed: usage limit reached" } });
  t3.thread("unrecognised", { status: "failed", failure: { message: "something new" } });
  t3.thread("subagent", { status: "failed" }, { lineage: { relationshipToParent: "subagent" } });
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
  both("stopped by the user", {}, (id, turn) => t3.db.prepare("insert into orchestration_v2_projection_turn_items values (?, ?, 2, 'run_interrupt_request', 'completed', '{}')").run(id, turn));
  // The last turn is T3's own follow-up to a scheduled one.
  t3.thread("scheduled", { status: "completed", message: "scheduled-task-message:1" });
  t3.turn("scheduled", { status: "failed" });
  await t3.run(60 * minute);
  assert.deepEqual(t3.sent, []);
});
