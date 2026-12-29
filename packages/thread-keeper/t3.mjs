import { execFile } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";

const execute = promisify(execFile);
const home = process.env.T3CODE_HOME ?? path.join(os.homedir(), ".t3");

/** How a message about a helper begins, so that earlier ones can be counted. */
export const helperOpening = "You are waiting for work that never began";

const time = (value) => (value ? Date.parse(value) : null);

/**
 * Reads what T3 already knows about its threads, without ever writing. T3 has no supported way to list failures, so
 * this reads its database. Check these queries against T3's source after an update that changes its tables: a missing
 * column throws, but a renamed field inside `payload_json` reads as empty.
 */
export function openT3(file = path.join(home, "userdata/statev2.sqlite")) {
  const db = new DatabaseSync(file, { readOnly: true });
  // Helpers and workflow steps report to the work that started them, which decides what happens when they fail.
  const threads = `select thread_id as id, json_extract(payload_json, '$.title') as title, json_extract(payload_json, '$.providerInstanceId') as provider,
      json_extract(payload_json, '$.snoozedUntil') as snoozed_until
    from orchestration_v2_projection_threads where archived_at is null and deleted_at is null
      and coalesce(json_extract(payload_json, '$.settledOverride'), '') <> 'settled'
      and coalesce(json_extract(payload_json, '$.lineage.relationshipToParent'), '') <> 'subagent'
      and json_extract(payload_json, '$.delegatedFrom') is null
      and coalesce(json_extract(payload_json, '$.lineage.workflowStep'), 0) = 0`;
  const allThreads = db.prepare(threads);
  const oneThread = db.prepare(`${threads} and thread_id = ?`);
  // A message sent into a running turn leaves behind a turn cancelled before it started. Like T3, look past it to the turn that ran on.
  const lastRun = db.prepare(`select run_id, ordinal, status, requested_at, completed_at,
      (select json_extract(payload_json, '$.text') from orchestration_v2_projection_messages where message_id = json_extract(runs.payload_json, '$.userMessageId')) as message
    from orchestration_v2_projection_runs runs where thread_id = ? and status <> 'queued' and not (
      status = 'cancelled' and json_extract(payload_json, '$.startedAt') is null and exists (
        select 1 from orchestration_v2_projection_runs earlier where earlier.thread_id = runs.thread_id and earlier.ordinal < runs.ordinal
          and earlier.status <> 'queued' and (earlier.completed_at is null or earlier.completed_at >= runs.completed_at)))
    order by ordinal desc limit 1`);
  // T3 delivers a message as the answer to an open question, and drops a request to link a computer once another turn completes.
  const mustWait = db.prepare(`select 1 from orchestration_v2_projection_runs where thread_id = ?1 and status = 'queued'
    union all select 1 from orchestration_v2_projection_runtime_requests where thread_id = ?1 and status = 'pending'
    union all select 1 from orchestration_v2_projection_turn_items where thread_id = ?1 and type = 'link_request' and status = 'waiting'
    union all select 1 from orchestration_v2_projection_turn_items where thread_id = ?1 and run_id = ?2 and type = 'run_interrupt_request' limit 1`);
  const errorOf = db.prepare(`select json_extract(payload_json, '$.failure.class') as class, json_extract(payload_json, '$.failure.code') as code, json_extract(payload_json, '$.failure.message') as message
    from orchestration_v2_projection_turn_items where thread_id = ? and run_id = ? and type = 'error' and status = 'failed' order by ordinal desc limit 1`);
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
  const helperMessages = db.prepare(`select count(*) as count from orchestration_v2_projection_messages
    where thread_id = ?1 and json_extract(payload_json, '$.text') like '${helperOpening}%' and created_at > coalesce((
      select max(created_at) from orchestration_v2_projection_messages where thread_id = ?1 and json_extract(payload_json, '$.createdBy') = 'user'), '')`);

  function describe({ id, title, provider, snoozed_until: snoozedUntil }, now) {
    const run = lastRun.get(id);
    if (!run || (time(snoozedUntil) ?? 0) > now || mustWait.get(id, run.run_id) || startedBy.get(id, run.ordinal)?.message.startsWith("scheduled-task-message:")) return null;
    const failed = run.status === "failed";
    return {
      id, title, provider,
      run: { id: run.run_id, status: run.status, requestedAt: time(run.requested_at), endedAt: time(run.completed_at) },
      // T3 compacts idle threads by itself. When that fails there is no work to continue.
      failure: failed && !run.message?.startsWith("/compact") ? errorOf.get(id, run.run_id) ?? null : null,
      failures: failed ? failures.get(id).count : 0,
      unstartedHelpers: unstarted.all(id).map((helper) => ({ title: helper.title ?? "untitled", since: time(helper.requested_at) })),
      helperMessages: helperMessages.get(id).count,
    };
  }

  return {
    /** The threads a message may be sent to. Everything the user stopped, settled, snoozed or still has to answer is left out. */
    threads: (now) => allThreads.all().map((row) => describe(row, now)).filter(Boolean),
    thread: (id, now) => { const row = oneThread.get(id); return row ? describe(row, now) : null; },
    close: () => db.close(),
  };
}

/** Goes through T3's own command, which records the message as coming from an agent and never from the user. */
export async function sendToThread(threadId, message) {
  await execute(path.join(home, "bin/t3"), ["thread", "send", threadId, message], { timeout: 60_000 });
}
