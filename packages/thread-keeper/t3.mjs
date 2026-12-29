import * as Schema from "effect/Schema";
import { execFile } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";

const execute = promisify(execFile);
const home = process.env.T3CODE_HOME ?? path.join(os.homedir(), ".t3");

const optional = (schema) => Schema.optional(Schema.NullOr(schema));
const decodeThread = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  providerInstanceId: Schema.String,
  lineage: Schema.Struct({ relationshipToParent: optional(Schema.String) }),
  settledOverride: optional(Schema.String),
  snoozedUntil: optional(Schema.String),
})));
const decodeError = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Struct({
  failure: optional(Schema.Struct({ class: optional(Schema.String), code: optional(Schema.String), message: optional(Schema.String) })),
})));

const time = (value) => (value ? Date.parse(value) : null);

/**
 * Reads what T3 already knows about its threads, without ever writing. T3 has no supported way to list failures, so
 * this reads its database. A T3 update that changes these tables makes it throw, which stops the program from acting
 * rather than letting it guess.
 */
export function openT3(file = path.join(home, "userdata/statev2.sqlite")) {
  const db = new DatabaseSync(file, { readOnly: true });
  const threads = db.prepare("select payload_json from orchestration_v2_projection_threads where archived_at is null and deleted_at is null");
  const oneThread = db.prepare("select payload_json from orchestration_v2_projection_threads where thread_id = ? and archived_at is null and deleted_at is null");
  const lastRun = db.prepare(`select run_id, ordinal, status, requested_at, completed_at from orchestration_v2_projection_runs
    where thread_id = ? and status <> 'queued' order by ordinal desc limit 1`);
  const queued = db.prepare("select 1 from orchestration_v2_projection_runs where thread_id = ? and status = 'queued' limit 1");
  const asked = db.prepare("select 1 from orchestration_v2_projection_runtime_requests where thread_id = ? and status = 'pending' limit 1");
  const stopped = db.prepare(`select 1 from orchestration_v2_projection_turn_items
    where thread_id = ? and run_id = ? and type = 'run_interrupt_request' limit 1`);
  const errorOf = db.prepare(`select payload_json from orchestration_v2_projection_turn_items
    where thread_id = ? and run_id = ? and type = 'error' and status = 'failed' order by ordinal desc limit 1`);
  // Failures since the thread last finished a turn or the user last wrote are the ones restarting hasn't fixed.
  const failures = db.prepare(`select count(*) as count from orchestration_v2_projection_runs where thread_id = ?1 and status = 'failed' and ordinal >= coalesce((
    select max(runs.ordinal) from orchestration_v2_projection_runs runs
    left join orchestration_v2_projection_messages messages on messages.message_id = json_extract(runs.payload_json, '$.userMessageId')
    where runs.thread_id = ?1 and (runs.status = 'completed' or json_extract(messages.payload_json, '$.createdBy') = 'user')), 0)`);
  // T3's restarts, finished helpers and watched pull requests also start turns, so look back to the user or schedule that began the work.
  const startedBy = db.prepare(`select messages.message_id as message from orchestration_v2_projection_runs runs
    join orchestration_v2_projection_messages messages on messages.message_id = json_extract(runs.payload_json, '$.userMessageId')
    where runs.thread_id = ? and runs.ordinal <= ? and (messages.message_id like 'scheduled-task-message:%' or json_extract(messages.payload_json, '$.createdBy') = 'user')
    order by runs.ordinal desc limit 1`);
  // Helpers whose turn was requested but never began. T3 records no error for these, so nothing wakes the thread that asked.
  const unstarted = db.prepare(`select runs.requested_at, json_extract(helpers.payload_json, '$.title') as title
    from orchestration_v2_projection_subagents helpers join orchestration_v2_projection_runs runs on runs.thread_id = helpers.child_thread_id
    where helpers.thread_id = ? and helpers.status in ('pending', 'running') and runs.status in ('preparing', 'starting') and json_extract(runs.payload_json, '$.startedAt') is null`);

  function describe(row, now) {
    const thread = decodeThread(row.payload_json);
    const run = lastRun.get(thread.id);
    const mine = run && thread.lineage.relationshipToParent !== "subagent" && thread.settledOverride !== "settled" && (time(thread.snoozedUntil) ?? 0) <= now
      // T3 delivers a message as the answer to an open question, so never write to a thread that has one.
      && !asked.get(thread.id) && !queued.get(thread.id) && !stopped.get(thread.id, run.run_id)
      && !startedBy.get(thread.id, run.ordinal)?.message.startsWith("scheduled-task-message:");
    if (!mine) return null;
    return {
      id: thread.id,
      title: thread.title,
      provider: thread.providerInstanceId,
      run: { id: run.run_id, status: run.status, requestedAt: time(run.requested_at), endedAt: time(run.completed_at) },
      failure: run.status === "failed" ? decodeError(errorOf.get(thread.id, run.run_id)?.payload_json ?? "{}").failure ?? null : null,
      failures: run.status === "failed" ? failures.get(thread.id).count : 0,
      unstartedHelpers: unstarted.all(thread.id).map((helper) => ({ title: helper.title ?? "untitled", since: time(helper.requested_at) })),
    };
  }

  return {
    /** The threads a message may be sent to. Everything the user stopped, settled, snoozed or still has to answer is left out. */
    threads: (now) => threads.all().map((row) => describe(row, now)).filter(Boolean),
    thread: (id, now) => { const row = oneThread.get(id); return row ? describe(row, now) : null; },
    close: () => db.close(),
  };
}

/** Goes through T3's own command, which records the message as coming from an agent and never from the user. */
export async function sendToThread(threadId, message) {
  await execute(path.join(home, "bin/t3"), ["thread", "send", threadId, message], { timeout: 60_000 });
}
